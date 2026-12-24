---
title: Viewing migration assessment details
description: Use the detailed view to assist in database migrations with Hybrid Manager.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrations/migration_database_details_view/
lastModified: 2026-12-18T15:37:45-05:00
---

# Viewing migration assessment details

When you select a database from the **Migrations** tab of the **Estate** page in Hybrid Manager (HM) — or from the project-scoped [**Databases**](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/databases/) page under **Migrate** — a detailed view opens. Use this view to plan and execute migrations from external databases. The **Schemas** and **Assessment** tabs display different information depending on whether your source database is Postgres or Oracle.

## Status

At the top of the database details page, a status selector appears next to the database name. Use it to update the current state of a database migration and track your migration workflow, providing clarity for you and your team members.

You can select from the following statuses:

- Assessing (default)
- Planning
- Decided Not To Migrate
- In Progress
- Done

## Schemas

The **Schemas** tab offers an overview of the schemas found in your connected database. It displays summary metrics for the database, along with a list of discovered schemas. System schemas are excluded.

This information can help you scope your migration effort and effectively plan the migration of your schemas.

> **Important**
>
> The EDB Postgres AI agent detects schema changes to tables and columns while running. However, changes to views or procedures aren't detected until you restart the EDB Postgres AI agent.

### Postgres

### Summary cards

- Total schemas for the selected database.
- Total tables for the selected database.
- Total objects for the selected database.

### Schema table

- **Name:** Name of the schema.
- **# of Tables:** Number of tables in the schema.
- **# of Objects:** Number of objects in the schema.
- **MP Project:** Link to the Migration Portal project associated with this schema. Migration Portal projects for Postgres databases are created automatically by the EDB Postgres AI agent. To create a project manually — for example, after deleting one or if automatic creation failed — select **+ New MP Project** above the table and provide the required details. HM creates the project in the background using the Migration Portal [project-scoped workspace](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/access_mp/#project-scoped-workspace-vs-users-workspace).

Selecting a row expands it to show the following:

**Schema Compatibility Summary:** Shows the status of schema objects as processed by the Migration Portal. This summary is only available after a Migration Portal project has been created for the schema. For Postgres sources, compatibility assessment is skipped — schemas are passed through as-is, so failed, system-repaired, and user-repaired counts are always 0.

**Migration Portal project table:** Lists the Migration Portal project associated with the schema, including the project name, target database version, creation date, and available actions. You can delete a project from the **Actions** column.

### Schemas tab vs. Migration Portal object counts

The **Total objects** summary card and the **# of Objects** column count objects reported by the EDB Postgres AI agent from the source database's system catalog: tables, indexes, sequences, views, materialized views, foreign tables, partitioned tables and indexes, composite types, functions, and procedures. They don't count constraints, comments, triggers, custom types or domains, policies, publications and subscriptions, event triggers, or schema-level grants.

Once a Migration Portal project exists for a schema, the **Schema Compatibility Summary** shows a total object count from Migration Portal. That number is usually higher, because Migration Portal counts each parsed DDL statement (one for every `CREATE`, `ALTER TABLE ... ADD CONSTRAINT`, `COMMENT ON`, and similar statement) rather than each catalog entry, so constraints and comments are counted as separate objects. See [Evaluate an assessment report](https://www.enterprisedb.com/docs/migration_portal/latest/04_mp_migrating_database/mp_schema_assessment/#evaluate-an-assessment-report) for how Migration Portal defines an object.

### Oracle

### Summary cards

- Total schemas for the selected database.
- Total tables for the selected database.
- Total objects for the selected database.
- Complexity overview for all schemas, color-coded by complexity (Very Easy, Easy, Medium, Hard, Very Hard).
- Migration level of effort, color-coded by day ranges (0–5, 6–15, 16–25, 26–40, 40+ days), defined by 8-hour working days.

### Schema table

- **Name:** Name of the schema.
- **Latest Assessment:** Status of the latest assessment. Possible values are Not Started, In Progress, Complete, and Error.
- **Last Assessed:** Timestamp of the last assessment. The assessment is regenerated or updated if the EDB Postgres AI agent discovers a new schema or an update to an existing one.
- **# of Tables:** Number of tables in the schema.
- **# of Objects:** Number of assessed PL/SQL objects. In other words, packages, procedures, functions, and triggers that contain references to Oracle built-in packages or subprograms.
- **Complexity:** Indicates how challenging it will be to convert the schema to EDB Postgres Advanced Server, based on a detailed, object-level analysis. Possible values are Very Easy, Easy, Medium, Hard, and Very Hard. A single schema's complexity may be higher than the overall database complexity, as schema-level analysis is more granular.
- **Migration LoE:** Indicates how many days it will take to migrate the schema, in 8-hour working days, based on a detailed, object-level analysis.
- **Dependencies:** The names of any schemas the current schema depends on. Migrate schemas with their dependencies in the same batch (using the same Migration Portal project) to ensure that all referenced objects exist in the destination database.
- **MP Project:** Link to the Migration Portal project associated with this schema. To create a new project, select **+ New MP Project** above the table and provide the required details. HM creates the project in the background using the Migration Portal [project-scoped workspace](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/schema_migration/migration_portal/access_mp/#project-scoped-workspace-vs-users-workspace). You can access it later from the [**Migration**](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrations/migration_database_details_view/#migration) tab.

Selecting a row expands it to show the following:

**Schema Compatibility Summary:** Shows the compatibility status of schema objects as reported by the Migration Portal, including the count of failed, system-repaired, user-repaired, and passed objects, along with the total object count and passed percentage.

**Migration Portal project table:** Lists the Migration Portal project associated with the schema, including the project name, target EDB Postgres Advanced Server (EPAS) version, creation date, and available actions. You can delete a project from the **Actions** column.

### Schemas tab vs. Migration Portal object counts

For Oracle sources, the **Total objects** summary card and the **# of Objects** column measure different things, and neither matches the object count you see once a Migration Portal project exists for the schema:

- **Total objects** (summary card) reflects the raw catalog inventory the EDB Postgres AI agent collected for in-scope schemas, including Oracle-internal entries such as LOB segments and index partitions.
- **# of Objects** (schema table) counts only the schema objects — packages, procedures, functions, and triggers — in which the assessment engine matched at least one PL/SQL feature. A schema that hasn't been assessed yet, or where no feature was matched, shows 0 even if it contains tables or other objects. Treat this column as "how much the assessor found to evaluate," not as a full object inventory, and expect it to update as assessment progresses.
- **Migration Portal's object count**, shown in the **Schema Compatibility Summary** after a project is created, counts each parsed DDL statement (one for every `CREATE`, `ALTER TABLE ... ADD CONSTRAINT`, `COMMENT ON`, and similar statement), including constraints and comments, and doesn't include the Oracle-internal catalog rows counted by the summary card. See [Evaluate an assessment report](https://www.enterprisedb.com/docs/migration_portal/latest/04_mp_migrating_database/mp_schema_assessment/#evaluate-an-assessment-report) for how Migration Portal defines an object.

Each number answers a different question about the schema, so don't expect them to match.

### Database-wide objects

Migration Portal groups database-wide artifacts — public synonyms, database links, roles, profiles, users, grants, tablespaces, role memberships, and default privileges — under a pseudo schema named [`GLOBAL_OBJECTS`](https://www.enterprisedb.com/docs/migration_portal/latest/known_issues_notes/#users-roles-profiles-and-grants). Neither the summary cards nor the schema table on this page include these objects in their counts, whether the source is Postgres or Oracle.

## Assessment

The **Assessment** tab provides a migration assessment of your connected database, offering insights to help you scope the effort and plan the migration of your database objects. This section contains a summary of the assessment, including key metrics and detailed breakdowns of the factors that contribute to the generated analysis.

To export the assessment results in `.json` formatting, select **Download Report**. For Postgres databases, the report also includes [additional fields not shown in the HM console](#downloaded-report-fields).

**Assessment Details:** Shows a high-level migration assessment summary of the database and the key information used in the assessment. For Postgres databases, this includes database name, engine, version, size, object count, table count, and schema count. For Oracle databases, it also includes migration complexity, Oracle database features used, Oracle PL/SQL features used, database migration LoE, number of CPUs, number of schemas assessed, assessment type, and last assessment timestamp.

### Postgres

**Extensions Installed:** Lists the extensions, including foreign database wrappers, that are installed in the selected database. Check the [EDB Postgres extensions](https://www.enterprisedb.com/docs/pg_extensions/) documentation to determine which extensions are supported for each EDB supported database prior to migrating your database.

**Foreign Servers:** Lists the foreign servers created in the selected database and the corresponding Foreign Data Wrapper (FDW) used to configure them. Before migrating, verify that each FDW is compatible with your destination database and that the destination can reach the foreign server.

**Foreign Tables:** Lists the count of foreign tables in schemas included in the assessment for the selected database, grouped by schema and foreign server.

**Tablespaces:** Lists the tablespaces in the selected database, including tablespace name, owner, and location.

**Tablespace Schema Usage Summary:** Lists the non-built-in Postgres tablespaces (excluding `pg_default` and `pg_global`) in the selected database, with the count of table, index, or materialized view objects created in those tablespaces per schema included in the assessment.

**Schemas Without Full Replica Identity:** Lists the count of tables in each schema included in the assessment that don't have a primary key, a unique key, or replica identity set to `FULL`. This condition impacts the ability to perform change data capture (CDC) streaming data migration.

**Installed Procedural Languages:** Lists the procedural languages installed in the selected database. If these languages are needed to support application requirements, check the [EDB Postgres extensions](https://www.enterprisedb.com/docs/pg_extensions/) documentation to determine which languages are supported for use in EDB supported databases prior to migrating your database. Also, if any of the installed languages are untrusted languages, determine if their use complies with security policies and is supported.

### Oracle

**Compatibility Summary:** Shows a high-level compatibility summary of database features and schema objects, along with other factors that contribute to the overall migration complexity and level of effort assessment. Metrics include total schemas, total assessed PL/SQL objects, compatible objects, incompatible objects and occurrences with known workarounds, incompatible objects and occurrences that need further analysis, Oracle database features used, database size, PL/SQL lines, large objects usage, partition types used, aggregate queries, and SQL count.

**Oracle PL/SQL Features Used:** Lists all PL/SQL objects that contain Oracle built-in database package calls. For each feature, the table shows the object count, occurrence count, whether it's EPAS compatible (Yes/No), and migration complexity.

**Oracle Database Features Used:** Lists all Oracle database features in use in the database, including their migration complexity and migration level of effort (LoE) in days.

**Incompatible PL/SQL Features in Objects:** Lists all incompatible PL/SQL features found in database objects. For each entry, the table shows the schema name, object type (function, package, and so on), object name, the incompatible PL/SQL feature, number of occurrences, and migration complexity.

### Downloaded report fields

For Postgres databases, the downloaded `.json` report includes the following additional fields that aren't shown in the HM console:

- `dbzUnsupportedTypes`: Column data types that Debezium doesn't support. Tables with these types can't use the Data Migration Service (DMS) streaming path.
- `dbzKeyRisks`: A list of tables with factors for assessing data migration feasibility, including total table size in bytes, key availability (whether the table has a primary key), replica identity configuration, migration status, and TOAST status.
- `largeObjectsCount`: Count of large object (LO) module objects in the database. Large objects aren't yet supported for migration via the DMS.
- `distinctDataTypesCount`: Count of distinct data types in use across the database.
- `objectTypeCounts`: Count of each object type in the database, broken down by schema.
- `columnDataTypeCounts`: Count of distinct column data types per schema.

## Migration

The **Migration** tab helps you perform migration-related tasks for the selected database.

### Migration Workflows

**Create a Destination:** Opens the cluster creation workflow, where you can set up a new database cluster to serve as the destination for your migration. See [Creating a database cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/) for more guidance.

**Migrate Schema(s):** Defines a migration that moves both your database schemas and data to your target cluster. Select **Migrate Schema(s)** to start.

**Migrate Data:** Transfers your complete data set to a new cluster while maintaining data integrity and minimizing downtime. Select **Migrate Data** to start. See [Choose your migration](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/) for end-to-end examples.

### Active Migrations

Lists the migrations associated with the selected database. Select **View All Migrations** to see all migrations across your estate.

The table includes the following columns:

- **Name:** Name of the migration, linked to the migration details page.
- **Source:** The external source database being migrated.
- **Destination:** The target database and cluster.
- **Snapshot Type:** The type of snapshot used. Possible values are **Snapshot**, **Snapshot + Streaming**, and **Streaming**.
- **Scope:** The scope of the migration. Possible values are **Schema Only**, **Data Only**, and **Schema + Data**.
- **Migration Progress:** Shows three metrics for the migration: total tables, snapshot tables completed, and migrated rows. Not shown for schema-only migrations.
- **Status:** Current status of the migration.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
