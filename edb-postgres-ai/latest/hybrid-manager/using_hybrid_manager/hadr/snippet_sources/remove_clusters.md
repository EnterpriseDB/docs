---
title: Remove Postgres clusters, replicas and groups from an affected location
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/snippet_sources/remove_clusters/
lastModified: 2026-12-18T15:31:16-05:00
---

# Remove Postgres clusters, replicas and groups from an affected location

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

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
