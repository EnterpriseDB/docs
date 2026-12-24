---
title: Migrating data from a self-managed Postgres database to a different self-managed Postgres database
description: Create and run an EDB DMS migration, monitor progress, finalize streaming, and apply post-migration constraints.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_self_managed_pg/migrating_data/
lastModified: 2026-12-18T15:37:45-05:00
---

# Migrating data from a self-managed Postgres database to a different self-managed Postgres database

With both Data Migration Service (DMS) agents running and your schema either imported or ready for Hybrid Manager (HM) to import, you're ready to create a migration in the HM console.

The steps below vary depending on the approach you chose on the previous page. Select the tab that matches your choice.

## Creating a migration

A migration establishes a sync between your Postgres source and a self-managed destination database via HM.

1. In the HM console, select the project from which you want to manage the migration.

2. In the project, select **Migrate > Migrations**.

3. In the **Migrations** page, select **Create New Migration**.

4. In the **Create OLTP Migration** page, assign a name to the migration.

5. Select the source of the migration. The ID for the reader DMS agent is listed in the **Source** menu.

6. Under **Scope**, select the option that matches your approach:

   ### Simplified (recommended)

   Select **Schema and Data**. When you select this option, HM:

   1. Sources the schema from the Migration Portal project that was created automatically when you registered your database with the EDB Postgres AI agent.
   2. Creates tables on the destination without constraints, so the initial snapshot copy isn't slowed by constraint validation.
   3. After the snapshot completes, applies primary key and unique constraints (for tables that have them) so DMS can deliver streaming changes exactly-once. Tables without a PK or UK fall back to at-least-once delivery and require deduplication during verification.
   4. Defers the remaining schema (indexes, foreign keys, check constraints, `NOT NULL`, and similar) until cutover. You can optionally apply most of this work concurrently with streaming via **Finalize Schema Concurrently** to shrink the cutover window — see [Finalizing a streaming migration](#finalizing-a-streaming-migration).
   5. After you mark the migration as completed, validates deferred foreign keys, syncs sequences, and applies any remaining lightweight tasks in a final **Schema Finalization** stage.

   > **Note**
   >
   > Use **Schema Only** if you want to migrate the database structure without migrating any table data.

   ### Manual

   Select **Data Only**. The schema was already imported manually in the previous step.

7. Select the snapshot type:

   - [**Snapshot**](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/terminology/#snapshot-migration) — copies data once and completes. Use this for a one-time, offline migration.
   - [**Snapshot + Streaming**](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/terminology/#snapshot--streaming-migration) — copies an initial snapshot, then continuously streams changes from the source. Use this to minimize downtime.
   - [**Streaming**](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/terminology/#streaming-migration) — skips the initial copy and streams only changes that occur after the migration starts, from the source database's current position. Use this when the destination already has the historical data loaded.

   > **Note**
   >
   > **Streaming** works without any pre-loading if your tables are insert-only (for example, an append-only log or event table) — new rows are inserted normally. If your tables receive updates or deletes on rows that existed before the migration started, load that historical data on the destination first: `DELETE` operations on rows that were never loaded are safely ignored, but `UPDATE` operations on rows that were never loaded aren't guaranteed to create the row. Custom starting-point (LSN) support isn't available.

8. Under **Destination Type**, select a self-managed instance as the destination for the migration. The ID for the writer DMS agent is listed in the **Destination** menu. Then, select **Next**.

9. On the **Review your Tables** tab, select the tables and columns to include in the migration. Expand a table to view its columns and optionally [map source columns to different destination column names](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/migrations/#mapping-schema-tables-and-columns-during-a-migration). Column mapping is only available for the **Data Only** scope.

10. Select **Create Migration**.

The HM console displays the [new migration](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/migrations/#viewing-existing-migrations). If you chose **Snapshot + Streaming** or **Streaming**, the DMS agents stream data changes continuously while the migration shows a **Running** state.

> **Note**
>
> The DMS agent streams data changes only — not DDL changes (schema modifications).

## Monitoring progress

### Migration list view

The **Migrations** page shows a summary of all migrations in the project. The **Migration Progress** column displays three metrics per migration:

- **Total number of tables** — total tables included in this migration
- **Snapshot tables completed** — tables that have finished the snapshot stage
- **Migrated rows** — cumulative rows migrated across all tables

### Migration details view

Select a migration from the list to open the details page, which has four tabs:

- **Overview** — Shows the current migration state and general information about the source and destination databases. A status of **Streaming** means the DMS agent is actively monitoring the source database for changes and applying them to the destination. For **Snapshot + Streaming** migrations, reaching this status also confirms the snapshot phase has completed. For **Snapshot** migrations, the migration is finished when the status is **Completed**.

- **Tables** — Shows all tables selected for migration. For each table, you can see source and destination table and schema names, snapshot status, mapped columns, migrated rows, and migration rate. Select the **+** icon to expand a table and view column-level mappings.

- **Error history** — Lists all errors logged for this migration. Select the **i** icon to open the full error log for a specific error. For stuck or failed migrations, active errors here indicate where to start troubleshooting.

- **Metrics** — Links to a Grafana dashboard with performance metrics for this migration. See [Metrics tab](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/migrations/#metrics-tab) for details.

### Migration metrics

> **Note**
>
> The **Metrics** tab is available in HM v1.4. It isn't included in the 2026.5 Innovation Release.

During any running migration (**Snapshot**, **Snapshot + Streaming**, or **Streaming**), the DMS agents continuously report performance metrics to HM. If you deployed the reader or writer agent yourself — any setup with a self-managed source or destination — set `METRICS_TASK_ENABLED=true` in the agent's `run-cdcagent.sh`. See [Configuring and running the EDB DMS agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_self_managed_pg/configuring_dms_agent/) for agent configuration steps.

For details about the Grafana dashboard shown in the **Metrics** tab, see [Metrics tab](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/migrations/#metrics-tab).

### DMS agent logs

The HM console doesn't surface all DMS agent errors. If a migration is stuck or no tables are progressing, check the terminal where you ran `run-cdcagent.sh` for `ERROR` log entries — these often contain the root cause. Common issues include version incompatibility between the DMS agent and HM, and connectivity or credential failures.

## Finalizing a streaming migration

> **Note**
>
> This section applies to migrations that stream continuously — **Snapshot + Streaming** and **Streaming**. For **Snapshot** migrations, DMS marks the migration as completed automatically. **Streaming** migrations skip the snapshot sub-stage described below but otherwise follow the same monitoring, cutover, and schema finalization steps.

### Monitoring catch-up before cutover

Before stopping writes on the source, give the destination time to catch up. Use the **Migration details** page to track row counts and replication lag. Begin the cutover only after the destination is consistently close to the source.

### Finalizing schema concurrently (recommended)

#### Simplified (recommended)

If you used the **Schema and Data** scope, HM can apply most schema objects while the stream is still running: primary keys, unique constraints, indexes (built with `CREATE INDEX CONCURRENTLY`, so live writes aren't blocked), foreign keys (added as `NOT VALID`), check constraints, `NOT NULL` constraints, and similar. Foreign key validation, sequence synchronization, and other lightweight tasks run later in the post-cutover **Schema Finalization** stage.

Running this work concurrently shrinks the read-only cutover window. The larger your tables and the more indexes they have, the greater the time saved.

Once every table has completed its snapshot and the migration enters the streaming phase, the **Migration details** page shows a **Schema Finalization Available** alert with a **Finalize Schema Concurrently** button. The button stays available throughout streaming, so you can pick the moment based on how close the destination is to catching up.

1. Select **Finalize Schema Concurrently** on the **Migration details** page.

2. HM applies the deferred objects while streaming continues. The migration remains in the **Running** state, with a progress sub-step labeled **Finalizing Schema Concurrently**.

When the sub-step completes, proceed to the cutover.

> **Note**
>
> **Finalize Schema Concurrently** is available only for migrations created with the **Schema and Data** scope with streaming enabled.

If you skip this step, the same objects are applied serially after you mark the migration as completed. See [Schema finalization stage](#schema-finalization-stage). The cutover window is larger in that case because indexes are built non-concurrently and constraints are validated under exclusive locks.

#### Manual

Not applicable to the manual path. You applied the schema before migration and will reapply deferred constraints manually after cutover. See [Applying deferred constraints and verifying data](#applying-deferred-constraints-and-verifying-data).

### Performing the cutover

When you're ready to switch traffic from the source to the destination:

1. Stop all writes on the source database.

2. Verify in the HM console that the destination has applied the last source change.

3. On the **Migration details** page, select **Mark as Completed**.

This stops the streaming process.

### Schema finalization stage

#### Simplified (recommended)

For migrations created with the **Schema and Data** scope, the migration enters a **Schema Finalization** stage automatically after **Mark as Completed**. What runs in this stage depends on whether you ran concurrent finalization first:

- **If you ran concurrent finalization**: HM runs the lightweight remaining work — foreign key validation, sequence sync, and any other deferred metadata tasks. This stage is short.
- **If you skipped concurrent finalization**: HM applies the full deferred set now (primary keys, unique constraints, indexes, foreign keys, check constraints, `NOT NULL`, and similar) followed by the lightweight tasks above. This stage takes substantially longer and runs while the source is read-only.

If you enabled the large object snapshot (`LO_SNAPSHOT_ENABLED=true`), HM also copies Postgres large object (`pg_largeobject`) content during this stage, alongside foreign key validation. See [Postgres large object migration parameters](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/dms_agent_reference/#postgres-large-object-migration-parameters).

The migration is fully complete only after the **Schema Finalization** stage finishes. Progress is shown on the **Migration details** page.

#### Manual

No automatic schema finalization runs for the **Data Only** scope. Continue to [Applying deferred constraints and verifying data](#applying-deferred-constraints-and-verifying-data) to reapply the foreign key, unique, check, and exclusion constraints you deferred before migration.

## Applying deferred constraints and verifying data

After cutting over, confirm that deferred constraints are in place on the destination database and that migrated data matches the source.

### Reapplying deferred constraints

#### Simplified (recommended)

HM applied all deferred constraints and synced sequences automatically during the **Schema Finalization** stage. No manual action is needed. See [Schema finalization stage](#schema-finalization-stage).

#### Manual

At the beginning of your migration, you prepared and imported the schema excluding foreign key, unique, check, and exclusion constraints. Connect to the destination database and reapply those constraints now.

Primary key constraints were applied automatically by the DMS writer when the migration entered the streaming phase. `NOT NULL` constraints were applied before migration and don't require any action now.

For unique constraints, the procedure depends on whether the source table had a primary key:

- **Tables with a primary key** — apply the unique constraint directly. PK-based deduplication during the snapshot ensures no duplicate rows remain.

- **Tables with no primary key (UK-identity tables)** — deduplicate rows first, then add the constraint. See [Applying unique constraints on UK-identity tables](#applying-unique-constraints-on-uk-identity-tables).

#### Applying unique constraints on UK-identity tables

For tables where the unique key is the only row identifier (no primary key), the snapshot phase used plain `INSERT` operations with no conflict handling, so duplicate rows might be present. You must deduplicate before adding the unique constraint.

Apply this procedure per-table as soon as each table's snapshot finishes — check the **Tables** tab on the migration details page and look for **Snapshot completed**.

> **Warning**
>
> For **Snapshot + Streaming** migrations, the unique constraint must be in place before streaming begins for that table. For **Streaming** migrations, since there's no snapshot phase, the constraint must already exist before you create the migration. In both cases, once the DMS writer starts processing CDC events for a UK-identity table, it issues keyed upserts (`INSERT ... ON CONFLICT (uk_cols) DO UPDATE`). If the unique constraint is missing at that point, the writer task fails with a fatal error and the migration stops.

For each UK-identity table, run both steps against the destination database:

1. Deduplicate rows:

   ```sql
   -- Keep the double-quoted identifiers — Postgres is case-sensitive when quoted.
   WITH d AS (
     DELETE FROM "<schema_name>"."<table_name>" t
     USING (
       SELECT "<col_1>", "<col_2>", MIN(ctid) AS keep_ctid
       FROM "<schema_name>"."<table_name>"
       GROUP BY "<col_1>", "<col_2>"
       HAVING COUNT(*) > 1
     ) k
     WHERE t."<col_1>" = k."<col_1>"
       AND t."<col_2>" = k."<col_2>"
       AND t.ctid <> k.keep_ctid
     RETURNING 1
   )
   SELECT count(*) AS rows_removed FROM d;
   ```

2. Add the unique constraint:

   ```sql
   ALTER TABLE "<schema_name>"."<table_name>"
     ADD CONSTRAINT <constraint_name> UNIQUE ("<col_1>", "<col_2>");
   ```

> **Note**
>
> Tables with a source primary key don't need this procedure — DMS handles PK application automatically via the delayed-PK path, and unique constraints on those tables can be applied directly.

### Deduplicating rows when needed

For tables that had no primary key or unique constraints, the EDB DMS agent provides at-least-once delivery, which can result in duplicate rows. Perform deduplication as part of your verification step.

### Verifying migrated data

Compare the source and destination databases to confirm all data was migrated successfully. You can use [LiveCompare](https://www.enterprisedb.com/docs/livecompare/latest/) for this.

## Related topics

- [LiveCompare](https://www.enterprisedb.com/docs/livecompare/latest/) — row-level data comparison tool for verifying migration completeness
- [Migration terminology](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/terminology/) — definitions for snapshot, streaming, and other migration concepts

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
