---
title: Preparing Postgres source databases
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/snippet_sources/1_preparing_source_dbs/preparing_postgres_source_databases/
lastModified: 2026-12-18T15:37:45-05:00
---

# Preparing Postgres source databases

<div id="preparing_postgres_sources" class="registered_link"></div>

## Connect to the source database

To prepare your Postgres source for the migration, you need administrative privileges. Create a change data capture (CDC) migration role with limited privileges for data migration.

Execute SQL statements with psql or a similar client.

To connect to the source database using `psql`:

```shell
psql -h <PG_HOST> -p <PG_PORT> -U <PG_USERNAME> -d <PG_DB_NAME>
```

Where:

- `<PG_DB_NAME>` is the name of the Postgres database source to connect to.
- `<PG_HOST>` is the Postgres database host.
- `<PG_PORT>` is the Postgres database port.
- `<PG_USERNAME>` is an administrative user who can create and grant roles, alter ownership of tables to migrate, and create a replication slot.

This command prompts you for the password associated with `<PG_USERNAME>`.

## Set the Postgres configuration

Ensure the following configuration entries for Postgres are set in the `postgresql.conf` file as follows:

1. Configure `wal_level` as `logical`.

   The CDC migration process leverages Postgres logical decoding. Setting `wal_level` to `logical` enables logical decoding of the Postgres write-ahead log (WAL).

2. Configure `max_wal_senders` appropriately.

   If EDB Data Migration Service migration is the first streaming client for your database, set `max_wal_senders` to at least `1`. Other streaming clients might be present. Consult your DBA for the appropriate value for streaming client connectivity.

3. Configure `max_replication_slots` appropriately.

   `max_replication_slots` must be at least `1` for the CDC migration process. This value can be higher if your organization uses Postgres replication.

4. Configure `max_wal_size` for adequate WAL LSN lifetime.

   Set the `max_wal_size` value large enough that production traffic is generating mostly timed checkpoints and not requested checkpoints based on WAL size.

   The streaming migration process also requires changes to be available in the WAL until they can be streamed to durable message storage in the cloud infrastructure of EDB DMS. Setting `max_wal_size` too small can affect performance. It can also interfere with the migration process by allowing Postgres LSNs to be dropped from the WAL before they can be streamed. We recommend setting `max_wal_size` to at least 8 GB for [improved migration performance](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/specs/#wal-configuration). Consult your DBA to determine the appropriate size.

5. Restart the database server to apply these changes.

### Create new roles and grant access for CDC migration

Create a new role for CDC migration with `LOGIN` and `REPLICATION` abilities granted:

```sql
CREATE ROLE <MIGRATION_ROLE> WITH REPLICATION LOGIN PASSWORD '<MIGRATION_ROLE_PASSWORD>';
```

`<MIGRATION_ROLE>` needs to own the source tables to autocreate Postgres publications. Because the source tables are already owned by another role, you create a role/user that can act as the new owner and grant the specified replication group role to both the current table owner and to `<MIGRATION_ROLE>`:

```sql
CREATE ROLE <REPLICATION_GROUP>;
GRANT <REPLICATION_GROUP> TO <MIGRATION_ROLE>;
GRANT <REPLICATION_GROUP> TO <ORIGINAL_OWNER>;
ALTER TABLE <TABLE_NAME> OWNER TO <REPLICATION_GROUP>
```

Where:

- `<MIGRATION_ROLE>` is the name of the Postgres role or user to use for CDC migration database access.

- `<ORIGINAL_OWNER>` is the original production owner of the table.

- `<REPLICATION_GROUP>` is the name of a role used to own the source tables to migrate for publication autocreation.

- `<TABLE_NAME>` is the name of a table to migrate and is case sensitive.

### Grant usage of the source schemas to the CDC migration role

To select tables in a schema, you must grant usage on the schema in addition to granting `SELECT` on the tables of the schema. This usage is necessary for all source schemas containing tables to be migrated.

You can grant usage on a schema using the following command:

```sql
GRANT USAGE ON SCHEMA <DB_SCHEMA> TO <MIGRATION_ROLE>;
```

### Grant `SELECT` on source tables to the CDC migration role

The new `<MIGRATION_ROLE>` now has schema access but still needs `SELECT` access to the source tables of those schemas. You can grant access across a schema
or for each table.

For an entire schema's tables, use:

```sql
GRANT SELECT ON ALL TABLES IN SCHEMA <DB_SCHEMA> TO <MIGRATION_ROLE>;
```

For each table, use:

```sql
GRANT SELECT ON <TABLE_NAME> TO <MIGRATION_ROLE>
```

Where:

- `<DB_SCHEMA>` is the database schema name for the tables to migrate.

- `<MIGRATION_ROLE>` is the name of the Postgres role or user to use for CDC migration database access.

- `<TABLE_NAME>` is the name of a table to migrate and is case sensitive.

### Grant `CREATE` privileges on the source database to the CDC migration role

Since the pgoutput plugin is being used, the migration user needs to be granted `CREATE` privileges on the source database for Debezium to be able to create publications. To grant the `CREATE` privilege:

```sql
GRANT CREATE ON DATABASE <PG_DB_NAME> to <MIGRATION_ROLE>
```

## Agent user permissions for schema extraction

The EDB Postgres AI agent (`beacon-agent`) uses `pg_dump` to extract DDL from your source database. The database user you configure in `beacon-agent.yaml` requires specific roles for this extraction. The level of detail in the extracted schema depends on the permissions granted.

For Postgres 14 and later, grant the following roles for a complete schema extraction:

```sql
GRANT pg_read_all_data TO <agent_user>;
GRANT pg_read_all_settings TO <agent_user>;
GRANT pg_monitor TO <agent_user>;
```

Where `<agent_user>` is the database user you configure in `beacon-agent.yaml`.

> **Note**
>
> Together, `pg_monitor`, `pg_read_all_data`, and `pg_read_all_settings` enable a full schema extraction. With only `pg_read_all_data` granted, the agent performs a partial extraction limited to schema object definitions, without ownership and privilege information.

For Postgres 10 to 13, `pg_read_all_data` isn't available. Grant these roles for a full extraction:

```sql
GRANT pg_read_all_settings TO <agent_user>;
GRANT pg_monitor TO <agent_user>;
```

## SSL configuration

Ensure you configure your source database server to [accept SSL connections](https://www.postgresql.org/docs/current/ssl-tcp.html) to allow the EDB DMS Agent in reader mode to connect to it. You must create a server certificate and a server private key to enable this configuration. You can create the private key with a tool like OpenSSL.

## Validate your configuration

After you configure the source database, validate your Postgres configuration. For this, you need the configuration validation script packaged with the DMS Agent.

### Prerequisites

1. Ensure the machine where you're running the DMS Agent has Java/OpenJDK 17 or later installed.

2. [Install the EDB DMS Agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/installing_agent/).

3. Navigate to the EDB DMS Agent folder in `/opt/cdcagent/`.

### Run the config validation script

This example shows how to run the validation script:

1. Create an array that contains the name of all the tables that need to be migrated in \<schema\_name>.\<table\_name> format. For example:

   ```bash
   arr=(test1.table1 test1.table2 test1.table3 test1.table4)
   ```

2. Run the script with the necessary parameters. DBZ\_USER here refers to the user for cdc (the value of MIGRATION\_ROLE above); DBZ\_PASSWORD here refers to the password you set for the user of the cdc (the value of MIGRATION\_ROLE\_PASSWORD above) For example:

   ```bash
   PG_USERNAME=postgres PG_PASSWORD=password PG_HOST=localhost PG_PORT=5432 DB_NAME=postgres DBZ_USERNAME=debezium DBZ_PASSWORD=dbz ./postgresConfigValidation.sh "${arr[@]}"
   ```

   You get a response similar to the following:

   ```shell
    *** [Transporter] - Get PostgreSQL Major Version
   PostgreSQL major version: 16

    *** [Transporter] - Validate WAL Level
   wal_level:  logical
   [Pass] wal_level is 'logical'.

    *** [Transporter] - Validate max WAL senders
   max_wal_senders: 10
   [Pass] max_wal_senders is at least 1.

    *** [Transporter] - Validate max replication slots
   max_replication_slots: 10
   [Pass] max_replication_slots is at least 1.

    *** [Transporter] - Validate max WAL size
   max_wal_size: 1 GB
   [Pass] max_wal_size is at least 8 GB.

    *** [Transporter] - Validate checkpoints
   checkpoints_timed: 424
   checkpoints_req: 1
   [Pass] Timed checkpoints are more frequent than requested checkpoints.

    *** [Transporter] - Check debezium user role
   [Pass] User 'debezium' is present
   [Pass] User 'debezium' has replication permission

    *** [Transporter] - Check SELECT privilege on the tables to be migrated
   [Pass] User debezium has select privilege on all tables to be migrated.

    *** [Transporter] - Check CREATE privilege on database
   [Pass] Role 'debezium' has CREATE privilege on database 'postgres'.
   ```

   Your database is ready for CDC migration.

> **Note**
>
> Address any `[Failed]` or `[Suggestion]` statuses by modifying the source database settings as recommended here. `[Failed]` checks are blocking issues you must resolve before the DMS can execute the data migration. `[Suggestion]` checks allow migration but can negatively affect performance if left unaddressed.

## More information

- See [Debezium Postgres Connector](https://debezium.io/documentation/reference/stable/connectors/postgresql.html) for information on CDC configuration.

- See the [Postgres replication documentation](https://www.postgresql.org/docs/current/runtime-config-replication.html) for more information on `max_replication_slots` configuration.

- See the [EDB blog post on tuning `max_wal_size`](https://www.enterprisedb.com/blog/tuning-maxwalsize-postgresql) and [Postgres WAL documentation](https://www.postgresql.org/docs/current/wal-configuration.html).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
