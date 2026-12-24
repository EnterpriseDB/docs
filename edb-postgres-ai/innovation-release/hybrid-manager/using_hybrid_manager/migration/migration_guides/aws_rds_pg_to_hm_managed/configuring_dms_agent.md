---
title: Configuring and running the EDB DMS agent
description: Create migration credentials, configure the EDB DMS agent in reader mode for your AWS RDS or Aurora PostgreSQL source, and verify the source appears in HM.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/configuring_dms_agent/
lastModified: 2026-12-18T15:37:45-05:00
---

# Configuring and running the EDB DMS agent

The EDB DMS agent connects to your AWS RDS or Aurora PostgreSQL source and works with the Data Migration Service (DMS) to perform data migrations. Before running it, create migration credentials in HM and configure the agent with your source database details.

## Prerequisites

- Ensure the machine where you're running the DMS agent has Java/OpenJDK 17 or later installed.

- [Install the EDB DMS agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/installing_agent/).

## Creating migration credentials

Migration credentials authenticate the DMS agent to Hybrid Manager (HM). You need one set of credentials per HM project.

1. In the HM console, select the project you're using for your migration.

2. Select **Migrate > Credentials**.

3. Select **Create Migration Credential**, enter a name, and select **Create Migration Credential**. A `credentials.zip` file is downloaded to your machine.

   > **Note**
   >
   > Store the credentials safely. If you lose them, you'll need to revoke this set and create new ones.

4. Unzip the downloaded file and copy the credentials folder to the machine where you installed the DMS agent — for example, to `$HOME/credentials/`. If you use a different path, update `CREDENTIAL_DIRECTORY_PATH` in the script to match.

   The folder contains:

   - `int.crt`
   - `int.truststore.p12`
   - `client.keystore.p12`
   - `client-key.pem`
   - `client-cert.pem`

## Configuring the DMS agent

1. Open `/opt/cdcagent/run-cdcagent.sh` with write permissions.

2. Set the required variables. Optional parameters are commented out by default — uncomment and configure any that apply to your environment.

   See the [parameter reference](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/dms_agent_reference/) for details.

   > **Important: Required for the Schema and data and Schema only migration scopes**
   >
   > `DBCONFIG_DATABASES_<N>__RESOURCEID` is required if you plan to use the **Schema and data** or **Schema only** migration scope. The value must match the `resource_id` set for this database in the EDB Postgres AI agent's `beacon_agent.yaml`. Without it, HM can't resolve the Migration Portal project for the source database and the migration will fail.

   ```shell
   #!/bin/bash -e
   # run-cdcagent.sh
   #
   # This script provides a convenient place to specify
   # environment variables used to configure the
   # EDB Data Migration Service Agent.
   #

   ##########################################
   # DMS Agent General Configuration       #
   ##########################################

   # This ID is used to identify DMS Agent
   # and is specified by the user.
   export DBCONFIG_ID=<source_name_of_choice>

   # Determine the run mode of the DMS Agent
   # The run mode can be set to either 'reader' or 'writer'
   # 'reader' mode is used to read changes from a source database
   # 'writer' mode is used to write changes to a target database
   export RUN_MODE=reader

   # This is the DMS backend service used by the Agent
   # Obtain this value from the HM console Sources or Destinations migration pages
   export RW_SERVICE_HOST=<rw_service_host>

   ##########################################
   # DMS Agent TLS Configuration           #
   ##########################################

   # You need to create migration credentials in EDB Postgres AI platform
   # and set the path of the credentials directory
   export CREDENTIAL_DIRECTORY_PATH=$HOME/credentials

   ##########################################
   # DMS Agent Source DB Configuration     #
   ##########################################

   # A sample configuration to create a single Postgres database connection:
   export DBCONFIG_DATABASES_0__TYPE=POSTGRES
   export DBCONFIG_DATABASES_0__HOSTNAME=<RDS_endpoint>
   export DBCONFIG_DATABASES_0__PORT=<5432>
   # The CATALOG is the database name
   export DBCONFIG_DATABASES_0__CATALOG=<source>
   export DBCONFIG_DATABASES_0__USERNAME=<postgres>
   # The password env can be set without specifying it here
   # but the env structure looks like this
   export DBCONFIG_DATABASES_0__PASSWORD=<password>
   # Required for 'Schema and data' or 'Schema only' scope.
   # Must match resource_id in beacon_agent.yaml.
   #export DBCONFIG_DATABASES_0__RESOURCEID=<resource_id>

   # Table filters for databases, only tables passing the filter will be discovered and therefore can be chosen for migration:
   # - Format: a comma-separated list of tokens in the form `schema.table`
   # - Wildcard: use `*` for schema or table (for example: `public.*` or `*.mytable`)
   # - Semantics:
   #    * If `includeList` is absent/empty -> all tables are included
   #    * If `includeList` is present -> only tables matching at least one include pattern are considered
   #    * If `excludeList` is absent/empty -> no table is excluded
   #    * If `excludeList` is present -> only tables matching at least one exclude pattern are considered
   #    * `excludeList` has higher priority: a table matching any exclude pattern is always excluded
   # Examples:
   #export DBCONFIG_DATABASES_0__INCLUDELIST=public.*,public2.table1
   #export DBCONFIG_DATABASES_0__EXCLUDELIST=public.ignored_table,public2.ignored_table

   # SSL mode: STRICT (verify-full), DEFAULT (require), WEAK (prefer/allow plaintext)
   #export DBCONFIG_DATABASES_0__SSLMODE=DEFAULT

   # TCP connection settings (for dead connection detection)
   # Socket timeout in seconds (default: 600 for writer, 60 for reader)
   #export DBCONFIG_DATABASES_0__SOCKETTIMEOUT=600
   # Enable TCP keepalive probes (default: true)
   #export DBCONFIG_DATABASES_0__TCPKEEPALIVE=true
   # Writer-mode TCP keepalive timing for long-running operations
   # used during PK application and post-snapshot deduplication
   # Seconds before first keepalive probe (default: 60)
   #export DBCONFIG_DATABASES_0__TCPKEEPALIVESIDLE=60
   # Seconds between keepalive retries (default: 10)
   #export DBCONFIG_DATABASES_0__TCPKEEPALIVESINTERVAL=10
   # Max failed probes before connection is dead (default: 6)
   #export DBCONFIG_DATABASES_0__TCPKEEPALIVESCOUNT=6

   # Escape hatch for arbitrary JDBC driver properties (format: key=value;key=value)
   # These are applied after defaults but before explicit settings (SSLMODE, SOCKETTIMEOUT, etc.)
   # PostgreSQL examples: ApplicationName=DMSAgent;prepareThreshold=0
   #export DBCONFIG_DATABASES_0__JDBCOPTIONS=ApplicationName=DMSAgent

   # You can increase the index to configure more than
   # one database for the DMS Agent
   #export DBCONFIG_DATABASES_1__TYPE=POSTGRES
   #export DBCONFIG_DATABASES_1__HOSTNAME=<RDS_endpoint>
   #export DBCONFIG_DATABASES_1__PORT=<5432>
   #export DBCONFIG_DATABASES_1__CATALOG=<source>
   #export DBCONFIG_DATABASES_1__USERNAME=<postgres>
   #export DBCONFIG_DATABASES_1__PASSWORD=<password>
   #export DBCONFIG_DATABASES_1__RESOURCEID=<resource_id>

   ##########################################
   # Optional Parameters Below              #
   ##########################################

   # Enables performance metrics reporting to HM. Required for the
   # Migration details > Metrics tab to populate for this agent.
   # Recommended for all production migrations.
   #export METRICS_TASK_ENABLED=true

   # FIPS mode can be enabled by setting the FIPS_MODE env variable to true
   #export FIPS_MODE=true

   # Postgres sources only, for the Schema and data scope:
   # copies Postgres large object (pg_largeobject) content when the migration
   # completes. See the parameter reference for the related LO_SNAPSHOT_*
   # tuning parameters.
   #export LO_SNAPSHOT_ENABLED=true

   # Configure logging
   # Loglevel for the entire Quarkus application and underlying components
   # WARNING: Enabling this loglevel is extremely verbose
   #export QUARKUS_LOG_LEVEL=DEBUG
   # Loglevel for the EDB package
   # Preferred mode for debugging issues related to the logic of the agent
   #export QUARKUS_LOG_CATEGORY__COM_ENTERPRISEDB__LEVEL=DEBUG

   cd "$(dirname "$0")"

   echo "Starting in mode: $RUN_MODE"

   # JDK-8241239: disable JSSE's TLS 1.3 AES-GCM KeyUpdate (auto-fired ~137GB) that deadlocks a
   # blocking SSLSocket during a large snapshot read
   KEYLIMITS_PROPS="$(mktemp)"
   printf '%s\n' 'jdk.tls.keyLimits=AES/GCM/NoPadding KeyUpdate 2^60, ChaCha20-Poly1305 KeyUpdate 2^60' > "$KEYLIMITS_PROPS"

   case "$RUN_MODE" in
     reader|writer)
       # RUN_MODE env var auto-maps to the run.mode config property via MicroProfile
       # Config's standard env-var-to-property naming rule (RUN_MODE -> run.mode).
       exec java -Djava.security.properties="$KEYLIMITS_PROPS" -jar ./quarkus-run.jar
       ;;
     *)
       echo "Unknown RUN_MODE: $RUN_MODE (expected: reader|writer)"
       exit 1
       ;;
   esac
   ```

   > **Note**
   >
   > Set `DBCONFIG_DATABASES_0__HOSTNAME` to the RDS endpoint found under **Connectivity & security** in the AWS Console. A redacted example is `foo_database.cb7asw1xxxxx.eu-west-0.rds.amazonaws.com`.

## Running the DMS agent

Navigate to the DMS agent directory and run the configuration script:

```shell
cd /opt/cdcagent
./run-cdcagent.sh
```

The script exports all required environment variables and starts the agent process. Once running, the agent registers your AWS RDS or Aurora PostgreSQL database as a source in HM. Continue to the next section to verify it appears correctly.

## Verifying the source in HM

Once the agent is running, verify that your database appears as a source in HM:

1. In the HM console, select your project.

2. Select **Migrate > Sources**.

Your database is listed with its name, type, agent ID, and status. For a description of all fields on this page, see [Sources](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/sources/).

## Next step

[Migrate your data](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/migrating_data/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
