---
title: Migrating schema from Oracle to an HM-managed database
description: Resolve Oracle schema incompatibilities in Migration Portal, then choose how to import the schema to your destination database.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/migrating_schema/
lastModified: 2026-12-22T03:58:47Z
---

# Migrating schema from Oracle to an HM-managed database

Before migrating data, your schema must be present on the destination database. There are two ways to handle this, and both start with opening your Migration Portal project and resolving any compatibility issues:

- **Simplified (recommended)**: Use Migration Portal to resolve incompatibilities only, then let Hybrid Manager (HM) import the schema as part of the migration. HM manages constraint ordering automatically — no manual constraint handling required. Select **Schema and data** as the migration scope when creating the migration.

- **Manual**: Use Migration Portal to resolve incompatibilities and import the schema directly to the destination. You must manage constraint ordering yourself and reapply deferred constraints after data migration completes. Select **Data only** as the migration scope when creating the migration.

A third scope option, **Schema only**, is also available when creating a migration in HM. Use this if you want to migrate the database structure without migrating any table data — for example, to validate the schema on the destination before committing to a full migration.

## Opening your Migration Portal project

The EDB Postgres AI agent automatically extracts the DDL from your Oracle source and makes it available in Migration Portal. Use Migration Portal to convert and migrate your Oracle schemas.

### Prerequisites

- You [registered your Oracle database with HM](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/configuring_beacon_agent/) via the EDB Postgres AI agent.

- Optional: Your HM administrator [enabled and configured the AI Copilot](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/enabling_migration_copilot/) to help resolve schema incompatibilities in Migration Portal.

### Accessing your project

After registering your Oracle database with the EDB Postgres AI agent, a Migration Portal project is **created automatically** — one per registered database, based on the `resource_id` in your `beacon_agent.yaml`.

> **Warning**
>
> Any DDL changes made after the Migration Portal project was created — including new schemas, new tables, updated tables, or deleted tables — are not reflected in the auto-created project.

To find your project:

1. Navigate to your Oracle database's detailed view. You can get there from either of these paths:

   a. **Estate > Migrations > \[your database]**.

   b. **\[your project] > Migrate > Databases > \[your database]**.

2. Select the **Schemas** tab.

3. Select the project link in the **MP Project** column to open the Migration Portal's project-scoped workspace for this database.

If no project link appears in the **MP Project** column, the project wasn't created automatically. Expand the section below to create one manually.

<details>
<summary><p>Creating a Migration Portal project manually</p></summary>

Automatic project creation won't trigger if:

- The ingested DDL exceeds the 300 MB default limit (or an administrator-configured [customized limit](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/controlling_project_creation/#customizing-the-maximum-size-of-migration-portal-projects)).

- Your Hybrid Manager administrators [disabled automatic project creation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/controlling_project_creation/#disabling-the-automatic-creation-of-migration-portal-projects).

See [Managing Migration Portal projects](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/hm_schema_migration/) for the steps to create — or delete — a project. Once the project is ready, a project link appears — select it to open Migration Portal and begin resolving incompatibilities using the AI Copilot or QuickHelp.

</details>

<br>

## Converting schema and resolving compatibility issues

Use Migration Portal to convert your Oracle DDL to be compatible with EDB Postgres Advanced Server. Use the AI Copilot and QuickHelp to resolve any compatibility issues that arise during conversion. Additional resources:

- [Migration Portal in HM](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/) (general Migration Portal flow in HM)
- [Using Migration Portal](https://www.enterprisedb.com/docs/migration_portal/latest/03_mp_using_portal/)
- [Enabling and configuring the AI Copilot in HM](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/enabling_migration_copilot/) (administrator task)
- [Migration Portal's AI Copilot](https://www.enterprisedb.com/docs/migration_portal/latest/03_mp_using_portal/mp_ai_copilot/)
- [Performing a schema assessment](https://www.enterprisedb.com/docs/migration_portal/latest/04_mp_migrating_database/mp_schema_assessment/)
- [Using Migration Portal in HM](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/) — features unique to Migration Portal in HM, including [AI DDL repair](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/#ai-ddl-repair) for automatically fixing failed objects, project collaboration, and role-based access.

> **Note**
>
> Migrated PL/SQL bodies (triggers, procedures, functions, and packages) retain unqualified object references from the Oracle source. Review these references in your converted DDL before importing to avoid runtime failures on the destination. See [Unqualified object references in migrated PL/SQL bodies](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/limitations/#unqualified-object-references-in-migrated-plsql-bodies) for details and workarounds.

## Importing schema

### Simplified (recommended)

After resolving all incompatibilities in Migration Portal, proceed to [Configure the EDB Data Migration Service (DMS) agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/configuring_dms_agent/). When you create the migration, select **Schema and data** as the scope — HM imports the converted schema with constraints applied in the correct order, and automatically reapplies deferred constraints after data migration completes.

### Manual

After resolving all compatibility issues in Migration Portal, import the schema into the destination database.

### Handling constraints

Import constraints in stages to avoid performance degradation during migration:

- **Include now** (before data migration): `NOT NULL` constraints. These constraints have negligible performance impact and no conflict risk during the snapshot phase.

- **Exclude now — DMS applies automatically**: primary key (PK) constraints. The DMS writer applies the primary key after each table's snapshot completes (delayed-PK behavior), using it to deduplicate snapshot data. Don't import PKs manually.

- **Exclude now, apply after streaming starts**: unique key (UK) constraints on tables that have a primary key. PK-based deduplication during the snapshot ensures no duplicate rows exist when you apply these constraints.

- **Exclude now — apply post-snapshot with deduplication**: unique key (UK) constraints on tables that have no primary key. See [UK-identity tables](#uk-identity-tables-supplemental-logging-and-post-snapshot-constraints) below for source preparation and the post-snapshot procedure. Don't create these constraints on the destination before the snapshot completes.

- **Exclude now, reapply after migration**: foreign key, check, and exclusion constraints. These constraints cause unnecessary CPU and memory overhead while data is actively being migrated.

When following the steps below, disable **Constraints** in Migration Portal to disable foreign key, check, and exclusion constraints. Primary key and unique constraints must also be excluded — confirm these constraints aren't applied during the import.

> **Note**
>
> PK and UK presence on the destination affects delivery semantics — without them, DMS falls back to at-least-once delivery. `NOT NULL` has no effect on delivery semantics.

> **Note**
>
> For tables without any key constraints, DMS provides at-least-once delivery. Deduplicate rows as part of your post-migration verification.

#### UK-identity tables: supplemental logging and post-snapshot constraints

A UK-identity table is a source table that has no primary key and uses a unique key as its only row identifier.

Before starting the migration, enable supplemental logging on the UK columns on the source Oracle database for each UK-identity table. DMS needs this logging to emit change events keyed by those columns so streaming works correctly after you add the constraint on the destination.

```sql
-- Run on the source Oracle database for each UK-identity table.
ALTER TABLE <schema_name>.<table_name>
  ADD SUPPLEMENTAL LOG GROUP <log_group_name> (<col_1>, <col_2>) ALWAYS;
```

Don't create the unique constraint on the destination before the snapshot completes. With delayed-PK enabled, the DMS writer treats tables as keyless if they have no PK on the destination — even if a UK exists. Snapshot writes use plain `INSERT` operations with no conflict handling, and any retry before snapshot finishes will hit the UK constraint and cause an infinite retry loop.

After the snapshot for a UK-identity table completes, follow the deduplication and constraint procedure in [Applying unique constraints on UK-identity tables](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/migrating_data/#applying-unique-constraints-on-uk-identity-tables).

##### Online migration (recommended)

Use this option when you don't need to rename any schemas, tables, or columns.

1. Select **Migrate to** > **Online migration**.

2. Select your schemas. In the object list beneath the database, disable **Constraints**. Select **Next**.

3. Enter the details of your destination cluster.

   Find your cluster's information under **Clusters > Postgres Clusters > \[cluster name] > Connect**.

   > **Note: Distributed high-availability destinations**
   >
   > If the destination is a distributed high-availability cluster running EDB Postgres Advanced Server, set both the **Target Database** and **Maintenance Database** fields to the default `bdrdb` database.

4. Select **Test connection** to verify connectivity to the destination, then select **Save and continue**.

5. Select **Next** and wait for the import to complete.

6. Connect to the destination database and confirm the schemas are present.

##### Offline migration (with object renaming)

Use this option when you need to map schemas, tables, or columns to different names in the destination.

1. Select **Migrate to** > **Offline migration**.

2. Select your schemas. In the object list beneath the database, disable **Constraints**. Select **Next**.

3. Select **Download SQL file**.

4. Edit the object names directly in the downloaded DDL. Ensure that renamed objects are also updated in any dependent views, constraints, or other references. See [Mapping schemas, tables, and columns](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/migrations/#mapping-schema-tables-and-columns-during-a-migration) for details.

5. Connect to the destination database and apply the modified DDL file.

## Related topics

- [Migration Portal's project-scoped workspace](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/access_mp/#project-scoped-workspace-vs-users-workspace)

## Next step

[Configure the EDB DMS agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/configuring_dms_agent/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
