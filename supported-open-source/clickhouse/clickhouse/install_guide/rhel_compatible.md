---
title: Installing Server Builds on Linux
description: Install Server Builds on Linux using EDB RPM or DEB packages.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/rhel_compatible/
lastModified: 2026-12-07T17:08:06Z
---

# Installing Server Builds on Linux

EDB distributes ClickHouse® as RPM and DEB packages. The following packages are available in both formats:

| Package                             | Description                                                                                                                                                                                           | Install on                        |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `altinity-clickhouse-server`        | ClickHouse server engine, systemd services, and default configuration files. Includes `clickhouse-keeper.service`, so server nodes can run Keeper alongside the server without an additional package. | Server nodes                      |
| `altinity-clickhouse-client`        | `clickhouse-client`, `clickhouse-local`, `clickhouse-benchmark`, and related tools.                                                                                                                   | Server nodes, remote client hosts |
| `altinity-clickhouse-common-static` | Compiled ClickHouse binary, required by the server and client packages. `dnf` and `apt-get` install and update it automatically as a dependency, so you don't need to list it explicitly.             | All server and client nodes       |
| `altinity-clickhouse-keeper`        | Standalone Keeper binary for dedicated coordination nodes. Only needed for multi-node deployments that run Keeper on separate nodes.                                                                  | Dedicated Keeper nodes only       |

For an explanation of node roles and deployment topologies, see [Architecture](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/architecture/).

## Prerequisites

- A supported platform and architecture. See [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/compatibility/).
- `sudo` or root access
- An EDB subscription token, available from the [EDB customer portal](https://www.enterprisedb.com/accounts/login)

## Deploying a single node

ClickHouse runs as a standalone instance with no cluster coordination required. Suitable for development, testing, and single-tenant analytical workloads.

1. Install the packages:

   ### Rocky Linux

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
   sudo dnf install -y \
     altinity-clickhouse-server \
     altinity-clickhouse-client
   ```

   ### Debian

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.deb.sh" | sudo -E bash
   sudo apt-get install -y \
     altinity-clickhouse-server \
     altinity-clickhouse-client
   ```

   The package manager pulls in `altinity-clickhouse-common-static` automatically as a dependency.

2. Start the server:

   ```bash
   sudo systemctl enable clickhouse-server
   sudo systemctl start clickhouse-server
   ```

   Verify the server is running:

   ```bash
   sudo systemctl status clickhouse-server
   ```

3. Connect using the ClickHouse command-line client:

   ```bash
   clickhouse-client
   ```

   By default, the `default` user has no password. To set one, run the following after connecting:

   ```sql
   ALTER USER default IDENTIFIED BY 'yourpassword';
   ```

   Then connect with:

   ```bash
   clickhouse-client --password
   ```

4. Check the server version:

   ```sql
   SELECT version();
   ```

## Deploying a cluster

A cluster deployment distributes data across multiple server nodes using sharding, replication, or both. Replication requires ClickHouse Keeper running on at least three nodes. For an explanation of sharding, replication, and Keeper roles, see [Architecture](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/architecture/).

The following steps walk through a five-node deployment: four server nodes across two shards with two replicas each, with Keeper co-located on node-1 and node-2 and running as a dedicated service on node-5. Adjust the configuration for your own topology.

| Node   | Role                       | Shard | Replica |
| ------ | -------------------------- | ----- | ------- |
| node-1 | ClickHouse server + Keeper | 1     | 1       |
| node-2 | ClickHouse server + Keeper | 1     | 2       |
| node-3 | ClickHouse server          | 2     | 1       |
| node-4 | ClickHouse server          | 2     | 2       |
| node-5 | Keeper                     |       |         |

### Installing packages

1. Set up the EDB repository on every node:

   #### Rocky Linux

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
   ```

   #### Debian

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.deb.sh" | sudo -E bash
   ```

2. Install the role-appropriate packages on each node.

   On each server node:

   #### Rocky Linux

   ```bash
   sudo dnf install -y \
     altinity-clickhouse-server \
     altinity-clickhouse-client
   ```

   #### Debian

   ```bash
   sudo apt-get install -y \
     altinity-clickhouse-server \
     altinity-clickhouse-client
   ```

   For co-located deployments, `altinity-clickhouse-server` already includes `clickhouse-keeper.service`, so no additional package is needed.

   On each dedicated Keeper node:

   #### Rocky Linux

   ```bash
   sudo dnf install -y altinity-clickhouse-keeper
   ```

   #### Debian

   ```bash
   sudo apt-get install -y altinity-clickhouse-keeper
   ```

### Configuring Keeper

Configure all Keeper nodes before starting any service. Use a minimum of three Keeper nodes to tolerate one node failure.

1. The package installs a default `/etc/clickhouse-keeper/keeper_config.xml`. Replace its contents on each Keeper node with the following, setting `<server_id>` to a unique integer (`1`, `2`, `3`) per node:

   ```xml
   <clickhouse>
       <listen_host>0.0.0.0</listen_host>
       <keeper_server>
           <tcp_port>9181</tcp_port>
           <server_id>1</server_id><!-- Set to 1, 2, or 3 depending on the node -->
           <log_storage_path>/var/lib/clickhouse/coordination/log</log_storage_path>
           <snapshot_storage_path>/var/lib/clickhouse/coordination/snapshots</snapshot_storage_path>
           <coordination_settings>
               <operation_timeout_ms>10000</operation_timeout_ms>
               <session_timeout_ms>30000</session_timeout_ms>
               <raft_logs_level>information</raft_logs_level>
           </coordination_settings>
           <raft_configuration>
               <server><id>1</id><hostname><node-1-ip></hostname><port>9234</port></server>
               <server><id>2</id><hostname><node-2-ip></hostname><port>9234</port></server>
               <server><id>3</id><hostname><node-5-ip></hostname><port>9234</port></server>
           </raft_configuration>
       </keeper_server>
   </clickhouse>
   ```

### Configuring the servers

Each server node needs a cluster configuration that defines the remote servers, Keeper endpoints, and the node's own shard and replica identity.

1. Create `/etc/clickhouse-server/config.d/cluster.xml` on each server node, adjusting the `<shard>` and `<replica>` values in the `<macros>` section for each node:

   | Node   | `<shard>` | `<replica>` |
   | ------ | --------- | ----------- |
   | node-1 | 01        | 01          |
   | node-2 | 01        | 02          |
   | node-3 | 02        | 01          |
   | node-4 | 02        | 02          |

   ```xml
   <clickhouse>
       <listen_host>0.0.0.0</listen_host>
       <remote_servers>
           <my_cluster>
               <shard>
                   <internal_replication>true</internal_replication>
                   <replica><host><node-1-ip></host><port>9000</port></replica>
                   <replica><host><node-2-ip></host><port>9000</port></replica>
               </shard>
               <shard>
                   <internal_replication>true</internal_replication>
                   <replica><host><node-3-ip></host><port>9000</port></replica>
                   <replica><host><node-4-ip></host><port>9000</port></replica>
               </shard>
           </my_cluster>
       </remote_servers>
       <zookeeper>
           <node><host><node-1-ip></host><port>9181</port></node>
           <node><host><node-2-ip></host><port>9181</port></node>
           <node><host><node-5-ip></host><port>9181</port></node>
       </zookeeper>
       <macros>
           <cluster>my_cluster</cluster>
           <shard>01</shard><!-- Adjust per node, see table above -->
           <replica>01</replica><!-- Adjust per node, see table above -->
       </macros>
       <distributed_ddl>
           <path>/clickhouse/task_queue/ddl</path>
       </distributed_ddl>
   </clickhouse>
   ```

### Starting services

1. Start Keeper on all Keeper nodes. On each Keeper node:

   ```bash
   sudo systemctl enable clickhouse-keeper
   sudo systemctl start clickhouse-keeper
   ```

2. Verify each Keeper node is healthy. Run the following on each Keeper node. A healthy node responds with `imok`:

   ```bash
   clickhouse-keeper-client -h 127.0.0.1 -p 9181 -q "ruok"
   ```

   ```output title="Output"
   imok
   ```

3. Confirm quorum is formed from any one Keeper node. A value of `2` means two followers are synced to the leader, confirming all three Keeper nodes have formed a quorum:

   ```bash
   clickhouse-keeper-client -h 127.0.0.1 -p 9181 -q "mntr" | grep zk_synced_followers
   ```

   ```output title="Output"
   zk_synced_followers	2
   ```

4. Start the server on all server nodes:

   ```bash
   sudo systemctl enable clickhouse-server
   sudo systemctl start clickhouse-server
   ```

5. Verify the server is running on each server node:

   ```bash
   sudo systemctl status clickhouse-server
   ```

### Connecting to the cluster

1. Connect to any server node from a host with `altinity-clickhouse-client` installed:

   ```bash
   clickhouse-client -h <server-node-ip>
   ```

   By default, the `default` user has no password. To set one, run the following after connecting:

   ```sql
   ALTER USER default IDENTIFIED BY 'yourpassword';
   ```

   Then connect with:

   ```bash
   clickhouse-client -h <server-node-ip> --password
   ```

2. Confirm all server nodes are registered. `system.clusters` lists server nodes only, so the dedicated Keeper node-5 doesn't appear:

   ```sql
   SELECT cluster, shard_num, replica_num, host_name
   FROM system.clusters
   WHERE cluster = 'my_cluster';
   ```

   ```output title="Output"
   ┌─cluster────┬─shard_num─┬─replica_num─┬─host_name───┐
   │ my_cluster │         1 │           1 │ <node-1-ip> │
   │ my_cluster │         1 │           2 │ <node-2-ip> │
   │ my_cluster │         2 │           1 │ <node-3-ip> │
   │ my_cluster │         2 │           2 │ <node-4-ip> │
   └────────────┴───────────┴─────────────┴─────────────┘
   ```

### Testing replication and sharding

Create a local `ReplicatedMergeTree` table and a `Distributed` table on top of it. Insert some rows and query both tables to confirm that replication is working within each shard and that the distributed table aggregates data across all shards.

1. Create a local storage table. The `ReplicatedMergeTree` engine stores data physically on each node and replicates it within the shard:

   ```sql
   CREATE TABLE events ON CLUSTER my_cluster (
       event_id   UInt32,
       user_id    UInt32,
       event_type String,
       created_at DateTime
   ) ENGINE = ReplicatedMergeTree('/clickhouse/tables/{shard}/events', '{replica}')
   ORDER BY event_id;
   ```

2. Create a `Distributed` table on top of `events`. Unlike the local table, it stores no data. It routes queries to `events` across all shards and aggregates the results:

   ```sql
   CREATE TABLE events_dist ON CLUSTER my_cluster (
       event_id   UInt32,
       user_id    UInt32,
       event_type String,
       created_at DateTime
   ) ENGINE = Distributed(my_cluster, default, events, rand());
   ```

3. Insert some rows via `events_dist`. The `rand()` sharding key distributes each row across shards:

   ```sql
   INSERT INTO events_dist VALUES
       (1, 101, 'login',    now()),
       (2, 102, 'purchase', now()),
       (3, 103, 'logout',   now()),
       (4, 104, 'login',    now());
   ```

4. Query the local table on any server node. Each node returns only the rows on its shard. The specific rows vary depending on how `rand()` distributed them:

   ```sql
   SELECT * FROM events;
   ```

   ```output title="Output"
   ┌─event_id─┬─user_id─┬─event_type─┬─────────────created_at─┐
   │        2 │     102 │ purchase   │ 2026-06-10 14:48:15    │
   │        3 │     103 │ logout     │ 2026-06-10 14:48:15    │
   └──────────┴─────────┴────────────┴────────────────────────┘
   ```

5. Query `events_dist` from any node to confirm all rows are returned across shards:

   ```sql
   SELECT * FROM events_dist ORDER BY event_id;
   ```

   ```output title="Output"
   ┌─event_id─┬─user_id─┬─event_type─┬─────────────created_at─┐
   │        1 │     101 │ login      │ 2026-06-10 14:48:15    │
   │        2 │     102 │ purchase   │ 2026-06-10 14:48:15    │
   │        3 │     103 │ logout     │ 2026-06-10 14:48:15    │
   │        4 │     104 │ login      │ 2026-06-10 14:48:15    │
   └──────────┴─────────┴────────────┴────────────────────────┘
   ```

## Next steps

- [Connect to ClickHouse and run your first queries](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/getting_started/)
- [Read and write WarehousePG data from ClickHouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/connecting_warehousepg/)
- [Query Apache Iceberg® tables from ClickHouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/reading_iceberg/)
- [Let AI agents query ClickHouse with the MCP Server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/)
- [Send Postgres query telemetry to ClickHouse with pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/installing/)
- [Query ClickHouse from Postgres with pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/installing/)

## Upgrading

Check [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/) for the ClickHouse server version you're upgrading to before you start.

On a cluster, repeat the following steps one node at a time, keeping at least one replica per shard on its current version until the upgrade completes. See the [upstream ClickHouse upgrade guidance](https://clickhouse.com/docs/operations/update) for version-skipping limits and other considerations for large clusters.

1. Refresh the EDB repository metadata, so the package manager sees the new version instead of what it last cached:

   ### Rocky Linux

   ```bash
   sudo dnf makecache
   ```

   ### Debian

   ```bash
   sudo apt-get update
   ```

2. Download and install the updated packages:

   ### Rocky Linux

   ```bash
   sudo dnf update -y \
     altinity-clickhouse-server \
     altinity-clickhouse-client
   ```

   ### Debian

   ```bash
   sudo apt-get install -y --only-upgrade \
     altinity-clickhouse-server \
     altinity-clickhouse-client
   ```

   The package manager pulls in a matching update to `altinity-clickhouse-common-static` automatically, the same way it does at install time.

   On a dedicated Keeper node, update the Keeper package instead:

   ### Rocky Linux

   ```bash
   sudo dnf update -y altinity-clickhouse-keeper
   ```

   ### Debian

   ```bash
   sudo apt-get install -y --only-upgrade altinity-clickhouse-keeper
   ```

3. Restart the updated service:

   ```bash
   sudo systemctl restart clickhouse-server
   ```

   Or, on a dedicated Keeper node:

   ```bash
   sudo systemctl restart clickhouse-keeper
   ```

4. Verify the running version:

   ```bash
   clickhouse-client --query "SELECT version();"
   ```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
