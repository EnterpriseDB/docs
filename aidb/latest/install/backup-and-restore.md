---
title: Backing up and restoring AIDB
description: What pg_dump includes for an AIDB database, the privileges and roles a dump and restore need, and the commands to run.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/install/backup-and-restore/
lastModified: 2026-12-22T13:23:26+01:00
---

# Backing up and restoring AIDB

`pg_dump` includes the rows of AIDB's configuration and history tables. A database restored from the dump keeps its pipelines, knowledge bases, agents, MCP servers, semantic knowledge bases, and agent memory. Caches, metrics, and telemetry stay out of the dump.

## Understanding what a dump includes

A dump includes these AIDB tables and their ID sequences, grouped by feature:

| Feature                  | Tables                                                                                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pipelines                | `aidb.pipeline_registry`, `aidb.pipeline_step`, `aidb.pipeline_runtime_state`                                                                                                                                                              |
| Knowledge bases          | `aidb.knowledge_base_registry`, `aidb.knowledge_base_pipeline`                                                                                                                                                                             |
| Agents                   | `aidb.agents`, `aidb.agent_plugins_registry`, `aidb_internal.agent_task_queue` (which holds only finished tasks), `aidb_internal.action_log`                                                                                               |
| Tools and MCP servers    | `aidb.sql_tool_registry`, `aidb.mcp_registry`                                                                                                                                                                                              |
| Purposes                 | `aidb_internal.purpose_registry`                                                                                                                                                                                                           |
| External agents          | `aidb_endpoint.external_agents`, `aidb_endpoint.external_roles`. See [Restoring external agent registrations](#restoring-external-agent-registrations).                                                                                    |
| Semantic knowledge bases | `aidb_internal.semantic_knowledge_bases`, `aidb_internal.semantic_aliases`, `aidb_internal.semantic_alias_embeddings`, `aidb_internal.semantic_kb_state`, `aidb_internal.semantic_kb_history_imports`, `aidb_internal.semkb_audit_log`     |
| Agent memory             | `aidb_memory.namespaces`, `aidb_memory.bindings`, `aidb_memory.events`, `aidb_memory.messages`, `aidb_memory.sessions`, `aidb_memory.session_compactions`, `aidb_memory.delete_audit`, `aidb_memory.work_queue`, `aidb_memory.work_errors` |
| Leaked credential audit  | `aidb_internal.leaked_model_credentials`, which `aidb.audit_leaked_credentials()` reads                                                                                                                                                    |

The dump leaves out the built-in `pg_agents` memory namespace and its binding, because `CREATE EXTENSION aidb` creates them again during the restore.

## Prerequisites

Check these requirements before you dump or restore a database:

- **Dump privileges:** Use a superuser, or a role with both `pg_read_all_data` and `BYPASSRLS`, to run `pg_dump`. Run `pg_dumpall --globals-only` as a superuser, because only a superuser can read role passwords from `pg_authid`.

- **Roles first:** Restore the roles before the database. The dump stores the owners of pipelines and MCP servers as role names, and AIDB matches each name against the roles in the target cluster. If an MCP server's owner role doesn't exist there, no role can refresh or delete the server.

- **Restore as a superuser:** Connect to the target as a superuser. Superusers skip the owner role checks of `aidb.protect_owner_role()`, so a pipeline whose owner role doesn't exist still restores.

- **AIDB on the target:** [Install AIDB](https://www.enterprisedb.com/docs/aidb/latest/install/install/) on the target server. The restore runs the dump's `CREATE EXTENSION aidb`.

## Dumping and restoring a database

To move an AIDB database into a new one, dump the roles and the database from the source, restore the roles on the target, create the target database, and load the dump. The examples use a source database, `src`, and a new database, `dst`.

Dump the roles and the database:

```shell
pg_dumpall --globals-only > globals.sql
pg_dump -Fc -d src -f src.dump
```

Restore the roles, create the target database, and load the dump:

```shell
psql -d postgres -f globals.sql
createdb dst
pg_restore --single-transaction --exit-on-error -d dst src.dump
```

Use `--single-transaction` and `--exit-on-error` so `pg_restore` stops at the first error and loads nothing.

If the target cluster already has some of the roles, ignore the `role ... already exists` messages from `psql`. They don't stop the restore, and `globals.sql` sets the source's attributes and password on each existing role too. If the target has roles of its own, edit `globals.sql` first to remove them.

## Restoring what a dump leaves out

The dump leaves out these tables. The table shows what to expect after a restore and what to do about each one:

| Table                                 | Holds                                   | After the restore                                                                                                                                                                                                     |
| ------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb_internal.mcp_tool_cache`        | The tools each MCP server advertised    | `aidb.tools` lists no MCP tools. As the owner of each MCP server, run [`aidb.refresh_mcp_tools()`](https://www.enterprisedb.com/docs/aidb/latest/tools/mcp-tools/#keeping-the-tool-list-current) to fetch them again. |
| `aidb_internal.action_queue`          | Agent actions not finished at dump time | Not restored. Finished actions are in `aidb_internal.action_log`, which the dump includes.                                                                                                                            |
| `aidb.pipeline_metrics_collection`    | Materialized pipeline metrics           | The [metrics collector](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/observability/#enabling-the-collector) fills it again when it runs.                                                |
| Every table in the `aidb_otel` schema | Traces, logs, and metrics               | Not restored. To keep telemetry outside the database, set up the [OTel exporter](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#exporter-background-worker).                                        |

After the restore, complete these follow-up tasks.

AIDB restores schema changes still queued for a semantic knowledge base at dump time and processes them in the new database. A restore gives each schema a new OID, so a restored semantic knowledge base looks up its schemas again by name and keeps tracking their changes. WarehousePG doesn't do this lookup, so on WarehousePG, run `aidb.refresh_semantic_kb()` on each semantic knowledge base after the restore and before any DDL. Otherwise, AIDB doesn't track a schema rename.

A pipeline whose owner role doesn't exist restores but doesn't process. To restart, disable, or delete the pipeline, see [Recovering a pipeline with a renamed or dropped owner role](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/troubleshooting/#recovering-a-pipeline-with-a-renamed-or-dropped-owner-role) for the steps.

## Restoring external agent registrations

Confirm each external agent registration and each allowed purpose role after you restore a dump. A dump includes the tables that hold external agent registrations and the list of allowed purpose roles, `aidb_endpoint.external_agents` and `aidb_endpoint.external_roles`. A restore marks every row it inserts as unconfirmed, because AIDB can't tell whether a role in the target cluster is the one that was registered in the source. AIDB refuses a registered login's calls until you confirm its registration, and refuses calls under a purpose role until you confirm its entry. For each agent, run `aidb.update_external_agent` as a member of `aidb_governance`. For each purpose role, run `aidb_endpoint.allow_external_role` as a role administrator of that role:

```sql
SELECT aidb.update_external_agent('<agent_name>');
SELECT aidb_endpoint.allow_external_role('<purpose_role>');
```

If you restore with `pg_restore --disable-triggers`, the rows keep the `confirmed` value from the dump, so AIDB doesn't mark them unconfirmed. Run these statements as a superuser right after the restore, and then confirm each row that you want to keep as above:

```sql
UPDATE aidb_endpoint.external_agents SET confirmed = false;
UPDATE aidb_endpoint.external_roles SET confirmed = false;
```

When you restore a dump made with `pg_dump --create` or `pg_dumpall`, or restore with `pg_restore --create`, the database keeps its value of [`aidb.mcp_allow_unregistered_agents`](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#aidbmcp_allow_unregistered_agents).

See [External agents reference](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/#understanding-registration-states).

## Handling the agent memory warning when updating the extension

`ALTER EXTENSION aidb UPDATE` checks for agent memory that a later restore can't load. If the built-in `pg_agents` memory namespace has an ID other than 1, the update prints this warning and then finishes:

```sql
ALTER EXTENSION aidb UPDATE;
```

```output title="Output"
WARNING:  pg_restore of a pg_dump of this database will fail to load Agent Memory
DETAIL:  The pg_agents memory namespace has an id other than 1, and a fresh install recreates it as id 1 on restore.
HINT:  Dump with --exclude-table-data='aidb_memory.*' so the rest restores, and contact support to carry Agent Memory over.
```

If you see this warning, dump the database without its agent memory rows so the rest restores, and contact [EDB Support](https://support.enterprisedb.com) to move agent memory to the new database:

```shell
pg_dump -Fc --exclude-table-data='aidb_memory.*' -d src -f src.dump
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
