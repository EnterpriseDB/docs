---
title: Enrolling multiple databases for assessment
description: Step-by-step workflow for using configure-onprem-dbs to enroll an Oracle or Postgres database estate for migration assessment in HM.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrations/assessing_multiple_databases/enrolling_databases/
lastModified: 2026-12-18T15:37:45-05:00
---

# Enrolling multiple databases for assessment

Set up and run the EDB Postgres AI agent to enroll multiple databases for migration assessment in a single workflow.

## Prerequisites

These prerequisites apply regardless of your source database type:

- **EDB Postgres AI agent installed** on an auxiliary machine or bastion host. How you configure your auxiliary machine depends on your source database type — see [Oracle](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/auxiliary_machine/), [self-managed Postgres](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/auxiliary_machine/), and [AWS RDS/Aurora](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/auxiliary_machine/).

- **Machine user with access key**. You need an HM machine user with the `estate ingester` role and a valid access key. See [Creating a machine user in Hybrid Manager](https://www.enterprisedb.com/docs/tools/agent/create_machine_user/).

The following requirements must be completed **for each database individually** before it can be enrolled. The agent installation and machine user are set up once and reused across all databases.

- **Oracle sources** — Each source database requires a dedicated migration user with the appropriate read privileges. See [Preparing your Oracle source database](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/preparing_oracle_source/).

- **Postgres sources** — Each source database requires a user with sufficient read access. See [Configuring the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/agent_postgres/) (self-managed Postgres) or [Configuring the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/agent_postgres/) (AWS RDS/Aurora-managed PostgreSQL).

  > **Note**
  >
  > A database will appear in HM under **Estate > Migrations** as long as the agent can connect to it. Without the full privilege set, it will show no schema count, no complexity score, and no assessment data.

## Preparing `beacon_agent.yaml`

How you handle this step depends on whether you already have a configuration file:

**You already have a `beacon_agent.yaml`** — skip this step. In the next step, point `--output-yaml` at your existing file and `configure-onprem-dbs` will merge the new database entries into it, leaving all other settings untouched.

**You don't have a `beacon_agent.yaml` yet** — you have two options:

- Set up the full configuration file first (HM connection parameters, project ID, and so on), leaving the `provider.onprem.databases` section empty. Then use `configure-onprem-dbs` in the next step to populate it. Follow the configuration guide for your source database type to create the file:
  - **Oracle** — See [Configuring the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/configuring_beacon_agent/#preparing-a-configuration-file).
  - **Self-managed Postgres** — See [Configuring the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/agent_postgres/).
  - **AWS RDS / Aurora** — See [Configuring the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/agent_postgres/).

- Run `configure-onprem-dbs` first and add the agent configuration afterward. The command creates a minimal file containing only the `provider.onprem.databases` section with your DSN entries. You then need to add the HM connection parameters and other settings manually, following the same guides above.

## Populating DSN entries using `configure-onprem-dbs`

Run `configure-onprem-dbs` to read your database inventory and append the `provider.onprem.databases` entries to the configuration file you created. Choose the example that matches your input source.

> **Tip: Interactive credential entry**
>
> Add `--interactive` to any of the commands below so the terminal prompts you for a username and password for each database entry that doesn't already have credentials. This flag is useful when your input source (such as a `tnsnames.ora` file) doesn't contain credentials, or when you prefer not to store them in a CSV file.
>
> During the prompt, you can enter credentials for each database individually, skip an entry to leave placeholders, apply the same credentials to all remaining entries, or skip all remaining entries at once. Any entries still using placeholder credentials after the run are listed in a warning — replace them in the output file before starting the agent.

### From a CSV file

A CSV file lets you enroll databases from any source — exported from Oracle Enterprise Manager, another Configuration Management Database (CMDB) or asset management tool, or assembled manually. The file must follow a specific format. See [CSV file format](https://www.enterprisedb.com/docs/tools/agent/agent_ref/#csv-file-format) in the EDB Postgres AI agent CLI reference.

Prepare a CSV file with your database inventory. For example:

```csv
# Database inventory
resource_id,db_type,host,port,db_name,username,password,schema_enabled,poll_interval,tags
ORACLE_PROD_01,oracle,oracle-prod.example.com,1521,PRODPDB,<username>,<password>,true,30s,production|critical
ORACLE_STAGING_01,oracle,oracle-staging.example.com,1521,STAGEPDB,<username>,<password>,true,1m,staging
ORACLE_DEV_01,oracle,oracle-dev.example.com,1521,DEVPDB,<username>,<password>,false,5m,development
PG_PROD_01,postgresql,postgres-prod.example.com,5432,appdb,<username>,<password>,true,1m,production|postgres
```

Then run:

```shell
beacon-agent configure-onprem-dbs \
  --source-type csv \
  --input databases.csv \
  --output-yaml ${HOME}/.beacon/beacon_agent.yaml \
  --interactive
```

Use `--interactive` to be prompted for credentials for any entries that have placeholder values.

### From an Oracle `tnsnames.ora` file

If you use Oracle Net Services, you can pass a `tnsnames.ora` file directly. The command parses each entry and extracts the host, port, and service name or SID to construct the DSN. If your Oracle environment uses `tnsnames.ora`, pass it directly. Since `tnsnames.ora` doesn't include credentials, use `--interactive` to supply them during the run:

```shell
beacon-agent configure-onprem-dbs \
  --source-type tns \
  --input /etc/oracle/network/admin/tnsnames.ora \
  --output-yaml ${HOME}/.beacon/beacon_agent.yaml \
  --interactive
```

The command parses each entry and constructs the DSN from the host, port, and service name or SID. For example, given this entry:

```
PROD_DB =
  (DESCRIPTION =
    (ADDRESS = (PROTOCOL = TCP)(HOST = oracle-prod.example.com)(PORT = 1521))
    (CONNECT_DATA =
      (SERVICE_NAME = PRODPDB)
    )
  )
```

The agent generates: `oracle://username:password@oracle-prod.example.com:1521/PRODPDB`

### From AWS RDS discovery

If your databases run on AWS RDS or Aurora, the command can discover them automatically without a local file. It uses the standard AWS credential chain (environment variables, `~/.aws/credentials`, or an IAM role) and scans one or all regions. You can filter by engine type or by resource tags.

Supported AWS RDS engines: `postgres`, `aurora-postgresql`, `oracle-ee`, `oracle-ee-cdb`, `oracle-se2`, `oracle-se2-cdb`.

To discover all supported AWS RDS and Aurora instances in a specific region:

```shell
beacon-agent configure-onprem-dbs \
  --source-type rds \
  --region us-east-1 \
  --output-yaml ${HOME}/.beacon/beacon_agent.yaml \
  --interactive
```

To narrow discovery to specific engine types and filter by resource tags:

```shell
beacon-agent configure-onprem-dbs \
  --source-type rds \
  --region us-east-1 \
  --rds-engine oracle-ee \
  --rds-engine oracle-se2 \
  --tag-filter Environment=Production \
  --output-yaml ${HOME}/.beacon/beacon_agent.yaml \
  --interactive
```

## Reviewing and starting the agent

Before starting the agent, check the output file for any entries still using placeholder credentials:

```shell
grep -n "CHANGEME" ${HOME}/.beacon/beacon_agent.yaml
```

If placeholders remain, you have two options for replacing them:

- **All databases share the same credentials** — use a `sed` command to replace all placeholders in one step:

  ```shell
  sed -i "s/CHANGEME_USERNAME:CHANGEME_PASSWORD/<username>:<password>/g" ${HOME}/.beacon/beacon_agent.yaml
  ```

  If your password is stored in an environment variable, you can reference it directly:

  ```shell
  sed -i "s/CHANGEME_USERNAME:CHANGEME_PASSWORD/<username>:$MY_DB_PASSWORD/g" ${HOME}/.beacon/beacon_agent.yaml
  ```

- **Each database has different credentials** — edit the output file manually and replace each placeholder with the correct credentials, or re-run `configure-onprem-dbs` with `--interactive` to step through each database individually.

Replace any remaining placeholders with real credentials, then follow the guide for your source database type to validate your configuration and start the agent:

- **Oracle** — See [Running the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/configuring_beacon_agent/#running-the-edb-postgres-ai-agent).
- **Self-managed Postgres** — See [Running the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/agent_postgres/#running-the-edb-postgres-ai-agent).
- **AWS RDS / Aurora** — See [Running the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/agent_postgres/#running-the-edb-postgres-ai-agent).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
