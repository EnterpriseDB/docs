---
title: Installing ClickHouse® and PostgreSQL (optional)
description: Install and configure ClickHouse, and optionally PostgreSQL, the storage backends WEM uses for metrics, logs, and application state.
product: WarehousePG Enterprise Manager
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/observability-stack/
lastModified: 2026-12-16T12:03:17Z
---

# Installing ClickHouse® and PostgreSQL (optional)

Install ClickHouse® to store the historical metrics and log data the OTel Collector forwards from every cluster node, and an optional PostgreSQL database for WEM's own configuration and application state. You must install ClickHouse before WEM, since WEM's configuration depends on knowing its address.

ClickHouse isn't bundled with WEM. The steps on this page cover one convenient path to a working instance using EDB's ClickHouse packages, but you can also point WEM at an existing ClickHouse instance you already manage, on any host reachable from every cluster node's OTel Collector or gateway collector. See ClickHouse's own [documentation](https://clickhouse.com/docs) for sizing, replication, and other production configuration this page doesn't cover.

You can install ClickHouse:

- **On the standby coordinator:** the simplest topology for a single WHPG cluster. If your cluster has no standby coordinator, install it on the coordinator instead.
- **On a dedicated monitoring host, outside the cluster:** keeps observability components isolated from the cluster's own nodes.

Regardless of topology, install the gateway collector only when systems outside your WHPG cluster, such as applications, send telemetry to the same ClickHouse instance. A single WHPG cluster sending data directly to ClickHouse doesn't need one.

## Installing ClickHouse

> **Note: ClickHouse package names have changed**
>
> The `edb-clickhouse-server` packages are deprecated and no longer available. EDB now provides the ClickHouse server as `altinity-clickhouse-server`, along with `altinity-clickhouse-client` and `altinity-clickhouse-common-static`. The steps on this page use the new package names. For details, see the [ClickHouse release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/rel_notes26_8_11_10003_2edb4/).

Install ClickHouse on your host of choice:

1. Configure the EDB repository, then install the ClickHouse packages:

   ### RHEL

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo yum install -y altinity-clickhouse-server altinity-clickhouse-client
   ```

   ### Debian 13

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.deb.sh" | sudo -E bash
   sudo apt-get update
   sudo apt-get install -y altinity-clickhouse-server altinity-clickhouse-client
   ```

   > **Note: Air-gapped environments**
   >
   > The `altinity-clickhouse-server` and `altinity-clickhouse-client` packages depend on `altinity-clickhouse-common-static`. `yum install` pulls it in automatically. If you download the packages to install on a host without access to the EDB repository, download all three:
   >
   > ```bash
   > sudo yum download altinity-clickhouse-server altinity-clickhouse-client altinity-clickhouse-common-static
   > ```

2. Modify the contents `/etc/clickhouse-server/config.xml` by adding your settings as a drop-in file under `config.d/`, which ClickHouse merges in automatically. Fragments are only merged at startup, so this setting has no effect until you restart ClickHouse.

   Set the following parameters:

   - **Listen address** (`listen_host`): the network interface ClickHouse binds to. Required, since ClickHouse listens on `localhost` only by default and needs to accept connections from the gateway collector and from WEM.
   - **TCP port** (`tcp_port`): the port for ClickHouse's native protocol, used by `clickhouse-client`, WEM, and the gateway collector. Already `9000` by default, the value WEM expects, so no change is needed unless you want a different port.
   - **Logger**: log level and destination. Optional, the defaults already write to the same log paths, just at a more verbose level than this configuration sets.

   Set them in a single drop-in file:

   ```bash
   sudo mkdir -p /etc/clickhouse-server/config.d
   sudo tee /etc/clickhouse-server/config.d/observability.xml << 'EOF'
   <clickhouse>
       <!-- Listen on all interfaces, or restrict to the WEM host IP address -->
       <listen_host>0.0.0.0</listen_host>

       <!-- Already ClickHouse's own default and the value WEM expects.
            Uncomment only to override it. -->
       <!-- <tcp_port>9000</tcp_port> -->

       <logger>
           <level>information</level>
       </logger>
   </clickhouse>
   EOF
   ```

3. Set a password for the default ClickHouse user. This example uses ClickHouse's built-in `default` user, but any ClickHouse user works, as long as you use the same username consistently in the gateway collector and WEM configuration:

   ```bash
   sudo tee /etc/clickhouse-server/users.d/default-password.xml << 'EOF'
   <clickhouse>
       <users>
           <default>
               <password><your-password></password>
           </default>
       </users>
   </clickhouse>
   EOF
   ```

4. Optional: change the default storage location of the ClickHouse data to a larger file system. By default, ClickHouse keeps its data under `/var/lib/clickhouse`, where it stores the metrics and logs WEM collects, so a small `/var` file system can fill up. To use a larger file system, create the directories on it and give them to the `clickhouse` user. This example uses `/data/clickhouse`, so replace it with your own path:

   ```bash
   sudo mkdir -p /data/clickhouse/{tmp,user_files,format_schemas,access}
   sudo chown -R clickhouse:clickhouse /data/clickhouse
   sudo chmod 750 /data/clickhouse
   ```

   Point ClickHouse at them in a drop-in file. The trailing slashes are required:

   ```bash
   sudo tee /etc/clickhouse-server/config.d/storage.xml << 'EOF'
   <clickhouse>
       <path>/data/clickhouse/</path>
       <tmp_path>/data/clickhouse/tmp/</tmp_path>
       <user_files_path>/data/clickhouse/user_files/</user_files_path>
       <format_schema_path>/data/clickhouse/format_schemas/</format_schema_path>
       <!-- Optional: SQL-created users and grants (small) -->
       <user_directories>
           <local_directory>
               <path>/data/clickhouse/access/</path>
           </local_directory>
       </user_directories>
   </clickhouse>
   EOF
   ```

   Make this change before you start ClickHouse for the first time. To move the tables of an installation that already holds data, see [Storage location of the tables](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/metrics/#storage-location-of-the-tables).

5. Start ClickHouse:

   ```bash
   sudo systemctl daemon-reload
   sudo systemctl start clickhouse-server
   sudo systemctl status clickhouse-server
   ```

6. Verify ClickHouse is accepting connections:

   ```bash
   clickhouse-client --password "<your-password>" --query "SELECT 1"
   ```

7. Confirm that ClickHouse is listening on all interfaces:

   ```bash
   grep -A1 listen_host /var/lib/clickhouse/preprocessed_configs/config.xml
   ss -tlnp | grep ':9000'
   ```

   If you moved the data in the optional step, replace `/var/lib/clickhouse` with your new path, for example `/data/clickhouse`.

8. Test that port `9000`, the port WEM and the gateway collector connect to, is reachable from another cluster node rather than from ClickHouse's own host:

   ```bash
   timeout 5 bash -c 'echo > /dev/tcp/<clickhouse-host>/9000' && echo "Port 9000 is open"
   ```

## Installing PostgreSQL (optional)

WEM needs a Postgres database to store its own configuration and application state, dashboards, alert rules, and user accounts, separate from the WHPG cluster it monitors. You can host this data on a dedicated instance, or reuse your WHPG cluster's own Postgres server instead. See [Application state](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/wem/#application-state) for the trade-offs and the role to create either way.

To set up a dedicated instance:

1. Download and install PostgreSQL from the [official downloads page](https://www.postgresql.org/download/), or install it using your system package manager.

2. Initialize the database, then enable and start the PostgreSQL service. See the [PostgreSQL documentation](https://www.postgresql.org/docs/current/server-start.html) for details.

3. On PostgreSQL 13 and earlier, `password_encryption` defaults to `md5`, which is incompatible with the `scram-sha-256` authentication method this procedure's `pg_hba.conf` step uses. Check the setting, and fix it if needed, before creating the role:

   ```bash
   sudo -i -u postgres psql -c "SHOW password_encryption;"
   sudo -i -u postgres psql -c "ALTER SYSTEM SET password_encryption = 'scram-sha-256';"
   sudo -i -u postgres psql -c "SELECT pg_reload_conf();"
   ```

4. Create the role WEM connects with. See [Application state](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/wem/#application-state) for the exact privileges required:

   ```sql
   CREATE ROLE wem_admin WITH LOGIN PASSWORD '<your-password>' CREATEDB;
   ```

5. Configure `pg_hba.conf` to allow `wem_admin` to authenticate with a password, using `all` for the database field since `wem setup` connects to the `postgres` maintenance database before switching to `wem`:

   ```
   host    all    wem_admin    127.0.0.1/32    scram-sha-256
   host    all    wem_admin    ::1/128         scram-sha-256
   ```

6. Verify PostgreSQL is accepting connections:

   ```bash
   pg_isready -h <postgres-host> -p 5432
   ```

## Next steps

If your deployment needs the gateway collector, continue to [Installing the gateway collector](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/collector/).

Otherwise, continue to [Installing WEM](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/wem/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
