---
title: Switching over to a replica cluster
description: Learn how to perform a planned switchover in Hybrid Manager to promote a replica cluster to primary, and what to check before you start.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/switchover-clusters/
lastModified: 2026-12-18T15:37:45-05:00
---

# Switching over to a replica cluster

A switchover is a planned role change between a primary cluster and a replica cluster in a different location. It promotes the replica cluster to primary and demotes the current primary to a replica.

> **Warning: Both clusters must be able to reach each other before you switch over**
>
> Before the new primary starts accepting writes, it must copy the last changes from the current primary over the network. If the new primary can't reach the current primary's connection endpoint, the switchover can't finish, and neither cluster accepts writes until the connection is restored.
>
> This requirement matters most when your clusters are in different locations, for example different regions, data centers, or virtual private clouds (VPCs).

## Before you start a switchover

Complete these checks before you start a switchover:

1. Check that the cluster has a healthy, deployed replica cluster to promote. The **Replica Clusters** section of the **Overview** tab lists the primary cluster and its replica clusters. If there's no healthy, deployed replica cluster, **Switchover Primary** doesn't appear. Unlike the replica, the primary cluster doesn't need to be healthy for **Switchover Primary** to appear, see [Switchover versus forced failover](#switchover-versus-forced-failover).

2. Take a backup of the cluster. If the switchover fails and you can't recover the clusters, you can restore from this backup. For more information, see [Backups](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/backup_restore/backups/).

3. Check that each cluster can reach the other. Traffic must flow in both directions between the two clusters' connection endpoints on port 5432. Each cluster must also be able to reach your backup object storage.

4. Check each cluster's network access type. Private access works only if the two locations are connected. For example, they can share a network or use VPC peering, a virtual private network (VPN), or a private interconnect. Public access works as long as your firewalls and allowed IP ranges permit traffic between the two locations. You can mix public and private access, but only if the clusters can still reach each other.

5. If you recently changed a cluster's network access type, wait. Changing between public and private gives the cluster a new connection address. Don't switch over until the new address is assigned and resolvable from the other location.

6. Check that both the primary cluster and the replica cluster are healthy, and that the replica cluster is actively replicating from the primary.

## Switching over to a replica cluster

To switch over to a replica cluster:

1. From the project page, select **Clusters > Postgres Clusters**, and then select the cluster.

2. From the detailed view of the cluster, select **Quick Actions > Switchover Primary**.

   If **Switchover Primary** is unavailable, the cluster can't be switched over at the moment.

3. In the Switchover dialog, in **Promoting to Primary**, select the replica cluster to promote. The current primary appears under **Demoting to Replica**.

   If the current primary is unreachable or unhealthy, turn on **Force failover**. This promotes the replica without waiting for the current primary, so any writes on the current primary that haven't replicated to the replica yet will be lost. If the primary is unhealthy, **Force failover** is on by default, and you can't confirm the switchover until it's on.

4. To confirm, enter `promote <replica cluster name>` in the field. For example, `promote Replica Cluster B`.

5. Select **Confirm Switchover**.

After a few minutes, the **Replica Clusters** section of the **Overview** tab shows the promoted replica cluster with the **Primary** badge. The former primary shows the **Replica** badge.

## Switching over using the CLI

You can also switch over using the edbctl command-line interface (CLI). Run:

```shell
edbctl cluster switchover-primary --id <cluster-id> --replica-id <replica-id>
```

Where `<cluster-id>` is the unique ID of the cluster and `<replica-id>` is the unique ID of the replica cluster to promote.

To find both IDs, in the HM console:

1. Go to the cluster's **Properties** tab.

2. Use the drop-down list to select the primary or replica cluster.

The ID appears in the **ID** field. For all options, see [edbctl cluster switchover-primary](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_cluster/#edbctl-cluster-switchover-primary).

## If a switchover doesn't finish

If the clusters can't reach each other, you might see these symptoms:

- The new primary doesn't finish promoting.
- Both clusters reject writes with `cannot execute INSERT in a read-only transaction`. The clusters don't accept new writes until the new primary and the old primary complete their handshake.

To recover:

- Restore connectivity between the two clusters. The switchover then finishes on its own.
- Don't delete or restart the cluster's pods. It doesn't help, and the pods aren't recreated until the switchover finishes.
- Don't retry the switchover.
- If you can't restore connectivity, contact EDB Support by [creating a support ticket](https://support.enterprisedb.com). Recovering without the old primary can lose the most recent transactions and requires rebuilding the other cluster.
- If you can't recover the clusters, restore from the backup you took before the switchover. For more information, see [Restores](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/backup_restore/restores/).

## Switchover versus forced failover

A switchover is a planned role change. It needs both the primary cluster and the replica cluster online, healthy, and able to reach each other.

A forced failover is for when the primary's location is lost or unreachable. It promotes the replica without waiting for the old primary, so any changes that hadn't reached the replica yet are lost. Use it only when you can't recover the primary in time.

In the HM console, after selecting **Switchover Primary**, turn on **Force failover** in the Switchover dialog. A forced failover requires only that the replica cluster is healthy and deployed. It doesn't need connectivity between the clusters, and the replica cluster can end up inconsistent with the old primary. If the primary is unhealthy, a regular switchover isn't possible — the dialog turns on **Force failover** by default and won't let you confirm until it's on.

You can also force a failover from the CLI. Add `--force` to the `edbctl cluster switchover-primary` command.

For the failover procedure in a multi-data-center deployment, see [Manual failover](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/multi_dc/multi-dc/#manual-failover).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
