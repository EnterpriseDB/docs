---
title: HM operator recovery reference
description: Reference for operator-driven Hybrid Manager recovery, covering what the operator recovers, the spec.recoveryFrom fields, the recovery stages, and the preflight checks.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/
lastModified: 2026-12-18T15:30:46-05:00
---

# HM operator recovery reference

Operator-driven recovery restores the HM control plane when you install a new HM with `spec.recoveryFrom` in its `HybridControlPlane` resource. For the procedures, see:

- [Recovering a single Hybrid Manager installation with the HM operator](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/operator_driven/)
- [Recovering a lost control plane in a multi-DC deployment with the HM operator](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/)

## What the operator recovers

| What                                                                                          | Recovered by the operator                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Control-plane secrets, such as database credentials and service secrets                       | Yes, before the installation starts                                                                                                                                                                                                                               |
| HM internal databases                                                                         | Yes, created already recovered from their backups                                                                                                                                                                                                                 |
| Read-only access to the old Velero backups                                                    | Yes                                                                                                                                                                                                                                                               |
| `Location` resources                                                                          | Yes, with streaming disabled on the locations that [`mode`](#mode) selects                                                                                                                                                                                        |
| Postgres management resources: what HM records about your Postgres clusters and their backups | Yes, after the `Location` resources, from the same backup                                                                                                                                                                                                         |
| Your Postgres clusters                                                                        | No. Restore each one from its backups in the HM console                                                                                                                                                                                                           |
| Custom managed storage locations                                                              | No. Restore them with Velero, as in [Restore resources](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/#restore-resources), before you restore the Postgres clusters that back up to them |
| Identity provider (IdP) settings                                                              | No. Configure your IdP on the recovered HM again                                                                                                                                                                                                                  |

As its last stage, the recovery also takes a first backup of the recovered state into the new backup folder.

The internal databases are what make operator-driven recovery different from restoring the control plane manually with Velero: they bootstrap from the old backups and come up holding the old data, instead of being initialized empty and restored into afterwards.

> **Note**
>
> A `Location` whose site is gone is restored with `spec.stream.remoteResources.disabled: true`, so the recovered control plane doesn't stream cluster resources, backups or apps to a location that will never answer. [`mode`](#mode) decides which locations that applies to, so set it to match what you lost. Re-enable streaming deliberately, as the recovery procedures describe.
>
> A restored `Location` also keeps the status the backup recorded for it. A location that's gone never reports again, and restoring its Postgres clusters into another location needs that status.

## The `recoveryFrom` resource

The `recoveryFrom` field of the `HybridControlPlane` resource drives a recovery. A typical resource looks like this:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  version: <the version of the old HM>
  globalParameters:
    internal_backup_folder: <new-backup-folder>
  recoveryFrom:
    mode: full            # or primary-only: see mode
    target:
      objectStoreSecretRef:
        name: edb-object-storage
        namespace: edb-system
      internalBackupFolder: <old-backup-folder>
      locationID: <old-location-id>
    reuse:
      objectStore: true
    preflight:
      enforce: true
    claim: false          # true only for a real DR: see claim
```

> **Warning**
>
> You can't change `spec.recoveryFrom` after the installation starts, because it drives what the installation does. Check every value before you apply the resource. If a value is wrong, rebuild the environment.

### `spec.globalParameters.internal_backup_folder`

The folder where the recovered HM writes its own backups. It isn't a `recoveryFrom` field, but a recovery depends on it. Use a new, unused folder name of 12 lowercase letters and digits. It must differ from [`target.internalBackupFolder`](#target), which is the old folder the recovered HM reads: equal values are rejected.

### `mode`

Set `primary-only` when only the location that hosted the control plane is gone and the other locations survive and keep running their Postgres clusters. Set `full` when everything was lost, as in a single installation, or when other locations were lost too. `primary-only` requires `target.locationID`.

The mode decides which restored `Location` resources come back with streaming disabled:

| Mode value     | Streaming disabled on    |
| -------------- | ------------------------ |
| `full`         | Every restored location  |
| `primary-only` | Only `target.locationID` |

`primary-only` leaves the surviving locations streaming, which is what lets the recovered control plane take back the Postgres clusters still running there.

> **Warning**
>
> With `full`, a surviving location also comes back with streaming disabled, and the HM console doesn't let you edit a cluster, or add a replica to it, while any part of the cluster is in such a location. If you set `full` but some locations weren't lost, re-enable streaming on them before you remove lost Postgres clusters, replicas or groups, as in [Fix streaming on the restored locations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/#7-fix-streaming-on-the-restored-locations).

A wrong mode is recoverable but not silent: `primary-only` where other locations were lost too leaves the recovered control plane streaming to locations that are gone, until you disable it on them in the same step.

### `target`

Identify the old installation in `target`: where its backups are stored, which folder holds them, and which location the old control plane ran in. It has three fields:

- `objectStoreSecretRef`: the secret that describes the old object storage, its provider, bucket and credentials, in the same format as the `edb-object-storage` secret of a running HM. The recovery reads the old backups in place. With [`claim: true`](#claim), it also writes its claim into the old backup folder, so the secret needs write access to the old bucket. For a drill, with `claim: false`, read access is enough. The name and the namespace are both required, and the secret must exist before you apply the resource.

- `internalBackupFolder`: the `internal_backup_folder` of the old HM. The recovered HM only reads this folder. Its own backups go to [`spec.globalParameters.internal_backup_folder`](#specglobalparametersinternal_backup_folder).

- `locationID`: the location the old control plane ran in. It must be a valid DNS label. It's required for `primary-only` and optional for `full`, but worth setting either way when several HM installations share a bucket.

### `reuse.objectStore`

Set it to `true`. It decides whether the object storage credentials come back from the backup, and its default, `false`, isn't what a recovery into the same bucket needs.

| The new HM uses                | Set it to             |
| ------------------------------ | --------------------- |
| The same bucket as the old one | `true`                |
| A bucket of its own            | `false` (the default) |

Only the first case is supported. See [Bucket reuse](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/#bucket-reuse).

With `true`, the operator restores the object storage credentials from the backup. These are the `edb-object-storage` secret, the per-project `edb-object-storage-prj-*` secrets, and the `slo-kv-store` config map that records which object storage each project is bound to. They come back together on purpose. If the recovery used the old bucket but bound the projects again from scratch, the projects would end up bound to the default object storage, permanently.

Regardless of this setting, the operator keeps a renamed copy of every object storage credential in the `hm-recovery` namespace, because restoring your Postgres clusters later reads their backups from the old bucket.

The image pull secrets are never restored. They must exist before the installation can start, so they're always the new environment's own.

### `preflight.enforce`

Defaults to `true`, which makes a failed preflight check stop the installation rather than letting it build a control plane on data that can't be restored. Set it to `false` only to turn the failures into warnings, for example when the old HM ran an operator earlier than 2.2.0, whose backup folder has no `hm-metadata.json` to check the version against. Confirm the versions match yourself first. The failures it lets through are recorded in `status.recovery.ignoredPreflightFailures`.

When you promote a standby secondary, the `--skip-operator-preflight` flag of `edbctl multi-dc promote` sets `preflight.enforce` to `false`.

> **Danger**
>
> `preflight.enforce: false` turns every failed operator check into a warning: the trust, credentials, backup, secrets, version and scenarios checks included. On a promotion, that includes the refusal to take over a primary that still answers the other locations. The promotion then claims the next epoch, but that primary keeps serving until it sees the higher epoch and has finished its fence actions, so both act as primary until then. Use it only when you have a reason to override each check.

### `preflight.allowMissingScenarios`

Defaults to `false`, which makes the preflight refuse a recovery when the new HM doesn't run every scenario the old one ran. The data of a missing scenario is recovered anyway, but its features are missing until you add the scenario.

The usual fix is to add the missing scenarios to `spec.scenarios`, with their install secrets: until the preflight passes, you can still change them, and the failed preflight runs again with the new list a minute later. Set `allowMissingScenarios` to `true` only to recover without them. When you promote a standby secondary, the `--allow-missing-scenarios` flag of `edbctl multi-dc promote` sets it. Like the rest of `spec.recoveryFrom`, set it before you apply the resource.

### `claim`

Defaults to `false`. Set it to `true` only for a real disaster recovery, when the old HM is gone.

With `claim: true`, the recovery records in the old backup folder that this HM has taken it over. The record, `hm-ownership.json`, holds an epoch: a number that identifies the current primary. Each takeover claims the next epoch. If the old HM comes back, it reads that record and fences itself: it pauses its backups, fences its internal databases and stops the server that manages its Postgres clusters. The claim can't be taken back.

Once the control plane is recovered, the claim also removes the old HM from the federation of this one. If you rebuild it later, it can only rejoin through a new federation join.

> **Warning**
>
> Leave `claim` off for a drill. A drill recovers from the folder of an HM that's still running, and `claim: true` would fence it.

If another HM has already claimed the same folder, the recovery fails and stays failed, and you must rebuild the environment.

## Recovery stages

The recovery runs in stages, before and after the installation. Read the current stage from `status.recovery.phase` and `status.recovery.stage` of the `HybridControlPlane` resource:

| Phase       | Stage                     | What it does                                                                                          |
| ----------- | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `Preparing` | `Preflight`               | Checks the old object storage and gates the installation                                              |
| `Preparing` | `Claim`                   | Only with [`claim: true`](#claim): records the takeover in the old backup folder                      |
| `Preparing` | `Fence`                   | Holds the new HM back until it's prepared                                                             |
| `Preparing` | `RemoveInternalDatabases` | Nothing to do on a new installation                                                                   |
| `Preparing` | `RestoreSecrets`          | Reads the control-plane secrets from the backup                                                       |
| `Prepared`  |                           | The installation goes ahead, with the internal databases created already recovered                    |
| `Restoring` | `AcquireSource`           | Gives Velero read-only access to the old backups                                                      |
| `Restoring` | `RestoreLocations`        | Restores the `Location` resources, with streaming disabled on the locations that `mode` selects       |
| `Restoring` | `RestorePGManagement`     | Restores the Postgres management resources, from the same backup                                      |
| `Restoring` | `FlipTopology`            | Only with [`claim: true`](#claim): removes the old HM from the federation                             |
| `Restoring` | `TakeBackup`              | Takes a Velero backup of the recovered state into the new backup folder, and waits for it to complete |
| `Completed` |                           | The control plane is recovered                                                                        |

`status.recovery.sourceBackup` names the backup the recovery restored, and `status.recovery.takenBackup` the one `TakeBackup` took. `TakeBackup` uses the `velero-backup-kube-state` schedule, so while that schedule is missing the stage fails, and it's retried until the schedule is back.

### Stages of a promotion

A promotion of a standby secondary is a recovery with `claim: true` that runs on an installed HM instead of a new one. It goes through the same stages, with these differences:

| Phase       | Stage                                                      | What happens on a promotion                                                                                                                                                                                                                                                                                                              |
| ----------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Preparing` | `Preflight`                                                | Waits for the standby's first sweep of the other locations, then runs the [preflight checks](#preflight-checks). A primary that still answers the other locations fails `RecoveryTakeoverChecker`. A standby that doesn't run every scenario the old primary ran fails `RecoveryScenariosChecker`, unless `allowMissingScenarios` is set |
| `Preparing` | `Claim`                                                    | Writes the standby as primary into the old backup folder's `hm-ownership.json`, one epoch above the existing record. Of the locations that claim at once, one wins. You can't take the claim back                                                                                                                                        |
| `Preparing` | `Fence`                                                    | Fences the standby for the takeover: its Velero schedule is paused and its internal databases are fenced, while its beacon server keeps running. Waits for the standby's installation to be deployed                                                                                                                                     |
| `Preparing` | `RemoveInternalDatabases`                                  | Records the internal databases that the backup can restore, deletes them and purges their archives. This stage is the point of no return                                                                                                                                                                                                 |
| `Preparing` | `RestoreSecrets`                                           | Overwrites the standby's secrets with the backup's, and parks the originals in the `hm-recovery` namespace                                                                                                                                                                                                                               |
| `Prepared`  |                                                            | The fence ends, and the internal databases are recreated recovered from the old primary's backups. Pods that read a restored secret restart                                                                                                                                                                                              |
| `Restoring` | `AcquireSource`, `RestoreLocations`, `RestorePGManagement` | As in a recovery. The standby's own `Location` keeps streaming                                                                                                                                                                                                                                                                           |
| `Restoring` | `FlipTopology`                                             | Removes the old primary from the standby's federation: its pairings and trust domains are deleted, and it's recorded as departed                                                                                                                                                                                                         |
| `Restoring` | `TakeBackup`                                               | Takes a Velero backup of the restored state into the standby's own backup folder, and waits for it. A failback right after the promotion then restores that state                                                                                                                                                                        |
| `Completed` |                                                            | This HM is the primary                                                                                                                                                                                                                                                                                                                   |

A standby that's taking over is fenced without the `Fenced` condition. The `Fenced` condition and column cover only a superseded primary. The fence that a takeover holds shows in `status.federationFence.reasons` as `TakingOver`, with the progress of each action in `status.federationFence.actions`.

Each surviving location sweeps the other locations once its primary has been unreachable for 5 minutes, and adopts the standby once the standby announces the higher epoch. A superseded primary that still answers prompts the other locations to sweep straight away, and every 2 minutes after.

### Which backup is restored

The recovery restores the newest completed full Velero backup in the old backup folder. HM takes these backups on two default schedules, hourly and daily. See [Default backup configuration](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/#default-backup-configuration) for the schedules and [Changing the default backup schedule](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/#changing-the-default-backup-schedule) to change them.

Changes made after the newest backup aren't recovered. A full backup is one that either schedule took, or any other backup of every namespace and resource, which may leave out only events and volume snapshots. A backup that leaves out more is skipped, however recent. If you take a backup before you recover, create it from the `velero-backup-kube-state` schedule so it counts as a full one.

## Preflight checks

If a check fails, `status.recovery.message` names it. If the old bucket can't be read, the checks after that one are skipped.

| Check                            | Fails when                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RecoveryTakeoverChecker`        | The HM where you apply the recovery is registered with the `secondary` role, is fenced, or is in a topology conflict. Only a primary or standalone HM can be recovered this way. If the HM is an installed standby secondary, [promote it](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/) instead: the promotion makes it the primary before the check runs |
| `RecoveryPrimaryLivenessChecker` | Never: it only warns when the HM follows a primary that isn't confirmed to be down                                                                                                                                                                                                                                                                                                                                                                        |
| `RecoveryBucketReachableChecker` | The old object storage can't be read with the given credentials                                                                                                                                                                                                                                                                                                                                                                                           |
| `RecoveryPrefixesChecker`        | No internal database has a base backup, or `velero/backups/` is empty under the folder. It also warns, naming them, about databases with no base backup: the installation brings those up empty                                                                                                                                                                                                                                                           |
| `RecoveryBackupChecker`          | No completed full Velero backup exists. See [Which backup is restored](#which-backup-is-restored)                                                                                                                                                                                                                                                                                                                                                         |
| `RecoveryBackupSecretsChecker`   | The backup to restore holds no secrets                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `RecoveryVersionChecker`         | `hm-metadata.json` records a different HM version than the one being installed, or the version can't be established                                                                                                                                                                                                                                                                                                                                       |
| `RecoveryScenariosChecker`       | The new HM doesn't run every scenario the old one ran. See [`preflight.allowMissingScenarios`](#preflightallowmissingscenarios)                                                                                                                                                                                                                                                                                                                           |
| `RecoveryEpochChecker`           | The takeover record in the old folder, `hm-ownership.json`, can't be read                                                                                                                                                                                                                                                                                                                                                                                 |

## Restore resources manually

The Velero stages don't retry on their own, and a stage can also be skipped. If a stage can't complete, restore the resources it covers with Velero yourself. `RestoreLocations` covers the `Location` resources, and `RestorePGManagement` covers the Postgres management resources. Set `BACKUP_NAME` to the backup the recovery restored, so that every resource comes from the same point in time:

```bash
export BACKUP_NAME=$(kubectl get hcp <name> -o jsonpath='{.status.recovery.sourceBackup}')
```

These manifests restore the resources from the `edb-system` namespace, where HM 2026.11 and later store them.

### Restore the `Location` resources

```yaml
kubectl apply -f - <<EOF
apiVersion: velero.io/v1
kind: Restore
metadata:
  name: restore-pg-control-plane-locations
  namespace: velero
spec:
  backupName: "${BACKUP_NAME}"
  existingResourcePolicy: none
  includedNamespaces: [ "edb-system" ]
  includedResources:
    - locations.beacon.enterprisedb.com
  restoreStatus:
    includedResources:
      - locations.beacon.enterprisedb.com
EOF
```

The `restoreStatus` section keeps a lost location's capabilities, so its clusters can be restored into another location.

A `Location` restored this way comes back with streaming enabled, and HM would try to manage the lost location's clusters again. Before you restore the Postgres management resources, disable streaming on each lost location:

```shell
edbctl dr set-location-streaming --id <location-id> --disable
```

For a multi-DC deployment, see [Fix streaming on the restored locations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/#7-fix-streaming-on-the-restored-locations).

### Restore the Postgres management resources

> **Warning**
>
> Before restoring, confirm that the `velero` ConfigMap doesn't exist in the `velero` namespace, or that `drMode` is set to `false` in it. Otherwise the restore can bring down a running database in a surviving location. If you ran a manual recovery on this cluster before, delete the ConfigMap or set `drMode` to `false`.

Restore the three groups of resources in this order, and monitor each restore before you start the next. Each manifest carries a `labelSelector` that leaves out unrelated Secrets, backups imported with `edbctl backup import`, and records that an earlier manual recovery restored. `BackupWrapper` resources restored before the `ClusterWrapper` resources they belong to are deleted again by the control plane.

1. Restore the cluster status:

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-pg-status
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     existingResourcePolicy: none
     includedNamespaces: [ "edb-system" ]
     includedResources:
       - remotepgs.beacon.enterprisedb.com
     labelSelector:
       matchExpressions:
         - key: beacon.enterprisedb.com/clusterwrapper-name
           operator: Exists
         - key: beacon.enterprisedb.com/unmanaged
           operator: NotIn
           values: ["true"]
         - key: beacon.enterprisedb.com/velero-restore
           operator: NotIn
           values: ["true"]
     restoreStatus:
       includedResources:
         - remotepgs.beacon.enterprisedb.com
   EOF
   ```

2. Restore the cluster and Postgres management resources:

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-pg-control-plane
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     existingResourcePolicy: none
     includedNamespaces: [ "edb-system" ]
     includedResources:
       - clusterwrappers.beacon.enterprisedb.com
       - secrets
     labelSelector:
       matchExpressions:
         - key: beacon.enterprisedb.com/clusterwrapper-name
           operator: Exists
         - key: beacon.enterprisedb.com/unmanaged
           operator: NotIn
           values: ["true"]
         - key: beacon.enterprisedb.com/velero-restore
           operator: NotIn
           values: ["true"]
     restoreStatus:
       includedResources:
         - clusterwrappers.beacon.enterprisedb.com
   EOF
   ```

3. Restore the database backups resources:

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-pg-control-plane-backups
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     existingResourcePolicy: none
     includedNamespaces: [ "edb-system" ]
     includedResources:
       - backupwrappers.beacon.enterprisedb.com
     labelSelector:
       matchExpressions:
         - key: beacon.enterprisedb.com/clusterwrapper-name
           operator: Exists
         - key: beacon.enterprisedb.com/unmanaged
           operator: NotIn
           values: ["true"]
         - key: beacon.enterprisedb.com/velero-restore
           operator: NotIn
           values: ["true"]
     restoreStatus:
       includedResources:
         - backupwrappers.beacon.enterprisedb.com
   EOF
   ```

To monitor a restore:

```shell
velero restore describe <restore-name> --details
kubectl get restore <restore-name> -n velero -o jsonpath='{.status.phase}{"\n"}'
```

Then confirm that the clusters are manageable through the recovered control plane:

```shell
edbctl cluster list
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
