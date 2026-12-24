---
title: Recovering a single Hybrid Manager installation with the HM operator
description: Recover a single Hybrid Manager installation by installing a new one with spec.recoveryFrom, so the HM operator restores the control plane from the old object storage.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/operator_driven/
lastModified: 2026-12-18T15:30:45-05:00
---

# Recovering a single Hybrid Manager installation with the HM operator

From HM 2026.11, including 1.5, the HM operator can recover a lost installation for you. Instead of installing an empty HM and restoring the control plane yourself with Velero, you install the new HM with one extra field, `spec.recoveryFrom`, in its `HybridControlPlane` resource. The operator installs it against the object storage the old HM left behind and restores the control plane from it.

The operator recovers the control plane and the Postgres management resources. You still restore your Postgres clusters yourself, from the HM console.

| What                                                                                          | Recovered by the operator                                |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Control-plane secrets, such as database credentials and service secrets                       | Yes, before the installation starts                      |
| HM internal databases                                                                         | Yes, created already recovered from their backups        |
| Read-only access to the old Velero backups                                                    | Yes                                                      |
| The `Location` resource, with streaming disabled                                              | Yes                                                      |
| Postgres management resources: what HM records about your Postgres clusters and their backups | Yes, after the `Location` resource, from the same backup |
| Your Postgres clusters                                                                        | No. You restore each one from its backups                |
| Custom managed storage locations                                                              | No. You restore them with Velero                         |
| Identity provider (IdP) settings                                                              | No. You configure your IdP on the recovered HM again     |

## Before you start

Make yourself familiar with:

- [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/overview/)
- [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/)
- [HM operator recovery reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/), which describes every `recoveryFrom` field and preflight check in detail

If you need to recover into a bucket of your own, which the operator can't do yet, recover the installation manually instead: [Recovering a single Hybrid Manager installation manually with Velero](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/).

> **Warning**
>
> You must constantly test and update your organization's DR procedure for it to remain valid.

## Prerequisites

- The new installation runs HM 2026.11 or later, including 1.5, at the same version the old one was running. The operator compares `spec.version` with the version recorded in the old backup folder and stops the installation if they differ: a recovery restores a version, it doesn't upgrade one.

- HM operator 2.4.0 or later. Earlier operators can't back up the recovered state, let you restore from a backup that holds only part of the Kubernetes state, and don't stop a recovery when the new HM resource is missing scenarios the old HM ran. See the [operator compatibility matrix](https://www.enterprisedb.com/docs/hm-operator/latest/compatibility_matrix/).

- Both kinds of backup in the old object storage: the Velero backups of the Kubernetes state, and the internal database backups.

- The new installation uses the same object storage bucket as the old one, and can read it. The recovered HM keeps using that bucket. For a real disaster recovery, with `claim: true`, it also needs write access to the old backup folder, because the recovery writes its claim there. If object storage is reached through workload identity, the identity of the new environment needs access to the old bucket as well as its own.

- The image pull secret and the `edb-object-storage` secret on the new cluster. The image pull secret gives the cluster access to the EDB registry to pull the images the installation needs. The operator reads the old folder through the `edb-object-storage` secret that `target.objectStoreSecretRef` names, so it must exist before you apply the recovery resource. Create both as for any new installation: the recovery doesn't restore the image pull secret from the backup, and the installation can't start without it. See [Preparing your environment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/).

- edbctl 1.11.0 or later, with organization-level permission: changing the streaming of a location affects every project. See [EDB Hybrid Manager CLI](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/edbctl/).

- The `kubectl` and Velero CLIs, which the monitoring and troubleshooting steps use.

> **Important**
>
> The operator doesn't recover the records of an earlier manual recovery with the Velero plugin, or backups imported with `edbctl backup import`. Check for them while you test your DR procedure, as described in [Records the operator doesn't recover](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/#records-the-operator-doesnt-recover).

## 1. Gather the values of the old installation

Collect four values that describe the installation you're recovering:

```bash
export OLD_BUCKET=<old_bucket>
export OLD_BACKUP_ID=<old_backup_folder>
export OLD_LOCATION_ID=<old_location_id>
export NEW_BACKUP_ID=<new_backup_folder>
```

Where:

- `OLD_BUCKET` is the object storage bucket the old HM wrote its backups to.

- `OLD_BACKUP_ID` is the `spec.globalParameters.internal_backup_folder` of the old HM.

- `OLD_LOCATION_ID` is the `spec.componentsParameters.upm-beacon.beacon_location_id` of the old HM. Take it from the old `HybridControlPlane` resource, for example from your GitOps repository: nothing in the bucket records it, and if the old cluster is gone you can't look it up. If you no longer have it, leave `locationID` out of the recovery resource.

- `NEW_BACKUP_ID` is where the recovered HM writes its own backups. Use a new, unused folder name of 12 lowercase letters and digits. It must differ from `OLD_BACKUP_ID`.

## 2. Check the old object storage

Confirm that the old object storage holds what the recovery needs. A recovery reads one folder of one bucket, `edb-internal-backups/${OLD_BACKUP_ID}/`:

```text
edb-internal-backups/<folder>/
├── databases/<db>/          internal database backups: base/ and wals/
├── velero/backups/<name>/   Velero backup of the Kubernetes state
└── hm-metadata.json         the HM version that wrote this folder
```

Both `databases/` and `velero/backups/` must be populated: Velero holds the Kubernetes state, and the internal database backups hold the control-plane data. At least one internal database needs a base backup in `databases/<db>/base/`. The recovery stops without one, and warns, naming them, about any database that has none: the installation brings those up empty.

To check that the internal databases have base backups, list their backups. This example uses the AWS CLI; use the equivalent for your object storage:

```bash
aws s3 ls --recursive s3://${OLD_BUCKET}/edb-internal-backups/${OLD_BACKUP_ID}/databases/
```

If the old HM is still reachable, take a fresh set of backups first. Take the list of internal databases to back up from the `ScheduledBackup` resources, not from the list of Postgres clusters: an internal cluster without backups configured is deliberately never backed up.

```bash
kubectl get scheduledbackup -A \
  -o jsonpath='{range .items[*]}{.metadata.namespace}/{.spec.cluster.name}{"\n"}{end}'
```

Then take a fresh Velero backup of the Kubernetes state. Create it from the `velero-backup-kube-state` schedule, so the recovery treats it as a full backup and picks it as the newest one. See [Which backup is restored](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/#which-backup-is-restored).

```bash
velero backup create <backup-name> --from-schedule velero-backup-kube-state -n velero --wait
```

## 3. Write the recovery resource

Edit the `HybridControlPlane` resource of the HM you're recovering so that it looks like this, substituting the values you gathered:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  version: <the version of the old HM>
  globalParameters:
    internal_backup_folder: <NEW_BACKUP_ID>
  recoveryFrom:
    mode: full
    target:
      objectStoreSecretRef:
        name: edb-object-storage
        namespace: edb-system
      internalBackupFolder: <OLD_BACKUP_ID>
      locationID: <OLD_LOCATION_ID>
    reuse:
      objectStore: true
    preflight:
      enforce: true
    claim: false          # true only for a real DR
```

Set these fields before you apply the resource:

| Field                                           | Set it to                                                | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.globalParameters.internal_backup_folder`  | `NEW_BACKUP_ID`                                          | The new folder where the recovered HM writes its own backups. It must differ from `target.internalBackupFolder`: equal values are rejected. The most common mistake is to leave the old folder here, because the old resource already carries it.                                                                                                                                                                                                                                             |
| `spec.recoveryFrom.target.internalBackupFolder` | `OLD_BACKUP_ID`                                          | The old folder, which the recovered HM only reads.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `spec.recoveryFrom.mode`                        | `full`                                                   | A single installation has one location, and all of it was lost.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `spec.recoveryFrom.target.locationID`           | `OLD_LOCATION_ID`                                        | The location the old installation ran in. Optional for `full`, but worth setting when several HM installations share a bucket.                                                                                                                                                                                                                                                                                                                                                                |
| `spec.recoveryFrom.reuse.objectStore`           | `true`                                                   | Restores the object storage credentials from the backup, so the recovered HM keeps using the same bucket as the old one. It also brings back the per-project object storage secrets and the record of which project uses which storage, so each project stays on the same bucket. The `edb-object-storage` secret that `target.objectStoreSecretRef` names must exist before you apply the resource. The default, `false`, is for recovering into a bucket of its own, which isn't supported. |
| `spec.recoveryFrom.claim`                       | `false` to rehearse, `true` for a real disaster recovery | With `true`, the recovery records in the old backup folder that this HM has taken it over, and if the old HM comes back, it fences itself. The claim can't be taken back. Leave it `false` for a drill, when the old HM is still running.                                                                                                                                                                                                                                                     |

For every field in detail, see the [HM operator recovery reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/).

> **Warning**
>
> You can't change `spec.recoveryFrom` after the installation starts, because it drives what the installation does. Check every value before you apply the resource. If a value is wrong, rebuild the environment.

## 4. Install the new Hybrid Manager

Prepare the environment and install the new HM as for any new installation, with these differences:

- In [Preparing your environment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/), skip only [Create component secrets](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/#create-component-secrets), which is where `edbctl hybrid-manager create-install-secrets` runs. Still create the image pull secret and the object storage secret: the recovery reads the old bucket through the latter.

- Install the HM operator first, as in [Install Hybrid Manager on Kubernetes](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/install_hm/), because the operator runs the recovery.

- Where that topic applies the HM manifest in [Apply the HM resource](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/install_hm/#apply-the-hm-resource), apply the recovery resource you wrote instead, and let the operator install the new HM.

> **Warning**
>
> Don't run `edbctl hybrid-manager create-install-secrets`. The recovery restores those secrets from the backup, and any that already exist are kept instead, which leaves the platform with new credentials that don't match the restored databases.

## 5. Monitor the recovery

Read the current phase, stage and message from the status of the `HybridControlPlane` resource:

```bash
kubectl get hcp <name> -o jsonpath='{.status.recovery.phase}/{.status.recovery.stage}{"\n"}'
kubectl get hcp <name> -o jsonpath='{.status.recovery.message}{"\n"}'
```

The recovery moves through the phases `Preparing`, `Prepared`, `Restoring` and `Completed`. The [HM operator recovery reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/) lists the stages in each phase and what each one does.

`Failed` isn't final. A failed stage is run again a minute later, and the installation waits meanwhile. The cause is usually outside the resource, such as object storage that isn't reachable yet, so a recovery can show `Failed` and still complete once the cause clears. Read `status.recovery.message` before treating it as the outcome.

If a preflight check fails, `status.recovery.message` names it. The reference also lists each check and what makes it fail.

> **Warning**
>
> The Velero stages don't retry on their own. A Velero `Restore` keeps the result it was given, so once `RestoreLocations` or `RestorePGManagement` fails, it reports the same failure every minute, even after you fix the cause. To retry a failed stage:
>
> 1. Find out why it failed. Velero records the reason for each item that failed, so run `velero restore describe <name> --details`.
>
> 2. Fix the cause that Velero reports.
>
> 3. Delete the failed `Restore` that `status.recovery.message` names. The next pass creates a new one under the same name.
>
> ```bash
> kubectl delete restore recovery-0-restorelocations -n velero
> ```
>
> `RestoreLocations` creates `recovery-<epoch>-restorelocations`, and `RestorePGManagement` creates `recovery-<epoch>-pg-status`, `recovery-<epoch>-pg-management` and `recovery-<epoch>-pg-backups`, one after the other. The epoch is `0` unless the recovery sets `claim: true`.
>
> If the stage still can't complete after you delete its `Restore`, restore what it covers, as described in [Restore resources manually](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/#restore-resources-manually).

If the installed HM can't support `RestoreLocations` or `RestorePGManagement`, the stage is skipped rather than run, and the recovery goes on without it. The skipped stages and the reason are listed in `status.recovery.skippedStages`, and the `Completed` message names them. Restore what a skipped stage left out, as described in [Restore resources manually](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/#restore-resources-manually).

## 6. Validate the recovery

Confirm that the recovery succeeded by checking what it restored, as well as its phase. Start with the phase of the `HybridControlPlane` resource and of the recovery:

```bash
kubectl get hcp <name> -o jsonpath='phase={.status.phase} recovery={.status.recovery.phase}{"\n"}'
# phase=deployed recovery=Completed
```

Both backup storage locations should be `Available`, which means Velero reached the object storage through both folders:

```bash
kubectl get backupstoragelocation -n velero \
  -o custom-columns='NAME:.metadata.name,PHASE:.status.phase,ACCESS:.spec.accessMode,PREFIX:.spec.objectStorage.prefix'
# edbpgai          Available  ReadWrite  edb-internal-backups/<new>/velero
# recovery-source  Available  ReadOnly   edb-internal-backups/<old>/velero
```

The recovery names the backup it restored and the backup it took of the recovered state. The second one is in the new backup folder:

```bash
kubectl get hcp <name> -o jsonpath='restored={.status.recovery.sourceBackup} taken={.status.recovery.takenBackup}{"\n"}'
kubectl get backups.velero.io -n velero
```

If the recovery reports that it kept the existing `edb-object-storage` secret, that's the expected outcome, because that secret already describes the object storage the new HM can reach.

The `Location` resource of the old HM should be back, with streaming disabled. That's expected: the recovered HM doesn't manage clusters until you turn streaming back on, which you do after removing the old clusters. List the locations and check the Streaming column:

```bash
edbctl location list
```

The Postgres management resources should be back as well, in the same namespace as the `Location` resource:

```bash
kubectl get clusterwrappers,remotepgs,backupwrappers -A
```

Once the recovery is `Completed`, the internal databases look like new ones in their specification, with `bootstrap` set to `initdb`. That's expected, because their recovered bootstrap is only read when they're created, and the operator then puts back their normal specification. The data is the recovered one.

## 7. Remove the Postgres clusters that ran in the lost installation

The Postgres clusters ran in the lost Kubernetes cluster, so nothing of them survives, but the recovered control plane still lists them. Delete each cluster in the HM console. You restore it from its most recent backup afterwards, so changes made after that backup are lost.

Keep streaming disabled until you've deleted them all. If you re-enable it first, HM creates the clusters again from scratch, rather than from their backups.

## 8. Re-enable streaming

If the new HM keeps the old location ID, as the recovery resource step does, re-enable streaming on the location once you've deleted every cluster:

```bash
edbctl dr set-location-streaming --id <location-id> --enable
```

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`. Run `edbctl location list` again and check the Streaming column to confirm it took effect.

If the new HM uses a different location ID, skip this step. The new HM registers its own `Location` with streaming enabled, so there's nothing to re-enable. The old `Location` comes back with streaming disabled, and the old clusters stay recorded on it. That's why you delete them, before you restore them into the new location.

## 9. Restore custom managed storage locations

The operator doesn't restore custom managed storage locations. If the old HM had any, restore them before you restore the Postgres clusters that back up to them, as in the step that restores Managed Storage Locations in [Restore resources](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/#restore-resources).

## 10. Restore the Postgres clusters

Restore each cluster you deleted from its most recent backup. See [Restoring clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/restore-clusters/).

If the new HM uses a different location ID, delete the old `Location` once the clusters are restored:

```bash
kubectl delete location <old-location-name> -n edb-system
```

## 11. Finish the recovery

The operator doesn't restore identity provider (IdP) settings. Configure your IdP on the recovered HM again.

Then confirm:

- Every Postgres cluster you intended to keep exists and is healthy:

  ```bash
  edbctl cluster list
  ```

- Each restored cluster has been reviewed for stale configuration, because the recovery restores the state from the backup that `status.recovery.sourceBackup` names, normally at most an hour old. Changes made after that backup produce specific symptoms: a cluster you deleted is recreated, a cluster you created isn't manageable through the control plane, a scaling operation is reversed, a replica you added is removed, and a replica you removed is added back.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
