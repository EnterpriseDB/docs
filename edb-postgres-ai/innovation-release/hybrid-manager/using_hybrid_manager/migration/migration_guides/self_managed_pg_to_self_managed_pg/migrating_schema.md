---
title: Migrating Postgres schemas
description: Choose between Simplified (HM-managed) or Manual schema migration, handle constraints, and prepare your schema before data migration begins.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_self_managed_pg/migrating_schema/
lastModified: 2026-12-18T15:37:45-05:00
---

# Migrating Postgres schemas

Before starting a data migration, choose how to handle schema migration. Hybrid Manager (HM) supports two approaches:

- **Simplified (recommended)**: HM manages schema migration and constraint handling automatically as part of the data migration setup.
- **Manual**: Export and import the schema yourself using Migration Toolkit or `pg_dump`, and handle constraints based on the key structure of each source table.

## Simplified (recommended)

No manual schema preparation is required. HM handles schema migration and constraint ordering automatically when you select the **Schema and data** scope later. Before proceeding, confirm:

- The EDB Postgres AI agent has ingested your source schema and a Migration Portal project exists for the database. To verify, go to **Estate > Migrations** in the HM console, select the database in the **Database Name** column, and confirm a project appears in the **MP Project** column.
- When you configure the Data Migration Service (DMS) reader agent in a later step, you'll set `DBCONFIG_DATABASES_<N>__RESOURCEID` to the same `resource_id` value as in `beacon_agent.yaml`. The **Schema and data** and **Schema only** scopes will fail without it.

If no project appears in the **MP Project** column, the project wasn't created automatically. Expand the section below to create one manually — you can also delete a project this same way, for example to recreate it after a schema change.

<details>
<summary><p>Creating a Migration Portal project manually</p></summary>

Automatic project creation won't trigger if:

- The ingested DDL exceeds the 300 MB default limit (or an administrator-configured [customized limit](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/controlling_project_creation/#customizing-the-maximum-size-of-migration-portal-projects)).
- Your Hybrid Manager administrators [disabled automatic project creation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/controlling_project_creation/#disabling-the-automatic-creation-of-migration-portal-projects).

See [Managing Migration Portal projects](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/hm_schema_migration/) for the steps to create — or delete — a project.

</details>

Continue to the next step.

## Manual

Before you use EDB DMS for data migration, export and import your schema to the destination database. DMS migrates data only — the destination database must have schemas in place before migration begins.

### Handling constraints

How to handle constraints depends on the constraint type and the key structure of each source table.

| Constraint type                              | Action                                               | Notes                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Primary key                                  | Exclude now — DMS applies automatically              | The DMS writer applies the primary key when the migration enters the streaming phase, using it to deduplicate snapshot data.                                                                                                                                                                           |
| Unique key (source table has a primary key)  | Exclude now, apply after streaming starts            | Primary key-based deduplication ensures no duplicate rows remain when you apply unique constraints after streaming starts.                                                                                                                                                                             |
| Unique key (source table has no primary key) | Exclude now — apply post-snapshot with deduplication | Don't create the unique key (UK) on the destination before the snapshot completes — doing so causes an infinite retry loop. Requires replica identity setup on the source before migration starts. See [UK-identity tables](#uk-identity-tables-replica-identity-and-post-snapshot-constraints) below. |
| `NOT NULL`                                   | Include now                                          | `NOT NULL` validation adds no meaningful overhead to the data load, unlike foreign key and check constraint validation.                                                                                                                                                                                |
| Foreign key, check, and exclusion            | Exclude now, reapply after migration                 | These constraints cause unnecessary CPU and memory overhead while data is actively being migrated.                                                                                                                                                                                                     |

> **Note**
>
> For tables with no primary key or unique key, no key constraints are needed before or after migration. DMS treats these tables as keyless and provides at-least-once delivery. Deduplicate rows as part of your post-migration verification.

#### UK-identity tables: replica identity and post-snapshot constraints

A UK-identity table is a source table that has no primary key and uses a unique key as its only row identifier.

Before starting the migration, set replica identity on each UK-identity table on the **source** database. DMS needs this to emit change events keyed by the UK columns so streaming works correctly after you add the constraint on the destination.

```sql
-- Run on the source database for each UK-identity table.
ALTER TABLE <schema_name>.<table_name>
  REPLICA IDENTITY USING INDEX <index_name>;
```

Don't create the unique constraint on the destination before the snapshot completes. With delayed primary key (PK) behavior enabled, the DMS writer treats tables as keyless if they have no PK on the destination — even if a UK exists. This means snapshot writes use plain `INSERT` operations with no conflict handling. If a retry occurs before the snapshot finishes, those rows hit the UK constraint and the migration enters an infinite retry loop.

After the snapshot for a UK-identity table completes, follow the deduplication and constraint procedure in [Applying unique constraints on UK-identity tables](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/migrating_data/#applying-unique-constraints-on-uk-identity-tables).

### Exporting your schema

We recommend using [EDB Migration Toolkit](https://www.enterprisedb.com/docs/migration_toolkit/latest/) (MTK) to export your schema. MTK's [offline migration](https://www.enterprisedb.com/docs/migration_toolkit/latest/07_invoking_mtk/08_mtk_command_options/#offline-migration-options) capability generates SQL scripts you can apply on the destination without direct connectivity. Other valid export methods include `pg_dump`/`pg_restore`, pgAdmin, or `psql`.

When using Migration Toolkit:

- Use the `-offlineMigration` option to generate SQL scripts.
- Use the `-schemaOnly <schema_scope>` option to export schema only.
- Exclude (comment out) primary key, unique, foreign key, check, and exclusion constraints from the generated script before importing.
- If you plan to map objects to different names in the destination, edit them directly in the DDL script before importing. Update all dependent objects — views, constraints, and other references — that reference renamed objects. See [Mapping schema, tables, and columns](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/migrations/#mapping-schema-tables-and-columns-during-a-migration) for details.

### Importing your schema

After preparing the DDL and excluding the deferred constraints, connect to the destination database and apply the SQL file by executing the generated [offline migration script](https://www.enterprisedb.com/docs/migration_toolkit/latest/07_invoking_mtk/08_mtk_command_options/#offline-migration-options).

> **Note**
>
> Apply the excluded unique, foreign key, check, and exclusion constraints after migration completes. The DMS writer applies primary key constraints automatically — don't reapply them manually. Keep track of excluded constraints so you can reapply them when the time comes.

## Next step

[Configure the EDB DMS agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/configuring_dms_agent/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
