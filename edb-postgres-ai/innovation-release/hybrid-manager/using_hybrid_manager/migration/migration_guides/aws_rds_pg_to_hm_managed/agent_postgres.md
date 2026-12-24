---
title: Configuring the EDB Postgres AI agent to register your AWS RDS/Aurora PostgreSQL database
description: Configure the EDB Postgres AI agent to connect to your AWS RDS or Aurora PostgreSQL source database, register it with Hybrid Manager, and enable schema ingestion and migration assessment.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/agent_postgres/
lastModified: 2026-12-18T15:37:45-05:00
---

# Configuring the EDB Postgres AI agent to register your AWS RDS/Aurora PostgreSQL database

Configure the EDB Postgres AI agent (packaged as `beacon-agent`) to establish a secure connection with HM and retrieve schema and migration assessment data from your Postgres source.

## Prerequisites

- **Machine user and access key**: Created in [Creating a machine user in HM](https://www.enterprisedb.com/docs/tools/agent/create_machine_user/). Store the access key in an environment variable:

  ```shell
  export BEACON_AGENT_ACCESS_KEY="baak_your_key_here"
  ```

- **pg\_dump**: The EDB Postgres AI agent uses `pg_dump` to extract DDL from your Postgres source. Ensure `pg_dump` is installed and configured on your auxiliary machine. See [Configuring your auxiliary machine](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/auxiliary_machine/) for installation instructions, compatibility rules, and credential setup.

> **Note**
>
> The agent substitutes environment variables referenced in `beacon_agent.yaml` at runtime, so setting `$BEACON_AGENT_ACCESS_KEY` in your environment before running the agent is sufficient. Environment variables always take precedence over static values in the YAML.

<details>
<summary><p>Recommendations for setting environment variables</p></summary>

We recommend handling sensitive data, such as `$BEACON_AGENT_ACCESS_KEY` or `$DSN`, as environment variables managed through a secrets manager. This strategy prevents sensitive credentials from being stored in plaintext configuration files. If you use environment variables, make sure they're available to the EDB Postgres AI agent while it's running.

Consult your organization's IT department on the safest approach for production environments.

For short-lived migrations or testing and demo purposes, you can use the `export` command in an active terminal session.

</details>

## Obtaining HM connection parameters

The agent requires specific values from your HM installation. Contact your administrator for:

- **Beacon server hostname**: The internal endpoint for the `beacon_server`.

  When configuring the HM installation, administrators must specify an internal endpoint for the `beacon_server` service. Ask the administrator or installer of your HM instance to provide the hostname (URL) they set for the `beacon_server` service in the Helm chart configuration file used for installation. They'll look up the value they set for `parameters.upm-beacon.server_host` (or `BEACON_SERVICE_DOMAIN_NAME`) in the `values.yaml` file. You'll need this value later to configure the EDB Postgres AI agent.

- **Root certificate path (if required)**: If your HM instance uses a self-signed or internal CA, obtain the `ca_public.crt` file. Store it on the agent machine (for example, `/etc/beacon/ca_public.crt`).

  The EDB Postgres AI agent requires a trusted connection to the `beacon_server` service in your HM instance. If the server running the EDB Postgres AI agent doesn't inherently trust HM's TLS certificate (managed by your organization's security infrastructure), ask the administrator or installer of your HM instance to provide the file with the certificate. You'll need to provide the directory path to this certificate later to configure the EDB Postgres AI agent.

See [Administrative tasks](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/admin_tasks/) for more information about the `beacon_server` and root certificate.

## Verifying connectivity

Once you have the HM connection parameters, verify that your auxiliary machine can reach both the Postgres source and HM. The following ports must be open:

| Destination                        | Port                                                                                                | Used by                           |
| ---------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------- |
| Postgres host                      | 5432 (default for PostgreSQL, AWS RDS, and Aurora); 5444 (default for EDB Postgres Advanced Server) | Both agents (database connection) |
| HM `beacon_server`                 | 9443                                                                                                | EDB Postgres AI agent             |
| HM DMS service (`RW_SERVICE_HOST`) | 443 (HTTPS)                                                                                         | DMS agent                         |

> **Note**
>
> Ports 5432 and 5444 are defaults. If your Postgres database is configured to listen on a different port, use that port instead and ensure it's open on your network.

Verify connectivity to each host and port with `nc`:

```shell
# Postgres source
nc -zv <postgres-host-name-or-ip> 5432

# HM beacon server
nc -zv <beacon_server_hostname> 9443

# HM DMS service
nc -zv <rw-service-hostname> 443
```

A successful connection returns `succeeded!`. If you see `Connection refused` or `Operation timed out`, the port isn't reachable and must be opened before proceeding.

## Defining source database connection parameters

The data source name (DSN) is the connection string for your Postgres source.

**Format:**

```shell
DSN="postgresql://<migration_user>:<migration_user_password>@<host>:<port>/<database_name>"
```

### Self-managed Postgres

Set the DSN as an environment variable before running the agent or configuring the service:

```shell
export DSN="postgresql://migration_user:password@postgres-host:5432/mydb"
```

If your database has SSL disabled, append `?sslmode=disable`:

```shell
export DSN="postgresql://migration_user:password@postgres-host:5432/mydb?sslmode=disable"
```

### AWS RDS PostgreSQL

Use the RDS instance endpoint as the host. RDS enforces SSL by default, so append `?sslmode=require`:

```shell
export DSN="postgresql://migration_user:password@myinstance.abc123.us-east-1.rds.amazonaws.com:5432/mydb?sslmode=require"
```

### AWS Aurora PostgreSQL

Use the Aurora cluster endpoint as the host. Aurora enforces SSL by default, so append `?sslmode=require`:

```shell
export DSN="postgresql://migration_user:password@my-cluster.cluster-abc123.us-east-1.rds.amazonaws.com:5432/mydb?sslmode=require"
```

> **Note: Special characters**
>
> If your password contains special characters (for example, `@`, `#`, `!`), URL-encode them. For example, `pa$$word` becomes `pa%24%24word`:
>
> ```shell
> DSN="postgresql://migration_user:pa%24%24word@postgres-host:5432/mydb"
> ```

If you plan to connect to more than one database with the EDB Postgres AI agent, you can specify multiple connection strings — for example, `$DSN1`, `$DSN2`. You can use any name you want for these variables, because they'll be referenced by name in the configuration file.

> **Tip: Enrolling many databases at once**
>
> If you have a large number of databases to register, you don't need to construct each DSN manually. The `configure-onprem-dbs` command can populate the `beacon_agent.yaml` databases section automatically from a CSV file or by discovering AWS RDS instances directly. See [Assessing multiple databases at once](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrations/assessing_multiple_databases/).

## Preparing a configuration file

1. Create an EDB Postgres AI agent configuration directory in your home directory:

   ```shell
   mkdir ${HOME}/.beacon
   ```

   > **Note**
   >
   > The agent searches for `beacon_agent.yaml` in `/etc/beacon/` or `${HOME}/.beacon/`.
   > As a final fallback, it searches the directory from which it's executed.

2. Inside this directory, create a file `beacon_agent.yaml`:

   ```shell
   touch ${HOME}/.beacon/beacon_agent.yaml
   ```

3. Copy and paste the following template into the new file.

   In this template, `$BEACON_AGENT_ACCESS_KEY` and `$DSN` are the environment variables you configured previously. Replace all `< >` placeholders in the template. See [Parameter reference](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/configure_agent/#parameter-reference) for details.

   ```yaml
   ---
   agent:
     access_key: $BEACON_AGENT_ACCESS_KEY
     beacon_server: <beacon_server_hostname>:9443
     project_id: <your_project_id>
     providers:
       - "onprem"
     # In most HM deployments, set `root_ca_path` to the path of the ca_public.crt
     # file obtained from your HM administrator (for example, /etc/beacon/ca_public.crt).
     # Leave empty only if HM's certificate is already trusted by the system's CA bundle.
     root_ca_path: ""
     schema_providers:
         # Include "onprem-schema" to enable schema ingestion and migration assessment.
         # Remove this section if you don't want schema information to be collected.
       - "onprem-schema"
   provider:
     onprem:
       databases:
           # `resource_id` controls how this database appears in HM Estate.
         - resource_id: "<database_resource_id>"
           dsn: $DSN
           # pg_bin_path: /usr/lib/postgresql/16/bin
           # Optional. Absolute path to the directory containing pg_dump and pg_dumpall.
           # Set when registering databases from different Postgres distributions/versions.
           schema:
             enabled: true
             poll_interval: 15s
   general:
     logging:
       # `info` is simplified, use 'debug' during initial setup or 
       # troubleshooting for more verbose output.
       level: info
   ```

4. Save the file.

## Running the EDB Postgres AI agent

1. Before starting the agent, verify connectivity and configuration syntax:

   ```shell
   beacon-agent validate
   ```

2. Run the agent:

   ```shell
   beacon-agent
   ```

   > **Tip**
   >
   > See [Agent CLI](https://www.enterprisedb.com/docs/tools/agent/agent_ref/) for other agent modes and options.

3. Monitor the ingestion process as the agent starts sending data to HM. After a few minutes, your Postgres database appears in the HM console under **Estate > Migrations**.

> **Important**
>
> The agent dynamically detects changes to tables and columns. However, changes to views, procedures, or functions require an agent restart to re-ingest metadata.

For production use, see [Running the agent as a service](#running-the-agent-as-a-service).

## Verifying the migration assessment

To confirm your Postgres database was recognized by the agent and is ready for migration, go to **Estate > Migrations** in the HM console.

If the database appears in the table, you have access to the following resources:

- A **migration assessment** on the [Migrations tab](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/migrations/) of the **Estate** page, providing a summarized view of database schema count, core count, migration complexity, and level of effort.

- A [migration database detailed view](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrations/migration_database_details_view/) accessible by selecting a specific database from the **Migrations** tab. This tab provides an expanded analysis of **Schemas**, a global **Assessment**, and a **Migration** hub with direct connections to other HM tools for performing migrations.

- **Automatic schema DDL extraction** that you can use for schema migrations with the built-in Migration Portal. Once ingestion is complete, the Migration Portal automatically creates a project per database, which you can use to prepare and migrate schemas to the destination database. You can also create or delete a project manually — for example, if automatic creation didn't trigger — from the database's **Schemas** tab.

> **Important: Required for the schema and data migration scope**
>
> If you plan to use the **Schema and data** or **Schema only** migration scope, the agent must finish ingesting your source schema before a Migration Portal project is created for the database. To confirm the project exists, go to **Estate > Migrations** in the HM console, select the database in the **Database Name** column, and check that a project appears in the **MP Project** column. If no project appears, see [Migrating Postgres schemas](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/migrating_schema/) for how to create one manually. Do this before [creating the migration](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/migrating_data/). The **Schema and data** and **Schema only** scopes will fail without it.

## Troubleshooting

There are several reasons why the agent might fail to connect to HM or your Postgres database. Here are some tools you can use for troubleshooting.

### `beacon-agent validate` command

The `beacon-agent validate` command is a helpful step to identify common connectivity and configuration issues.

```shell
beacon-agent validate
```

The validate command checks for the following:

- **Server connectivity**: Verifies the agent can connect and authenticate to the configured `beacon_server` (usually on port `9443`).

- **Database connectivity**: Attempts to connect to each configured database DSN. This is a full connection test, not just a syntax or URL-encoding check.

- **Configuration display**: Shows TLS settings, project ID, providers, and per-database settings to help identify misconfiguration.

### `beacon-agent` logs

If the agent reports errors during ingestion, you can check the logs for more details. If you're running the agent in the foreground, logs print to the terminal. If you set up the agent as a systemd service, use `journalctl` to view logs.

Here are some common error messages you might encounter in the logs:

| Error                                                                              | Cause                                                                                   | Fix                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tls: failed to verify certificate: x509: certificate signed by unknown authority` | The agent can't verify HM's TLS certificate because the CA isn't trusted by the system. | Set `root_ca_path` in `beacon_agent.yaml` to the path of the `ca_public.crt` file obtained from your HM administrator. If you can't obtain the certificate, you can set `plaintext: true` in the agent config as a temporary workaround (not recommended for production). |
| `rpc error: code = Unknown desc = no rows in result set`                           | The beacon-agent version is incompatible with the server.                               | Upgrade to beacon-agent v1.384.0 or later.                                                                                                                                                                                                                                |

## Running the agent as a service

For continuous metric streaming and to ensure your Postgres database remains visible in **HM console > Estate**, configure the agent to run as a systemd service. Running as a service ensures it starts automatically on system boot and restarts after any errors.

Without a service, the agent streams metrics only while you run it manually. Your database will disappear from the HM estate 72 hours after the agent stops streaming.

> **Note**
>
> Ensure that any environment variables referenced in `beacon_agent.yaml` (for example, `$BEACON_AGENT_ACCESS_KEY` and `$DSN`) are accessible to the service at runtime. If you configured a `.pgpass` file for schema extraction credentials (as described in [Configuring your auxiliary machine](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/auxiliary_machine/#configuring-the-environment)), ensure that file is present in the home directory of the user specified in `User=`.

1. Create the service file. This example uses `vi`, but you can use any text editor:

   ```shell
   sudo vi /usr/lib/systemd/system/beacon-agent.service
   ```

   Default service file paths by operating system:

   | Operating system | Default path                                   |
   | ---------------- | ---------------------------------------------- |
   | RHEL             | `/usr/lib/systemd/system/beacon-agent.service` |
   | Rocky Linux      | `/usr/lib/systemd/system/beacon-agent.service` |
   | AlmaLinux        | `/usr/lib/systemd/system/beacon-agent.service` |
   | Ubuntu           | `/etc/systemd/system/beacon-agent.service`     |
   | Debian           | `/lib/systemd/system/beacon-agent.service`     |

2. Paste the following template into the file and replace all `< >` placeholders:

   ```ini
   [Unit]
   Description=EDB Postgres AI Agent
   After=network.target

   [Service]
   Type=simple
   User=<agent_os_user>
   WorkingDirectory=</home/agent_os_user/>
   ExecStart=</usr/local/bin/beacon-agent>
   Restart=on-failure
   RestartSec=60

   [Install]
   WantedBy=multi-user.target
   ```

   | Setting             | Placeholder                     | Description                                                                                                |
   | ------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
   | `User=`             | `<agent_os_user>`               | OS user that runs the agent. Use the dedicated OS user you created when preparing the source database.     |
   | `WorkingDirectory=` | `</home/agent_os_user/>`        | Directory where the `.beacon` folder is stored. This is typically the home directory of `<agent_os_user>`. |
   | `ExecStart=`        | `</usr/local/bin/beacon-agent>` | Full path to the `beacon-agent` binary. The path depends on how and where the agent was installed.         |

3. Reload systemd, then enable and start the service:

   ```shell
   sudo systemctl daemon-reload
   sudo systemctl enable beacon-agent.service
   sudo systemctl start beacon-agent.service
   ```

4. Confirm the service started successfully by checking the logs:

   ```shell
   journalctl -u beacon-agent.service
   ```

## Related topics

- For more granular control of schema ingestion (for example, to exclude or include schemas), see [Controlling schema ingestion](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/configure_agent/schema_ingestion/).

- For the full set of configuration parameters, see [Parameter reference](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/configure_agent/#parameter-reference).

- If your administrator needs guidance on obtaining the root certificate or `beacon_server` value, see [Administrative tasks](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/admin_tasks/).

## Next step

[Create a destination database in HM](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/creating_destination_db/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
