---
title: Reviewing cluster health and host metrics
description: Review the Dashboard, the Cluster page, and host metrics to confirm that your ClickHouse cluster is healthy in Enterprise Manager for ClickHouse (CHEM).
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/cluster-health/
lastModified: 2026-12-16T11:16:45Z
---

# Reviewing cluster health and host metrics

Keep your ClickHouse® clusters available and efficient by watching their health in real time, and respond before a problem grows. Select a cluster from the list on the right side of the header before you start. The **Dashboard** and **Cluster** pages show data only for the selected cluster, and prompt you to choose one if none is selected.

## Checking the overall status of your cluster

Check the overall state of your cluster with the **Dashboard** page on the left sidebar. It combines live data from the monitored cluster with the host metrics that the host agents collect. The panels refresh every 5 seconds. If a panel can't load some of its data, it shows a notice that names the data that's unavailable.

### Spotting workload and host pressure

Use the charts to see how the cluster behaves over the last hour.

Watch the **Queries** chart to see running queries, pending asynchronous inserts, and failed queries per second for each node. A rising failure rate or a growing count of pending inserts points to a node that falls behind. To find the queries behind it, open [**Query Monitoring**](https://www.enterprisedb.com/docs/chem/queries/#monitoring-queries).

Compare the **Server CPU** and **Server Memory** charts with their limit lines to see how close each ClickHouse node runs to its capacity. **Server CPU** shows the cores that the ClickHouse process uses on each node, against the cores available to the node. **Server Memory** shows the memory that ClickHouse tracks on each node, against `max_server_memory_usage`. To see the load on the hosts themselves, use the **Host CPU** and **Host Memory** charts, which need host agents on your ClickHouse hosts. See [Viewing host metrics](#viewing-host-metrics).

### Confirming cluster state, replication, and storage

Use the cards on the right side of the page to confirm that the cluster is healthy:

- Check the **Cluster State** card. Its tag shows **Normal**, **Degraded**, or **Down**. The card lists the topology, how many nodes are up, the replicas in each shard, the number of Keeper servers that are connected, and the Keeper sessions. For the full picture, open the [**Cluster** page](#confirming-node-replica-and-keeper-health).
- Check the **Replication** card for **Read-Only Replicas**, **Max Replica Delay**, **Queue Size**, and **Failing Tasks**. A non-zero count of read-only replicas or failing tasks is highlighted. When tasks fail, the **Failing Queue Entries** table lists the node, table, task type, and last exception, so you know which replica to investigate.
- Check the **Disk** card before a disk fills up. Each node shows the usage of its fullest disk as a bar, which changes color at 75% and again at 90%, together with the percentage of free inodes.
- Check **Parts, Merges and Mutations** for **Merges Running**, with the duration of the longest merge, and **Mutations Not Done**. When mutations are unfinished, the **Unfinished Mutations** table shows the table, mutation, creation time, parts left to process, and the last failure.
- Check the **Backups** card for the **Total**, **Successful**, and **Failed** counts of the backups that ClickHouse ran with the `BACKUP` command, and the time of the **Last Successful** backup. The card reads `system.backups` on every replica, so it doesn't show backups that you make with external tools. If the last successful backup is old or empty, investigate your backup process.
- Check the **Overview** card for the **Uptime** and **ClickHouse Version** of the connected server, the **Chem Version**, the **Connections** count (TCP plus HTTP), and the **Last Sync** time of Enterprise Manager for ClickHouse (CHEM) with ClickHouse.

### Investigating recent errors

Find out what went wrong with **Recent Errors & Logs**. Review **Error counts, since restart** for the number of times each error occurred on each node, with the error code and last message. The counts come from `system.errors` and reset when a node restarts. Review **Logs, last hour** for warnings and errors that the nodes logged in the last hour, with their time, level, node, and message.

### Viewing host metrics

Check whether your hosts run out of CPU or memory with the **Host CPU** and **Host Memory** charts on the **Dashboard**. The host agents collect these metrics and send them to the metrics store, which CHEM reads for history. Read the **Host CPU** chart for the CPU cores in use on the hosts of the cluster, averaged across nodes. Read the **Host Memory** chart for the memory used by the busiest node and the average across nodes. Page cache and buffers count as free. The host charts show the machine as a whole, while the **Server CPU** and **Server Memory** charts show only the ClickHouse process.

> **Note**
>
> The host charts need a host agent that an administrator approved on each ClickHouse host, and a metrics store. See [Enabling host metrics](https://www.enterprisedb.com/docs/chem/installing/host_metrics/). Host CPU and memory usage are available only when ClickHouse runs on a virtual machine or bare metal host with `systemd`, not in containers. See [Compatibility](https://www.enterprisedb.com/docs/chem/overview/compatibility/#host-agent-compatibility). The collector on each host collects metrics every 60 seconds by default. To change the interval, set [`CHEM_OTEL_COLLECTION_INTERVAL`](https://www.enterprisedb.com/docs/chem/reference/#metrics-store).

If a chart shows a message instead of data, see [Host agents and host metrics](https://www.enterprisedb.com/docs/chem/troubleshooting/#host-agents-and-host-metrics).

## Confirming node, replica, and Keeper health

Verify that your cluster is online and in sync, and find the node or replica that causes a problem, with the **Cluster** page on the left sidebar.

> **Note**
>
> CHEM lists the clusters that the server in `CLICKHOUSE_URL` defines in `system.clusters`. The `default` cluster that ClickHouse defines covers only that one node. To see a cluster, define it in the `remote_servers` section of the ClickHouse configuration. See [Configuring the servers](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/rhel_compatible/#configuring-the-servers) in the ClickHouse documentation.

### Confirming cluster availability

To keep the data of your applications reachable, check the cards at the top of the **Overview** tab:

- Verify that **Cluster status** shows **Healthy**. **Degraded** means that a node is down, a replica is read-only or has an expired Keeper session, or a Keeper follower is out of sync or the ensemble has no leader. **Down** means that no node answers. The card says what's wrong, so use it to decide where to look next.
- Compare **Nodes up** with your expected node count. If nodes are down, find them in the **Nodes** table.
- Check the **Replication** card for **In sync** or **Degraded**, together with the largest replica delay. If it's degraded, look for read-only replicas or expired sessions in the **Replication** table.
- Check the **Keeper** card to confirm that the ensemble has a leader and that its followers are synced. Without a leader, replicated tables become read-only, so restore the Keeper quorum first.
- Compare **Connections** with `max_connections`. If the sum is near the limit, new client connections are refused, so close idle sessions or raise the limit.
- Check **Active queries** to see how many queries run across the cluster.

### Inspecting individual nodes

Use the **Nodes** table to review each node. The table shows the **Shard**, **Replica**, **Host**, **Port**, **Status** (**Up** or **Down**), ClickHouse **Version**, **Uptime**, **Errors**, the **Keeper** host that the node uses, and its **TCP** connections:

- A node that doesn't answer shows as **Down** with no version, uptime, Keeper host, or connections. Check its host and its ClickHouse service first.
- Isolate a subset of your cluster by filtering by shard or by status, or by entering part of a host name.
- Look for a node with a recent restart in **Uptime**, or with a high **Errors** count, and then open **Recent Errors & Logs** on the [Dashboard](#investigating-recent-errors) for details.

### Checking replication and Keeper

Find replicas that fall behind, and confirm that Keeper is healthy.

Use the **Replication** table to review each node's **Tables**, **Read-only** replicas, whether the Keeper **Session expired**, the replication **Queue** size, **Max delay (s)**, and **Active / total** replicas. Investigate any node with read-only replicas or a growing queue.

Use the **Keeper** table to review each member's **State**, whether it's **Connected**, its **Avg latency**, **Outstanding** requests, **Znodes**, and **Connections**. The tag in the section title shows **Quorum** or **No quorum**.

### Verifying that ClickHouse versions match

Use the **Versions** table to confirm that every node runs the same ClickHouse version. A **same on all nodes** tag confirms it. If versions differ, for example in the middle of an upgrade, the table shows how many nodes run each version.

### Reviewing Keeper connection events

Track when each node connected to or disconnected from Keeper with the **Configuration History** tab. Use it to find restarts and Keeper session problems that explain a replication or availability issue:

- Check the cards for the **Total events**, **Down events** (Keeper disconnects), **Up events** (Keeper connects), **Keeper reconnects**, and the **Most affected node** in the last 24 hours.
- Narrow the **Events** table to the last hour, the last 6 hours, or the last 24 hours, and filter it by kind, node, or severity.
- Read each event for its **Time**, **Node**, **Kind**, **Severity**, **Change** (the Keeper host and the reason), and **Count**. Disconnects are **Warning** events, and connects are **Info** events.
- Look for repeated events on one node to find restarts or unstable Keeper sessions. A node that stops can't record its own disconnect, so a restart appears as a **Connected** event with the reason `Initialization`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
