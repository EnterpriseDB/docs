---
title: Installing pg_stat_ch
description: Configure ClickHouse, then install and configure the pg_stat_ch extension on your Postgres installation.
product: pg_stat_ch
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/installing/
lastModified: 2026-12-07T17:08:06Z
---

# Installing pg\_stat\_ch

Configure ClickHouse® first, then install and configure pg\_stat\_ch on your Postgres installation.

## Configuring ClickHouse®

Set up ClickHouse before configuring Postgres.

> **Note**
>
> This procedure targets a single ClickHouse node. Data isn't replicated or sharded automatically, so the node you provision here is also the one pg\_stat\_ch must point at later, and the one you query back. For a multi-node cluster, see the note on `pg_stat_ch.clickhouse_host` under [Installing and configuring pg\_stat\_ch](#installing-and-configuring-pg_stat_ch).

1. Provision the `pg_stat_ch` schema before configuring Postgres. The [ClickHouse setup guide](https://pg-stat-ch.clickhouse.com/guides/clickhouse) from the pg\_stat\_ch documentation applies the migrations in the [upstream pg\_stat\_ch repository](https://github.com/ClickHouse/pg_stat_ch) with [goose](https://github.com/pressly/goose), a database migration tool. Install goose, then clone the repository to get the migrations:

   ```bash
   git clone https://github.com/ClickHouse/pg_stat_ch.git
   cd pg_stat_ch
   ```

2. Create the `pg_stat_ch` database, then apply the migrations to ClickHouse. The migrations create the `events_raw` table and its materialized views:

   ```bash
   clickhouse-client --host <your-clickhouse-host> --port 9000 --database default \
     --query "CREATE DATABASE IF NOT EXISTS pg_stat_ch"
   goose -dir schema/migrations clickhouse "tcp://<your-clickhouse-host>:9000?database=pg_stat_ch" up
   ```

   Replace `<your-clickhouse-host>` with your server's hostname or IP, adjusting the port and adding credentials as needed. goose applies every migration in [`schema/migrations`](https://github.com/ClickHouse/pg_stat_ch/tree/main/schema/migrations) in order.

3. Verify the schema was created:

   ```sql
   -- in ClickHouse
   SHOW TABLES FROM pg_stat_ch;
   ```

4. Create a dedicated user for pg\_stat\_ch and grant it access to `events_raw`:

   ```sql
   -- in ClickHouse
   CREATE USER pg_stat_ch IDENTIFIED WITH sha256_password BY 'your-password';
   GRANT INSERT ON pg_stat_ch.events_raw TO pg_stat_ch;
   GRANT SELECT ON pg_stat_ch.events_raw TO pg_stat_ch;
   ```

   The `SELECT` grant is required too, ClickHouse runs the materialized views as the inserting user on every insert.

## Installing and configuring pg\_stat\_ch

Run the following steps on your Postgres instance. For the supported platforms, Postgres versions, and Postgres distributions, see [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/compatibility/).

1. Set up the EDB repository for ClickHouse and install the package for your Postgres distribution and version:

   ### Rocky Linux

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
   sudo dnf install -y <package-name>
   ```

   ### Debian

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.deb.sh" | sudo -E bash
   sudo apt-get install -y <package-name>
   ```

   Where:

   - `<your-token>` is the token you received when you registered for the EDB subscription.
   - `<package-name>` is the package for your Postgres distribution and version, where `<version>` is the Postgres major version (16, 17, or 18):

     | Postgres distribution        | Package name                                |
     | ---------------------------- | ------------------------------------------- |
     | Community Postgres           | `edb-pg<version>-pg-stat-ch`                |
     | EDB Postgres Advanced Server | `edb-as<version>-pg-stat-ch`                |
     | EDB Postgres Extended Server | `edb-postgresextended-<version>-pg-stat-ch` |

     For example, `edb-pg18-pg-stat-ch` version `0.4.2-2edb2` installs pg\_stat\_ch for Postgres 18.

2. Edit `postgresql.conf` and append pg\_stat\_ch to the list of shared libraries using a comma separator:

   ```ini
   # postgresql.conf
   shared_preload_libraries = '<other_libraries>,pg_stat_ch'
   ```

3. Still from `postgresql.conf`, point pg\_stat\_ch at your ClickHouse server:

   ```ini
   # postgresql.conf
   pg_stat_ch.clickhouse_host = '<clickhouse-host>'
   pg_stat_ch.clickhouse_port = 9000
   pg_stat_ch.clickhouse_database = 'pg_stat_ch'
   pg_stat_ch.clickhouse_user = '<clickhouse-user>'
   pg_stat_ch.clickhouse_password = '<clickhouse-password>'
   pg_stat_ch.enabled = on
   ```

   Where:

   - `clickhouse_host` is the hostname or IP address of the ClickHouse server to send telemetry to, the same node you provisioned in [Configuring ClickHouse](#configuring-clickhouse). Connect to this same host when querying the data back.
   - `clickhouse_port` is ClickHouse's native protocol port. Defaults to `9000`.
   - `clickhouse_database` is a database on the ClickHouse server. It's where `events_raw` and its materialized views live. Defaults to `pg_stat_ch`, the database created in [Configuring ClickHouse](#configuring-clickhouse). If you provisioned the schema under a different database name, update this setting to match.
   - `clickhouse_user` and `clickhouse_password` are credentials for the ClickHouse user created in [Configuring ClickHouse](#configuring-clickhouse), with `INSERT` and `SELECT` on `events_raw`.
   - `enabled` turns telemetry collection on or off without unloading the extension. Unlike the connection settings, this setting takes effect on a reload (`pg_ctl reload` or `SELECT pg_reload_conf();`), no restart needed.

   See the [configuration reference](https://pg-stat-ch.clickhouse.com/reference/configuration) from the pg\_stat\_ch documentation for the complete list of configuration parameters, including queue sizing, batching, and TLS options.

   > **Note**
   >
   > `pg_stat_ch.clickhouse_host` takes a single host, there's no cluster-aware setting. If your ClickHouse deployment is a multi-node cluster, point it at a single entry point, a specific node, a `Distributed` table target, or a load balancer in front of the cluster, rather than listing multiple hosts.
   >
   > The migrations in [Configuring ClickHouse](#configuring-clickhouse) create plain `MergeTree` and `AggregatingMergeTree` tables, so data only lives on whichever node received it, it isn't replicated or sharded automatically. To make it visible from any node in a cluster, you'd need to modify that schema yourself: replace those engines with `ReplicatedMergeTree` and `ReplicatedAggregatingMergeTree` for replication, or add `Distributed` tables on top for sharding, backed by a configured ClickHouse cluster and Keeper. See [Architecture](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/architecture/) for these concepts.

4. Restart Postgres for both changes to take effect, then create the extension and verify the EDB build:

   ```sql
   -- in Postgres
   CREATE EXTENSION pg_stat_ch;
   SELECT pg_stat_ch_version();
   ```

5. Verify telemetry is flowing:

   ```sql
   -- in Postgres
   SELECT * FROM pg_stat_ch_stats();
   ```

   `pg_stat_ch_stats()` returns counters for events queued, exported, and failed. pg\_stat\_ch captures activity across every database on this Postgres instance, not only the one where you ran `CREATE EXTENSION`, the `db_name` column on each event records which database it came from. See the [SQL functions reference](https://pg-stat-ch.clickhouse.com/reference/functions) from the pg\_stat\_ch documentation for the complete list. Trigger an immediate flush instead of waiting for the next scheduled batch, or reset the counters:

   ```sql
   -- in Postgres
   SELECT pg_stat_ch_flush();
   SELECT pg_stat_ch_reset();
   ```

6. Check the background worker is running:

   ```sql
   -- in Postgres
   SELECT pid, backend_type, state, wait_event
   FROM pg_stat_activity
   WHERE backend_type = 'pg_stat_ch exporter';
   ```

   If it doesn't appear, check the Postgres log for errors, under the data directory's `log` subdirectory by default, or via `journalctl -u <service-name>` if Postgres runs under systemd.

## Next steps

- [Monitoring Postgres with pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/monitoring_postgres/): query the telemetry in ClickHouse.
- [Installing the ClickHouse server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/) or [creating a cluster with the Kubernetes operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/): set up the ClickHouse destination for pg\_stat\_ch.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
