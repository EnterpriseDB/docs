---
title: Recovering a lost control plane in a multi-DC deployment with the HM operator
description: Recover the control plane of a multi-DC Hybrid Manager deployment by installing a new one with spec.recoveryFrom, so the HM operator restores the control plane from the old object storage.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/
lastModified: 2026-12-18T15:30:45-05:00
---

# Recovering a lost control plane in a multi-DC deployment with the HM operator

From HM 2026.11, including 1.5, the HM operator can recover a lost control plane for you. Instead of installing an empty HM and restoring the control plane yourself with Velero, you install the new HM with one extra field, `spec.recoveryFrom`, in its `HybridControlPlane` resource. The operator installs it against the object storage the old HM left behind and restores the control plane from it.

The operator recovers the control plane and the Postgres management resources. You still restore your Postgres clusters yourself, from the HM console.

| What                                                                                          | Recovered by the operator                                                      |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Control-plane secrets, such as database credentials and service secrets                       | Yes, before the installation starts                                            |
| HM internal databases                                                                         | Yes, created already recovered from their backups                              |
| Read-only access to the old Velero backups                                                    | Yes                                                                            |
| `Location` resources                                                                          | Yes, with streaming disabled on the locations that the mode you choose selects |
| Postgres management resources: what HM records about your Postgres clusters and their backups | Yes, after the `Location` resources, from the same backup                      |
| Your Postgres clusters                                                                        | No. You restore each one from its backups                                      |
| Custom managed storage locations                                                              | No. You restore them with Velero                                               |
| Identity provider (IdP) settings                                                              | No. You configure your IdP on the recovered HM again                           |

## Before you start

Make yourself familiar with:

- [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/overview/)
- [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/)
- [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/)
- [HM operator recovery reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/), which describes every `recoveryFrom` field and preflight check in detail

> **Warning**
>
> You must constantly test and update your organization's DR procedure for it to remain valid. This is especially true for multi-DC, where recovery involves reconnecting locations that weren't themselves lost.

## Prerequisites

- Your deployment shares one object storage bucket across all locations, as described in [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/). The recovered control plane keeps using that bucket.

- Every surviving location runs HM 2026.10 or later (Innovation Release), or HM 1.5 or later (LTS).

- The new control plane is recovered at the same `portal_domain_name` as the one you lost, with that name pointing at the new Kubernetes cluster. The surviving locations know the control plane by that name, so keeping it means they reconnect, and pick up its new trust bundle from the shared bucket, on their own. With a different domain, each surviving location has to be reconfigured. The new cluster must be reachable at that name and serve a certificate valid for it.

- The new control plane runs HM 2026.11 or later, including 1.5, at the same version the old one was running. The operator compares `spec.version` with the version recorded in the old backup folder and stops the installation if they differ: a recovery restores a version, it doesn't upgrade one.

- HM operator 2.4.0 or later. Earlier operators don't restore the status of a lost location, so you can't restore its Postgres clusters into another location. They also can't back up the recovered state, let you restore from a backup that holds only part of the Kubernetes state, and don't stop a recovery when the new HM resource is missing scenarios the old HM ran. See the [operator compatibility matrix](https://www.enterprisedb.com/docs/hm-operator/latest/compatibility_matrix/).

- Both kinds of backup in the old object storage: the Velero backups of the Kubernetes state, and the internal database backups.

- Access to the old bucket from the new environment: read access for a drill, and write access as well for a real disaster recovery, with `claim: true`, because the recovery writes its claim into the old backup folder. If object storage is reached through workload identity, the identity of the new environment needs access to the old bucket as well as its own.

- The image pull secret and the `edb-object-storage` secret on the new cluster. The image pull secret gives the cluster access to the EDB registry to pull the images the installation needs. The operator reads the old folder through the `edb-object-storage` secret that `target.objectStoreSecretRef` names, so it must exist before you apply the recovery resource. Create both as for any new installation: the recovery doesn't restore the image pull secret from the backup, and the installation can't start without it. See [Preparing your environment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/).

- edbctl 1.11.0 or later, with organization-level permission: changing the streaming of a location affects every project. See [EDB Hybrid Manager CLI](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/edbctl/).

- The `kubectl` and Velero CLIs, which the monitoring and troubleshooting steps use.

> **Important**
>
> The operator doesn't recover the records of an earlier manual recovery with the Velero plugin, or backups imported with `edbctl backup import`. Check for them while you test your DR procedure, as described in [Records the operator doesn't recover](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/#records-the-operator-doesnt-recover).

## Choose the mode

The `mode` field of `recoveryFrom` depends on what you lost:

| What was lost                                                                                                          | Mode           |
| ---------------------------------------------------------------------------------------------------------------------- | -------------- |
| The control plane (primary) location. Data-only (secondary) locations survive and keep running their Postgres clusters | `primary-only` |
| The control plane (primary) location and one or more data-only (secondary) locations                                   | `full`         |

Use `primary-only` whenever the other locations survived. They keep streaming, so the recovered control plane takes back the Postgres clusters still running there, without a restart or a restore. The mode also decides on which restored locations the operator disables streaming. You check and fix that in the step that fixes streaming on the restored locations.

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

- `OLD_LOCATION_ID` is the `spec.componentsParameters.upm-beacon.beacon_location_id` of the old HM. Take it from the old `HybridControlPlane` resource, for example from your GitOps repository: nothing in the bucket records it, and if the old cluster is gone you can't look it up. If you no longer have it, use `mode: full`, where `locationID` is optional.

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
    mode: primary-only    # or full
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

| Field                                           | Set it to                                                | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.globalParameters.internal_backup_folder`  | `NEW_BACKUP_ID`                                          | The new folder where the recovered HM writes its own backups. It must differ from `target.internalBackupFolder`: equal values are rejected. The most common mistake is to leave the old folder here, because the old resource already carries it.                                                                                                                                                                                                                                                                                                   |
| `spec.recoveryFrom.target.internalBackupFolder` | `OLD_BACKUP_ID`                                          | The old folder, which the recovered HM only reads.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `spec.recoveryFrom.mode`                        | `primary-only` or `full`                                 | As in [Choose the mode](#choose-the-mode).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `spec.recoveryFrom.target.locationID`           | `OLD_LOCATION_ID`                                        | The location the old control plane ran in. Required for `primary-only`, optional for `full`.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `spec.recoveryFrom.reuse.objectStore`           | `true`                                                   | Restores the object storage credentials from the backup, so the recovered HM keeps using the same bucket as the old one, which every location in a multi-DC deployment shares. It also brings back the per-project object storage secrets and the record of which project uses which storage, so each project stays on the same bucket. The `edb-object-storage` secret that `target.objectStoreSecretRef` names must exist before you apply the resource. The default, `false`, is for recovering into a bucket of its own, which isn't supported. |
| `spec.recoveryFrom.claim`                       | `false` to rehearse, `true` for a real disaster recovery | With `true`, the recovery records in the old backup folder that this HM has taken it over, and if the old HM comes back, it fences itself. The claim can't be taken back. Leave it `false` for a drill, when the old HM is still running.                                                                                                                                                                                                                                                                                                           |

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

The `Location` resources of the old HM should be back too. You list them in the step that fixes streaming on the restored locations. A lost location's `Location` also needs the status the backup recorded for it, because restoring its Postgres clusters into another location relies on it. Check that its capabilities are set:

```bash
kubectl get location <location-name> -n edb-system -o jsonpath='{.status.capabilities}' | head -c 20; echo
```

If the output is empty, HM refuses to restore that location's clusters into another location. Copy the status back from the backup the recovery restored:

```bash
backup=$(kubectl get hcp <name> -o jsonpath='{.status.recovery.sourceBackup}')
velero backup download "${backup}" -n velero
file=resources/locations.beacon.enterprisedb.com/namespaces/edb-system/<location-name>.json
tar -xzf "${backup}-data.tar.gz" "${file}"
jq '{status: .status}' "${file}" > status.json
kubectl patch location <location-name> -n edb-system --subresource=status \
  --type=merge --patch-file status.json
```

The Postgres management resources should be back as well, in the same namespace as the `Location` resources:

```bash
kubectl get clusterwrappers,remotepgs,backupwrappers -A
```

Once the recovery is `Completed`, the internal databases look like new ones in their specification, with `bootstrap` set to `initdb`. That's expected, because their recovered bootstrap is only read when they're created, and the operator then puts back their normal specification. The data is the recovered one.

## 7. Fix streaming on the restored locations

After the recovery, streaming must be disabled on every lost location, and on no other. The operator disabled streaming based on the mode you chose, not on which locations were actually lost, so check each location.

List every location and check the Streaming column:

```bash
edbctl location list
```

Then, for each location:

- **It survived, and streaming is disabled** (this happens with `full`): re-enable streaming now. The clusters, replicas and groups still running there need it to be taken back and repaired when you remove the lost ones.

  ```bash
  edbctl dr set-location-streaming --id <location-id> --enable
  ```

- **It was lost, and streaming is enabled** (this happens with `primary-only` when other locations were lost too): disable streaming.

  ```bash
  edbctl dr set-location-streaming --id <location-id> --disable
  ```

- **It's the location the recovered control plane runs in, and the new HM reuses the old location ID**: leave streaming disabled. The old and the new location are the same `Location`, so streaming is disabled there, and the recovered HM doesn't manage clusters until you turn it back on. You do that in the step that re-enables streaming on the recovered control plane's location.

- **Anything else** (it survived and streaming is enabled, or it was lost and streaming is disabled): do nothing.

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`. After any change, run `edbctl location list` again and check the Streaming column.

## 8. Remove the Postgres clusters, replicas and groups that ran in the lost locations

> **Note**
>
> With `primary-only`, a cluster that ran only in the surviving locations needs none of this. It keeps running, and the recovered control plane takes it back.

Check every running Postgres cluster. What you can recover depends on each cluster's topology, specifically whether it had replicas or data groups in a surviving location.

> **Important**
>
> Before you remove anything, check streaming across all locations. Repairing a cluster in place, such as with a forced failover or by dropping a lost group, needs every surviving location to be streaming. If a location that was never lost has streaming disabled, re-enable it first.

### A cluster that ran only in lost locations

If all of a cluster's replicas or groups ran in lost locations, nothing of it survives. Delete the cluster in the HM console. You restore it from its most recent backup afterwards, so changes made after that backup are lost.

### A cluster with replicas in a lost location

1. Delete every replica in the lost location that isn't the primary.

2. If the primary was in the lost location, promote a surviving replica with a forced failover:

   ```shell
   edbctl cluster switchover-primary --id <cluster-id> --replica-id <replica-id> --force
   ```

   A forced failover doesn't wait for the former primary, so any changes it hadn't yet replicated are lost. Once the new primary is healthy, delete the former primary.

The cluster keeps running with its surviving replicas. You create replacement replicas once a healthy location is available.

### A cluster with groups in a lost location

If only the witness group survives, the cluster can't be recovered in place. Delete the whole cluster. You restore it from its most recent backup afterwards, so changes made after that backup are lost.

If at least one data group survives:

1. Delete the groups that ran in the lost location, noting their names. In the HM console, use the **Delete** action of each lost data group. The console doesn't let you edit a cluster while any of its locations has streaming disabled, and it can't delete a witness group. To remove a lost witness group, or to remove groups with the CLI, run `edbctl cluster edit` and list only the surviving groups.

2. Connect to each node of every surviving group, including the witness group. After `edbctl cluster edit` removes a group, the remaining group's nodes can still list the removed group's nodes as active. The cluster then stays unhealthy and HM refuses to add a group. For each deleted group, drop each of its nodes with `bdr.drop_node`, then drop the group itself with `bdr.drop_node_group`. A data group usually has three nodes, and a witness group one:

   ```sql
   SELECT bdr.drop_node(node_name := '<node-name>', force := true);
   SELECT bdr.drop_node_group(node_group_name := '<group-name>');
   ```

   `bdr.drop_node_group` can fail with either of these errors. If it does, run it again:

   ```text
   ERROR:  drop of node group <group-name> failed with: could not establish consensus leader (08007)
   ERROR:  drop of node group <group-name> failed with: node group "<group-name>" to drop must not have any unparted nodes
   ```

   If it fails with `ERROR:  drop of node group <group-name> failed with: node group <group-name> not found`, the group is already gone, and you can move on. Distributed high availability clusters (powered by EDB Postgres® AI Distributed) can run some of these commands themselves, so run each command on each node anyway.

   For example, if data group `p-a690el3cg2-a` and witness group `p-a690el3cg2-c` were both lost, run the following on each node of the surviving data group `p-a690el3cg2-b`:

   ```sql
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-1', force := true);
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-2', force := true);
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-3', force := true);
   SELECT bdr.drop_node_group(node_group_name := 'p-a690el3cg2-a');

   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-c-1', force := true);
   SELECT bdr.drop_node_group(node_group_name := 'p-a690el3cg2-c');
   ```

The cluster keeps running on its surviving groups. You create replacement groups once a healthy location is available.

## 9. Re-enable streaming on the recovered control plane's location

Do this only if the new HM reuses the location ID of the old one, and only once you've removed the clusters, replicas and groups that ran there. If you re-enable streaming before that, HM creates them again from scratch, rather than from their backups.

```bash
edbctl dr set-location-streaming --id <location-id> --enable
```

## 10. Bring up replacement locations

If data-only locations were lost too, bring up a replacement for each one. Deploy the replacement location the same way you deployed the original: configure it as described in [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/), then install it as described in [Installing Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/). Then confirm it has connected to the control plane and is heartbeating:

```bash
edbctl location list
```

What you do with the lost location's `Location` resource depends on whether the replacement reuses its location ID.

### The replacement reuses the location ID

The replacement registers as the same `Location` resource, which still has streaming disabled. Once it's heartbeating, re-enable streaming so you can create clusters, replicas and groups there:

```bash
edbctl dr set-location-streaming --id <location-id> --enable
```

Don't re-enable streaming on a location that is still lost. HM then lets you create clusters there, but nothing answers, so they stay pending.

### The replacement uses a different location ID

The replacement registers as a new `Location` resource, with streaming enabled. Don't re-enable streaming on the lost one, because that location never comes back. Delete it:

```bash
kubectl delete location <location-name> -n edb-system
```

## 11. Restore custom managed storage locations

The operator doesn't restore custom managed storage locations. If the old HM had any, restore them before you restore the Postgres clusters that back up to them, as in the step that restores Managed Storage Locations in [Recovering a single installation manually](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/).

## 12. Rebuild the Postgres clusters, replicas and groups you removed

Rebuild the topology you lost, in the control plane location, a replacement location, or another healthy one:

- Restore each cluster you deleted from its most recent backup. See [Restoring clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/restore-clusters/).
- Create new replicas for the clusters whose replicas you removed.
- Create new data groups for the clusters whose groups you removed. See [Creating data groups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/).

## 13. Finish the recovery

The operator doesn't restore identity provider (IdP) settings. Configure your IdP on the recovered HM again.

Then confirm:

- Every Postgres cluster you intended to keep exists and is healthy:

  ```bash
  edbctl cluster list
  ```

- Each restored cluster has been reviewed for stale configuration, because the recovery restores the state from the backup that `status.recovery.sourceBackup` names, normally at most an hour old. Changes made after that backup produce specific symptoms: a cluster you deleted is recreated, a cluster you created isn't manageable through the control plane, a scaling operation is reversed, a replica you added is removed, and a replica you removed is added back.

- Clusters in locations that never went down show no restart and no data loss.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
