---
title: Recovering from a lost data-only location in a multi-DC deployment
description: Recover Hybrid Manager after losing a data-only (secondary) location in a multi-DC deployment by stopping streaming to the lost location, removing the Postgres clusters, replicas and groups that ran there, and bringing up a replacement location.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/data_location/
lastModified: 2026-12-18T15:28:18-05:00
---

# Recovering from a lost data-only location in a multi-DC deployment

A data-only (secondary) location holds Postgres clusters but not the control plane. When one is lost, the control plane is healthy: it still holds the HM console, the HM-internal databases and the management resources for every location. You don't restore the control plane. Instead, you tell the control plane to stop managing the lost locations, recover the Postgres clusters, replicas and groups that ran there, and bring up the replacement locations.

A location counts as lost even after you replace it.

## Before you start

Make yourself familiar with:

- [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/overview/)
- [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/)
- [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/)

> **Warning**
>
> You must constantly test and update your organization's DR procedure for it to remain valid.

## Prerequisites

- Your deployment shares one object storage bucket across all locations, as described in [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/).
- Every location runs HM 2026.10 or later (Innovation Release), or HM 1.5 or later (LTS).
- On HM 2026.11 and later, including 1.5, edbctl 1.11.0 or later is required, with organization-level permission: changing the streaming of a location affects every project.

## 1. Stop remote-resource streaming to the lost locations

While a location is unreachable, the control plane keeps trying to stream resource-management messages to it. Disabling that stream stops the error loop and allows you to delete control-plane resources belonging to a location that can no longer acknowledge deletions.

Disable streaming on every location that was lost, and only on those. Base the decision on whether the location was lost, not on whether it's healthy now.

> **Important**
>
> Only disable streaming once you've confirmed the location is genuinely down, rather than experiencing a transient network problem. This procedure assumes the location won't recover on its own.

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

### HM version 2026.11 or later (including 1.5)

Disable streaming on the Location with [`edbctl disaster-recovery set-location-streaming`](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_disaster_recovery/#edbctl-disaster-recovery-set-location-streaming) (the `edbctl dr` alias):

```shell
edbctl dr set-location-streaming --id <location-id> --disable
```

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`.

Confirm it took effect:

```shell
edbctl location list
```

You can also check in the HM console: the **Locations** page shows `StreamingDisabled` for the location. Treat it as an operator-declared "this location is down or under recovery" marker.

### Check streaming across all locations

#### HM version 2026.10 (or earlier)

List every location with its streaming setting:

```shell
kubectl get location -n default \
  -o custom-columns='NAME:.metadata.name,STREAMING_DISABLED:.spec.stream.remoteResources.disabled'
```

A location showing `false` or `<none>` has streaming enabled.

#### HM version 2026.11 or later (including 1.5)

List every location and check the Streaming column:

```shell
edbctl location list
```

Streaming must be disabled on every lost location, including one you've already replaced with a new location that reuses its ID, and on no other location.

Keep streaming disabled on a lost location until you've removed the clusters that ran there, so HM doesn't recreate them from scratch. The control plane needs streaming on the other locations to manage and repair the clusters still running there.

## 2. Remove the Postgres clusters, replicas and groups that ran in the lost locations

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

## 3. Bring up a replacement location

Deploy the replacement location the same way you deployed the original: configure it as described in [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/), then install it as described in [Installing Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/). Then confirm it has connected to the control plane and is heartbeating:

```shell
edbctl location list
```

What you do with the lost location's `Location` resource depends on whether the replacement reuses its location ID.

### The replacement reuses the location ID

The replacement registers as the same `Location` resource, which still has streaming disabled. Re-enable streaming before you create clusters, replicas or groups there.

Re-enable streaming on a location that was lost only when both of these are true:

- Every Postgres cluster, replica and group that ran in it has been removed. If you re-enable streaming before that, HM creates them again from scratch, rather than from their backups.

- The location is back: its replacement has connected to the control plane and is heartbeating. If you re-enable streaming on a location that is still lost, HM lets you create clusters there, but nothing answers, so they stay pending.

#### HM version 2026.10 (or earlier)

Patch the `Location` custom resource on the control plane:

```shell
kubectl patch location <location-name> -n default \
  --type merge \
  -p '{"spec":{"stream":{"remoteResources":{"disabled":false}}}}'
```

Confirm it took effect by listing every location with its streaming setting:

```shell
kubectl get location -n default \
  -o custom-columns='NAME:.metadata.name,STREAMING_DISABLED:.spec.stream.remoteResources.disabled'
```

A location showing `false` or `<none>` has streaming enabled.

#### HM version 2026.11 or later (including 1.5)

Re-enable streaming on the Location with [`edbctl disaster-recovery set-location-streaming`](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_disaster_recovery/#edbctl-disaster-recovery-set-location-streaming):

```shell
edbctl dr set-location-streaming --id <location-id> --enable
```

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`.

Confirm it took effect by listing every location and checking the Streaming column:

```shell
edbctl location list
```

### The replacement uses a different location ID

The replacement registers as a new `Location` resource, with streaming enabled. Don't re-enable streaming on the lost one, because that location never comes back. Once the Postgres clusters, replicas and groups that ran there have been removed, delete it:

#### HM version 2026.10 (or earlier)

```shell
kubectl delete location <location-name> -n default
```

#### HM version 2026.11 or later (including 1.5)

```shell
kubectl delete location <location-name> -n edb-system
```

## 4. Rebuild the Postgres clusters, replicas and groups you removed

Rebuild the topology you lost, in the replacement location or another healthy one:

- Restore each cluster you deleted from its most recent backup. See [Restoring clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/restore-clusters/).
- Create new replicas for the clusters whose replicas you removed.
- Create new data groups for the clusters whose groups you removed. See [Creating data groups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/).

## 5. Verify the recovery

As a final step, confirm:

- Every Postgres cluster you intended to keep exists and is healthy:

  ```shell
  edbctl cluster list
  ```

- Clusters in locations that never went down show no restart and no data loss.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
