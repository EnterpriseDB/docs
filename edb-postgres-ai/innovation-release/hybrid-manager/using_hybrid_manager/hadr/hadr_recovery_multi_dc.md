---
title: Disaster recovery for a multi-DC Hybrid Manager deployment
description: How disaster recovery differs when Hybrid Manager is deployed across multiple data centers, for both a lost data-only location and a lost control plane.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/
lastModified: 2026-12-18T15:37:45-05:00
---

# Disaster recovery for a multi-DC Hybrid Manager deployment

Recovering a [multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/multi_dc/multi-dc/) builds on the [single-installation procedure](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/), with extra steps because the installation you're recovering is one member of a group: the control plane manages Postgres clusters that run in other locations, and those locations must be reconnected to the recovered control plane afterwards.

## Before you start

Make yourself familiar with:

- [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/overview/)
- [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/)
- [Disaster recovery for a single Hybrid Manager installation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/): the base for rebuilding a lost control plane. Don't configure its Velero plugin, even when every location was lost: this page has you delete and restore the affected Postgres clusters in its own steps.
- [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/multi_dc/multi-dc/)

> **Warning**
>
> You must constantly test and update your organization's DR procedure for it to remain valid. This is especially true for multi-DC, where recovery involves reconnecting locations that weren't themselves lost.

> **Note**
>
> From HM 2026.11, when the control plane is down, the HM operator can recover it for you: you install the new HM with `spec.recoveryFrom`, in `primary-only` mode when only the control plane location was lost, or `full` mode when other locations were lost too. See [Operator-driven disaster recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/). Follow this page for what the operator doesn't cover, such as recovering into an environment with its own bucket.

## Prerequisites

- Your deployment shares one object storage bucket across all locations, as described in [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/multi_dc/multi-dc/).
- Every location runs HM 2026.10 or later.
- If HM version is 2026.11 (or later), edbctl version 1.11.0 (or later) is required.

## Which failure are you recovering from?

The procedure depends on which member of the deployment was lost:

| What was lost                                                                                          | What still works                                                            | Go to                                                         |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------- |
| One or more **data-only (secondary) locations**                                                        | The control plane, the HM console, and (possibly) other data-only locations | [A data-only location is down](#a-data-only-location-is-down) |
| The **control plane (primary) location**, and possibly one or more **data-only (secondary) locations** | Postgres clusters in the surviving locations keep running                   | [The control plane is down](#the-control-plane-is-down)       |
| The **control plane (primary) location** and **all** data-only (secondary) locations                   | Nothing                                                                     | [The control plane is down](#the-control-plane-is-down)       |

In this topic, an affected location is any location that was lost, even if it has since been replaced.

## A data-only location is down

The control plane is healthy, so it still holds the HM console, the HM-internal databases and the management resources for every location. **Most of the single-installation procedure doesn't apply**, because you're not restoring a control plane. What you need to do is tell the control plane to stop managing the failed location(s), recover the Postgres clusters, replicas and groups that were running there, and then bring up the replacement location(s).

### 1. Stop remote-resource streaming to the failed location(s)

Disable streaming on every location that was lost, and only on those, following the steps in [Disable resource streaming on an affected location](#disable-resource-streaming-on-an-affected-location). Base the decision on whether the location was lost, not on whether it's healthy now:

- **A location that was lost**: disable streaming, even if a replacement is already running under the same location ID and is healthy. Streaming stays disabled until the clusters that ran there have been removed, so HM doesn't create them again from scratch. You re-enable it in [Bring up a replacement location](#3-bring-up-a-replacement-location).
- **A location that was never lost**: keep streaming enabled. The control plane needs it to manage the Postgres clusters still running there, and to repair the clusters that have replicas or groups in it.

Once all the affected locations have been patched, [check streaming across all locations](#check-streaming-across-all-locations), then proceed to the next section.

### 2. Remove the Postgres clusters, replicas and groups that ran in the failed location

Follow the steps in [Remove Postgres clusters, replicas and groups from an affected location](#remove-postgres-clusters-replicas-and-groups-from-an-affected-location).

Once all Postgres clusters, replicas and groups that ran in the failed location have been removed, proceed to the next section. Until then, keep streaming disabled on the failed location.

### 3. Bring up a replacement location

Deploy the replacement location with the same installation procedure you used originally, then confirm it has connected to the control plane and is heartbeating:

```shell
edbctl location list
```

What you do with the failed location's `Location` resource depends on whether the replacement reuses its location ID:

- **Same location ID**: the replacement registers as the same `Location` resource, which still has streaming disabled. Follow [Re-enable resource streaming on a location](#re-enable-resource-streaming-on-a-location), only once the Postgres clusters, replicas and groups that ran there have been removed, and before you create clusters, replicas or groups there.

- **Different location ID**: the replacement registers as a new `Location` resource, with streaming enabled. Don't re-enable streaming on the failed one, because that location never comes back. Once the Postgres clusters, replicas and groups that ran there have been removed, delete it:

  #### HM version 2026.10 (or earlier)

  ```shell
  kubectl delete location <location-name> -n default
  ```

  #### HM version 2026.11 (or later)

  ```shell
  kubectl delete location <location-name> -n edb-system
  ```

Then rebuild the topology you lost:

- Restore each cluster you deleted from its most recent backup in the HM console, into the replacement location or another healthy one.
- Create the replicas and groups you removed in the replacement location.

### 4. Verify recovery

Follow the steps in [Verify the recovery](#verify-the-recovery).

## The control plane is down

The control plane holds the beacon server and the management resources for every location, so recovering it means restoring the control plane itself. Postgres clusters in the surviving locations **keep running throughout the process** and are re-adopted by the recovered control plane without a restart or needing a restore.

From HM 2026.11, the HM operator can do most of this for you: install the new control plane with `spec.recoveryFrom` and `mode: primary-only`, or `mode: full` if data-only locations were lost too, as in [Operator-driven disaster recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/). The steps below remain the procedure for what it doesn't cover.

### Recover the control plane at the same portal domain

> **Important**
>
> Recover the control plane using the **same** `portal_domain_name` as the installation you lost, pointing that name at the new Kubernetes cluster.

The portal domain is the identity the other locations trust and the address they reach the control plane on. Keeping it means the surviving locations stay configured correctly: their `clusterGroups` still names the control plane, and their federated trust relationship with it remains valid. Recovering at a different portal domain gives the control plane a new identity, and every surviving location then has to be reconfigured to recognize and reach it.

Plan for this before you need it. The replacement cluster must be reachable at that name and must serve a certificate valid for it.

### Differences from the single-installation procedure

**The object storage bucket must not change.** In this topology every location uses the same bucket, and only the control plane is being replaced, so the new instance must use the same bucket as the old one, but with a different folder. Set `spec.globalParameters.internal_backup_folder` on the new instance to a value **different** from the previous installation.

**Know what the restore will and won't bring back before you run it.** Control-plane resources are backed up on a schedule, so recent management changes may not be in the backup you restore from. Read [Recovery point for management state](#recovery-point-for-management-state) before you begin, so you know what to check afterwards.

**Restore from the namespace that holds the resources in your backup.** The Velero manifests in this topic restore the HM management resources from the `edb-system` namespace, where HM 2026.11 and later store them. If you restore a backup that you took on HM 2026.10 or earlier, those resources are in the `default` namespace. In that case, set `includedNamespaces` to `[ "default" ]` in each manifest.

### 1. Restore the `Location` resources

Restore the `Location` resources from the Velero backup if a data-only location was lost along with the control plane, or if the recovered control plane uses a different location ID from the one it replaces. If neither applies, you can skip the restore below: surviving locations register themselves again once they reconnect, and the new installation creates the control plane's own `Location`, with streaming enabled. You disable it in the next step.

A lost location's agent never reconnects, so this restore is the only way its `Location` resource comes back. It has to exist before you can disable streaming to it in the next step.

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
EOF
```

Each location reaches the control plane at its portal domain, so provided you recovered at the same portal domain, the locations reconnect on their own, with nothing to reconfigure on them. This is the main reason to keep that name.

Confirm every location is registered and heartbeating again:

```shell
edbctl location list
```

#### Trust between locations

A recovered control plane has a new identity signing certificate, so each surviving location is holding a trust bundle for it that is no longer valid.

Provided you recovered at the same portal domain, you don't need to do anything about this. The recovered control plane publishes its new trust bundle to the shared object storage, and each surviving location picks it up and updates its copy automatically, typically within a few minutes. The locations' own trust bundles are unaffected, so the control plane continues to trust them without being reconfigured.

Confirm each location holds a federated trust domain for the control plane:

```shell
kubectl get clusterfederatedtrustdomain
```

### 2. Stop remote-resource streaming to the failed locations

The `Location` resources restored in step 1 come back as they were when the backup was taken, normally with streaming enabled, including on the locations that are lost. If you skipped that restore, the new installation created the control plane's own `Location`, also with streaming enabled. The control plane location was lost, so it counts as a lost location here, even though the recovered control plane is now running in it.

Before step 3 restores the cluster resources, disable streaming on every location that was lost, and only on those, following the steps in [Disable resource streaming on an affected location](#disable-resource-streaming-on-an-affected-location). Base the decision on whether the location was lost, not on whether it's healthy now:

- **A location that was lost**: disable streaming, even if a replacement is already running under the same location ID and is healthy. Streaming stays disabled until the clusters that ran there have been removed, so HM doesn't create them again from scratch. You re-enable it in [Bring up a replacement location](#3-bring-up-a-replacement-location).
- **A location that was never lost**: keep streaming enabled. The control plane needs it to manage the Postgres clusters still running there, and to repair the clusters that have replicas or groups in it.

Once all the affected locations have been patched, [check streaming across all locations](#check-streaming-across-all-locations), then proceed to the next section.

### 3. Restore the control-plane resources

> **Warning**
>
> Before restoring, confirm that the `velero` ConfigMap doesn't exist in the `velero` namespace, or that `drMode` is set to `false` in it. Otherwise the restore can bring down a running database in a surviving location.

First, restore the cluster status:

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
  restoreStatus:
    includedResources:
      - remotepgs.beacon.enterprisedb.com
EOF
```

Then, restore the cluster and Postgres management resources:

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
  restoreStatus:
    includedResources:
      - clusterwrappers.beacon.enterprisedb.com
EOF
```

Finally, restore the database backups resources separately:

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
  restoreStatus:
    includedResources:
      - backupwrappers.beacon.enterprisedb.com
EOF
```

> **Warning**
>
> The order matters. `BackupWrapper` resources restored before the `ClusterWrapper` resources they belong to will be deleted again by the control plane.

Monitor each restore before starting the next:

```shell
velero restore describe <restore-name> --details
kubectl get restore <restore-name> -n velero -o jsonpath='{.status.phase}{"\n"}'
```

Then confirm the clusters are manageable through the recovered control plane:

```shell
edbctl cluster list
```

### 4. Remove the Postgres clusters, replicas and groups that ran in the failed location

Follow the steps in [Remove Postgres clusters, replicas and groups from an affected location](#remove-postgres-clusters-replicas-and-groups-from-an-affected-location).

Once all Postgres clusters, replicas and groups that ran in the failed location have been removed, re-enable streaming on the control plane location, as in [Re-enable resource streaming on a location](#re-enable-resource-streaming-on-a-location). Then you can restore each cluster you deleted from its most recent backup in the HM console, into the control plane location or any surviving data-only location, and proceed to the next section. Keep streaming disabled on the lost data-only locations until you bring them up in the next section.

> **Warning**
>
> If you re-enable streaming on the control plane location before you delete the clusters, HM creates them again from scratch instead of from their backups.

### 5. Locations lost in DR

If a data-only (secondary) location was lost alongside the control plane (primary) location, follow [Bring up a replacement location](#3-bring-up-a-replacement-location) for it.

### 6. Verify recovery

Follow the steps in [Verify the recovery](#verify-the-recovery).

## Recovery point for management state

Control-plane Kubernetes resources are backed up by Velero on a schedule (once per day by default). Restoring the control plane can therefore lose up to 24 hours of **management-state** changes. Postgres data itself is unaffected: the clusters in surviving locations never went down.

Changes made after the last Velero backup produce specific symptoms after the restore:

- A cluster you **deleted** is recreated.
- A cluster you **created** has no management representation, and isn't manageable through the control plane.
- A **scaling** operation is reversed.
- A replica you **added** is removed.
- A replica you **removed** is added back.

To narrow this window, increase the backup frequency with `spec.componentsParameters.upm-velero.schedule`, and take an on-demand Velero backup after making management changes such as adding a replica or scaling a cluster. See [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/).

## Disable resource streaming on an affected location

While a location is unreachable, the control plane keeps trying to stream resource-management messages to it. Disabling that stream stops the error loop and allows you to delete control-plane resources belonging to a location that can no longer acknowledge deletions.

### HM version 2026.10 (or earlier)

Patch the `Location` custom resource on the control plane:

```shell
kubectl patch location <location-name> -n default \
  --type merge \
  -p '{"spec":{"stream":{"remoteResources":{"disabled":true}}}}'
```

Confirm it took effect:

```shell
kubectl get location <location-name> -n default -o jsonpath='{.status.conditions}' | jq
```

You should see a `StreamingDisabled` condition:

```text
- lastTransitionTime: "2026-07-02T00:39:53Z"
  message: Remote-resource streaming to this location is disabled
  reason: StreamingDisabledBySpec
  status: "True"
  type: StreamingDisabled
```

### HM version 2026.11 (or later)

Disable streaming on the Location with [`edbctl disaster-recovery set-location-streaming`](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_disaster_recovery/#edbctl-disaster-recovery-set-location-streaming) (the `edbctl dr` alias):

```shell
edbctl dr set-location-streaming --id <location-id> --disable
```

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`.

Confirm it took effect:

```shell
edbctl location list
```

> **Important**
>
> Only disable streaming once you've confirmed the location is genuinely down, rather than experiencing a transient network problem. This procedure assumes the location won't recover on its own.

> **Note**
>
> The **Locations** page in the HM console shows `StreamingDisabled` for the location. Treat it as an operator-declared "this location is down or under recovery" marker.

### Check streaming across all locations

#### HM version 2026.10 (or earlier)

List every location with its streaming setting:

```shell
kubectl get location -n default \
  -o custom-columns='NAME:.metadata.name,STREAMING_DISABLED:.spec.stream.remoteResources.disabled'
```

A location showing `false` or `<none>` has streaming enabled.

#### HM version 2026.11 (or later)

List every location and check the Streaming column:

```shell
edbctl location list
```

Streaming must be disabled on every location that was lost, including any location that already has a replacement running under the same location ID, and on no other location.

## Re-enable resource streaming on a location

Re-enable streaming on a location that was lost only when both of these are true:

- Every Postgres cluster, replica and group that ran in it has been removed, as in [Remove Postgres clusters, replicas and groups from an affected location](#remove-postgres-clusters-replicas-and-groups-from-an-affected-location). If you re-enable streaming before that, HM creates them again from scratch, rather than from their backups.

- The location is back: its replacement has connected to the control plane and is heartbeating. If you re-enable streaming on a location that is still lost, HM lets you create clusters there, but nothing answers, so they stay pending.

A location that was never lost but has streaming disabled by mistake is the exception: re-enable it straight away.

### HM version 2026.10 (or earlier)

Patch the `Location` custom resource on the control plane:

```shell
kubectl patch location <location-name> -n default \
  --type merge \
  -p '{"spec":{"stream":{"remoteResources":{"disabled":false}}}}'
```

### HM version 2026.11 (or later)

Re-enable streaming on the Location with [`edbctl disaster-recovery set-location-streaming`](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_disaster_recovery/#edbctl-disaster-recovery-set-location-streaming):

```shell
edbctl dr set-location-streaming --id <location-id> --enable
```

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`.

Then [check streaming across all locations](#check-streaming-across-all-locations) to confirm it took effect.

## Remove Postgres clusters, replicas and groups from an affected location

Check every running Postgres cluster. What you can recover depends on each cluster's topology, specifically whether it had replicas or data groups in a surviving location.

> **Important**
>
> Before you remove anything, [check streaming across all locations](#check-streaming-across-all-locations) and confirm that every location with streaming disabled is one that was lost. If a location that was never lost has streaming disabled, [re-enable it](#re-enable-resource-streaming-on-a-location) first: repairing a cluster in place, such as with a forced failover or by dropping a lost group, needs that location to be streaming.
>
> Keep streaming disabled on the affected locations until you finish. See [Re-enable resource streaming on a location](#re-enable-resource-streaming-on-a-location).

### A cluster that ran only in affected locations

If all of a cluster's replicas or groups ran in affected locations, nothing of it survives. Delete the cluster in the HM console, then restore its most recent backup into a healthy location. Changes made after that backup are lost.

### A cluster with replicas in an affected location

1. Delete every replica in the affected location that isn't the primary.

2. If the primary was in the affected location, promote a surviving replica with a forced failover:

   ```shell
   edbctl cluster switchover-primary --id <cluster-id> --replica-id <replica-id> --force
   ```

   A forced failover doesn't wait for the former primary, so any changes it hadn't yet replicated are lost. Once the new primary is healthy, delete the former primary.

3. Create new replicas in a healthy location, or wait until the replacement location is available and create them there. You can then use the cluster normally.

### A cluster with groups in an affected location

If only the witness group survives, the cluster can't be recovered in place. Delete the whole cluster and restore its most recent backup into a healthy location. Changes made after that backup are lost.

Otherwise:

1. Delete the groups that ran in the affected location, noting their names.

2. Connect to each node of every surviving group. For each deleted group, drop each of its nodes with `bdr.drop_node`, then drop the group itself with `bdr.drop_node_group`. A data group usually has three nodes, and a witness group one:

   ```sql
   SELECT bdr.drop_node(node_name := '<node-name>', force := true);
   SELECT bdr.drop_node_group(node_group_name := '<group-name>');
   ```

   `bdr.drop_node_group` can fail with either of these errors. If it does, run it again:

   ```text
   ERROR:  drop of node group <group-name> failed with: could not establish consensus leader (08007)
   ERROR:  drop of node group <group-name> failed with: node group "<group-name>" to drop must not have any unparted nodes
   ```

   If it fails with `ERROR:  drop of node group <group-name> failed with: node group <group-name> not found`, the group is already gone and you can move on.

   For example, if data group `p-a690el3cg2-a` and witness group `p-a690el3cg2-c` were both lost, run the following on each node of the surviving data group `p-a690el3cg2-b`:

   ```sql
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-1', force := true);
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-2', force := true);
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-3', force := true);
   SELECT bdr.drop_node_group(node_group_name := 'p-a690el3cg2-a');

   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-c-1', force := true);
   SELECT bdr.drop_node_group(node_group_name := 'p-a690el3cg2-c');
   ```

3. Create new groups in a healthy location, or wait until the replacement location is available and create them there. You can then use the cluster normally.

## Verify the recovery

As a final step, confirm:

- Every Postgres cluster you intended to keep exists and is healthy:

  ```shell
  edbctl cluster list
  ```

- After a control-plane restore, each restored cluster has been individually reviewed for stale configuration (reversed scaling, re-created deletions, or missing clusters), per [Recovery point for management state](#recovery-point-for-management-state).

- Clusters in locations that never went down show no restart and no data loss.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
