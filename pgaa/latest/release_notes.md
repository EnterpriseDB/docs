---
title: Analytics Accelerator 1.12 release notes
description: Release notes for version 1.12 of Analytics Accelerator.
product: EDB Postgres AI Analytics Accelerator
version: "1.12"
url: https://www.enterprisedb.com/docs/pgaa/latest/release_notes/
lastModified: 2026-12-23T14:04:12Z
---

# Analytics Accelerator 1.12 release notes

The Postgres Analytics Accelerator (PGAA) 1.12.0 documentation describes the latest version of Analytics Accelerator. Release notes for all supported versions are also included below.

| Version              | Release date     |
| -------------------- | ---------------- |
| [1.12.0](#pgaa-1120) | 18 November 2026 |
| [1.11.0](#pgaa-1110) | 28 August 2026   |
| [1.10.0](#pgaa-1100) | 7 July 2026      |
| [1.9.1](#pgaa-191)   | 14 May 2026      |
| [1.9.0](#pgaa-190)   | 7 May 2026       |
| [1.8.0](#pgaa-180)   | 9 April 2026     |
| [1.7.0](#pgaa-170)   | 5 March 2026     |
| [1.6.0](#pgaa-160)   | 4 February 2026  |

## PGAA 1.12.0

Released: 18 November 2026

Analytics Accelerator 1.12 includes the following features, enhancements, and bug fixes:

### Features

- **Native replication of Postgres tables:** PGAA can now replicate standard Postgres tables to Delta Lake or Iceberg tables without EDB Postgres® AI Distributed (PGD). See [Replicating Postgres tables natively](https://www.enterprisedb.com/docs/pgaa/latest/replication/).
- **`INSERT` support on PGAA tables:** You can now append rows to an existing PGAA table with `INSERT`, either from a query or from a list of values. See [Inserting data into existing tables](https://www.enterprisedb.com/docs/pgaa/latest/ctas/#inserting-data-into-existing-tables).
- **AWS Glue compatibility:** PGAA now works with the AWS Glue Data Catalog, including with the Spark Connect executor. The SigV4 signing service name is now configurable, and SigV4 supports session tokens. See [AWS Glue Data Catalog](https://www.enterprisedb.com/docs/pgaa/latest/catalog/#aws-glue-data-catalog).
- **PGAA API for replication hosts:** PGAA now provides an application binary interface (ABI), `pgaa_api_v500`, that lets a replication host, such as PGD, have PGAA decode its WAL and replicate tables to the lakehouse. The interface is intended for software that integrates with PGAA, and you don't use it directly.
- **Expanded CompatScan pushdown:** CompatScan now also pushes down `CAST`, `CASE`, and `COALESCE`, more scalar functions, string concatenation (`||`), date arithmetic with integers, `DISTINCT` aggregates, partially supported aggregates, `HAVING`, and `UNION ALL`. The new [`pgaa.enable_setop_pushdown`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaenable_setop_pushdown) parameter controls `UNION ALL` pushdown.
- **CompatScan pushdown over partitioned tables:** CompatScan now pushes down scans and aggregates over partitioned tables that have PGAA partitions, including tables that mix PGAA and heap partitions. Set [`pgaa.enable_partition_pushdown`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaenable_partition_pushdown) to `off` to disable this behavior.
- **In-process vectorized execution (technical preview):** PGAA can now run eligible joins, aggregates, sorts, and window functions over regular Postgres tables in its vectorized engine, without replicating the data to Iceberg or Delta Lake. Enable it with [`pgaa.enable_vectorized_execution`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaenable_vectorized_execution). See [Using vectorized execution](https://www.enterprisedb.com/docs/pgaa/latest/optimize_performance/#using-vectorized-execution-technical-preview).
- **Seafowl memory reaper:** Seafowl can now periodically return idle heap memory to the operating system. The reaper is disabled by default. Enable it with [`pgaa.autostart_seafowl_memory_reaper_check_interval_s`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaautostart_seafowl_memory_reaper_check_interval_s). For details, see [Managing Seafowl memory](https://www.enterprisedb.com/docs/pgaa/latest/optimize_performance/#managing-seafowl-memory).
- **Delta Lake replay protection:** PGAA now skips a replay of already written changes for Delta Lake tables, as it does for Iceberg tables.

### Bug fixes

- Fixed an Arrow offset overflow error on large Iceberg scans by mapping Iceberg strings to `Utf8View`.
- Hardened CTAS, including staging Delta Lake files until the end of the statement.
- Fixed updates that change part of a composite primary key leaving duplicate rows in Delta Lake tables.
- Fixed pushed-down expressions that returned different results than Postgres, including `sum(int8)` overflow, integer overflow, division by zero, `upper` and `lower` handling of `ß` in DataFusion, and `date_part`/`extract` and text casts.
- Fixed cast pushdown. CompatScan now pushes down widening casts such as `int` to `numeric`, and no longer pushes down casts from `numeric` or `float` to integer types, which Postgres rounds but Seafowl and Spark round down.
- Fixed `GROUP BY` estimates on analyzed partitioned tables with PGAA partitions and on analyzed PGAA tables with `pgaa.enable_metadata_stats` off.
- Fixed an issue where running `ANALYZE` on a PGAA table could lead the planner to choose slower CompatScan plans. PGAA now estimates the number of distinct values (`ndistinct`) from the collected most common values and Iceberg metadata.
- Fixed intermittent `h2 protocol error: error reading a body from connection` query failures caused by concurrent reads of Seafowl's object store cache. Panics while streaming query results are now reported as errors that include the panic message.
- Changes to Seafowl-related configuration parameters, for example with `ALTER SYSTEM` and `pg_reload_conf()`, now take effect. PGAA restarts the Seafowl process when you reload the configuration.
- Fixed stale reads of Parquet tables whose files are replaced under the same path. Seafowl now invalidates its object store cache entries when objects are written or deleted.
- CompatScan queries now keep the join order that Postgres chose, instead of Seafowl reordering joins, which fixes inefficient join orders that joined large tables before applying selective filters.

### Infrastructure and other changes

- PGAA 1.12.0 requires Postgres 18.7 or later, 17.12 or later, or 16.16 or later. On earlier minor versions, `CREATE EXTENSION pgaa` fails with an `undefined symbol: heap_datum_check` error. See [Compatibility](https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/#postgres-compatibility).
- PGAA is now also available as container images for use with the EDB Postgres® AI for CloudNativePG™ Cluster operator, for EDB Postgres Advanced Server, EDB Postgres Extended Server, and community PostgreSQL, in addition to the RPM and DEB packages. See [Installing with container images](https://www.enterprisedb.com/docs/pgaa/latest/installing/#installing-with-container-images).
- Upgraded DataFusion to version 55.3, Delta Lake (delta-rs) to the latest version, and Iceberg (iceberg-rust) to the latest main branch. The Iceberg upgrade fixes nested column statistics for Iceberg tables with array columns.

### Deprecations and removals

- Deprecated the [`pgaa.use_seafowl_cost_estimates`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaause_seafowl_cost_estimates) configuration parameter. PGAA now injects Iceberg and Delta Lake statistics at plan time, and its planner has improved in other ways, so requesting cost estimates from Seafowl no longer produces better plans. The parameter is now always off.

## PGAA 1.11.0

Released: 28 August 2026

Analytics Accelerator 1.11 includes the following features, enhancements, and bug fixes:

### Features

- **CTAS on WarehousePG:** `CREATE TABLE AS SELECT` (CTAS) now works on WarehousePG. A single writer, the coordinator on WarehousePG later than 7.5 or one designated segment on WarehousePG 7.5 or earlier, writes the results. See [Writing to object storage using CTAS](https://www.enterprisedb.com/docs/pgaa/latest/whpg/reading/#writing-to-object-storage-using-ctas).
- **PGAA background workers on WarehousePG:** The PGAA maintenance worker and metastore sync worker now run on the WarehousePG coordinator, enabling automatic Iceberg catalog synchronization with [`pgaa.attach_catalog()`](https://www.enterprisedb.com/docs/pgaa/latest/catalog/#attaching-a-catalog) on WarehousePG.
- **Expanded CompatScan pushdown:** CompatScan now also pushes down whole-row references, `ORDER BY` / `LIMIT` / `OFFSET`, `DISTINCT`, window functions, and semi/anti joins, controlled by the new `pgaa.enable_orderby_pushdown`, `pgaa.enable_distinct_pushdown`, and `pgaa.enable_window_pushdown` parameters. See [Configuring compute pushdowns](https://www.enterprisedb.com/docs/pgaa/latest/optimize_performance/#configuring-compute-pushdowns).
- **Iceberg table metadata caching:** Seafowl now caches Iceberg table metadata in its REST catalog client, revalidating entries with conditional requests to cut query planning latency. See [Configuring metadata caching](https://www.enterprisedb.com/docs/pgaa/latest/catalog/#configuring-metadata-caching).
- **Iceberg manifest concurrency control:** The new `pgaa.autostart_seafowl_concurrent_manifest_ops` configuration parameter lets you bound concurrent Iceberg manifest object-store operations, controlling in-flight requests and peak manifest-decode memory. See [Controlling Iceberg manifest concurrency](https://www.enterprisedb.com/docs/pgaa/latest/monitoring/#controlling-iceberg-manifest-concurrency).
- **Metadata-based planner statistics:** PGAA now synthesizes planner statistics from Iceberg, Delta Lake, and Parquet metadata for tables without `ANALYZE` statistics, improving CompatScan cardinality estimates, controlled by the new [`pgaa.enable_metadata_stats`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaenable_metadata_stats) and [`pgaa.metadata_stats_ttl_s`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaametadata_stats_ttl_s) parameters.

### Bug fixes

- Fixed AWS Athena manifest read compatibility.
- Iceberg stats-based data-file pruning now works for non-partition columns and unpartitioned tables.
- `to_char` and `to_number` now abide by Postgres formatting semantics.
- Fixed inaccurate WarehousePG query plans caused by `ANALYZE` recording `reltuples = 0` for PGAA tables.

### Infrastructure and other changes

- Upgraded DataFusion to version 55.
- Whole-object cached Iceberg manifest and manifest-list `.avro` files in the object store cache, avoiding uncached repeat reads of these files during Iceberg scan planning.

## PGAA 1.10.0

Released: 7 July 2026

Analytics Accelerator 1.10 includes the following features, enhancements, and bug fixes:

### Features

- **Expanded EPAS function support in Seafowl:** Additional EDB Postgres Advanced Server (EPAS)-compatible functions are now recognized by the Seafowl engine, extending DirectScan acceleration to more queries that use Oracle-compatible syntax. New additions cover date arithmetic (`last_day`, `next_day`, `months_between`, `sysdate`, `systimestamp`), string search (`INSTR`, `INSTRB`, `regexp_substr`), and numeric and conditional logic (`to_number`, `width_bucket`, `decode`).
- **MinIO AIStor Iceberg REST Catalog support:** PGAA now supports MinIO AIStor as an Iceberg REST Catalog backend.
- **`Struct` and `Map` type support:** PGAA can now read `Struct` and `Map` types from Iceberg, Delta Lake, and Parquet tables, surfacing them as JSON in Postgres.

### Bug fixes

- CTAS now raises a clear error when the storage location isn't found or the path isn't permitted, instead of failing with a misleading downstream error.
- Fixed `SELECT *` queries on PGAA tables when only a subset of columns was specified in the `CREATE TABLE` definition.
- `gprestore` now skips PGAA tables whose metadata already exists in the target database, restoring only the missing tables instead of failing.
- Fixed parsing of multi-primary-key columns during replication when the first column value is `NULL`.
- Fixed `TIMESTAMPTZ` columns to round-trip with full fidelity during replication.
- Fixed a planner crash when using `MERGE` into a tiered table.
- Fixed decoding of Iceberg statistics from Parquet files for `UUID` and `Decimal` columns.

### Infrastructure and other changes

- Expanded object store caching to cover offset and suffix-type `GET` requests.
- Upgraded DataFusion to version 54.

## PGAA 1.9.1

Released: 14 May 2026

### Bug fixes

- Fixed a segmentation fault in CompatScan join pushdown triggered by queries joining against a subquery that reduces to a constant result (such as `JOIN (SELECT MAX(1) AS mx) m ON ...`).

## PGAA 1.9.0

Released: 7 May 2026

Analytics Accelerator 1.9 includes the following features, enhancements, and bug fixes:

### Features

- **PGAA on WarehousePG:** PGAA is now available for WarehousePG, enabling distributed analytical queries against object storage at MPP scale. PGAA tables on WarehousePG support Parquet, Delta Lake, and Iceberg formats, Iceberg REST catalog integration, and Spark Connect with optional RAPIDS GPU acceleration. See [Scaling with WarehousePG](https://www.enterprisedb.com/docs/pgaa/latest/whpg/).
- **`pgaa.engine_version()` function:** Replaces `pgaa.seafowl_version()` and returns version information from whichever executor engine is currently selected by `pgaa.executor_engine` (Seafowl or Spark Connect). See [`pgaa.engine_version()`](https://www.enterprisedb.com/docs/pgaa/latest/reference/functions/#pgaaengine_version).
- **DataFusion memory pool configuration:** The new [`pgaa.autostart_seafowl_memory_pool_type`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaautostart_seafowl_memory_pool_type) configuration parameter lets you select the DataFusion memory pool type used by the Seafowl engine.
- **DataFusion explain options:** The `explain` namespace is now exposed via [`pgaa.datafusion.explain.*`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#datafusion-inherited-configurations) configuration parameters, allowing you to control DataFusion query plan output.

### Bug fixes

- `VACUUM` and `VACUUM FULL` on PGAA tables no longer raise an error. They emit a `NOTICE` and skip, since PGAA data lives in object storage and doesn't require vacuuming.
- Fixed an issue where `pgaa.delete_catalog` didn't work when called via `bdr.replicate_ddl`.
- Fixed manifest parsing for Iceberg tables with nested fields.
- `INSERT` into PGAA tables now returns a descriptive error.
- Fixed an issue where non-UTF-8 map keys weren't correctly coerced to UTF-8 in `pgaa.spark_sql`.
- Fixed a transaction ID rotation issue in the PGAA write executor that occurred prior to a flush.
- Fixed an issue where `pgaa.table_mapping` writes were incorrectly triggered for non-PGAA tables.
- Fixed durable LSN advancement during replays to reduce replication lag.

### Infrastructure and other changes

- Improved row fetching performance in PGAA by up to 4x.
- Upgraded DataFusion to version 53.
- Forwarded all library logs to Postgres logs for unified log access.
- Aligned gRPC message sizes between PGAA and Seafowl for the Flight protocol.
- Dropped ABIv200 support.
- Removed the `-rc.1` suffix from the version string.

### Deprecations and removals

- `pgaa.seafowl_version()` has been removed and replaced by [`pgaa.engine_version()`](https://www.enterprisedb.com/docs/pgaa/latest/reference/functions/#pgaaengine_version).

## PGAA 1.8.0

Released: 9 April 2026

Analytics Accelerator 1.8 includes the following features, enhancements, and bug fixes:

### Features

- **Partitioned table union views for storage location-based replication:** Union views over partitioned tables, previously supported only for REST catalogs, are now also supported for file-based storage location catalogs.
- **Progress reporting for CTAS operations:** CTAS jobs now emit `NOTICE` messages every 1 million rows or 10 minutes, giving visibility into long-running query status.
- **Improved query pushdown for EPAS:** Common EPAS-specific functions are now recognized by the Seafowl engine, enabling DirectScan acceleration for queries that previously fell back to CompatScan due to Oracle-compatible syntax.
- **Improved replication of unsupported list types:** Several additional Postgres array types are now replicated natively to the data lake. Other unsupported array types are replicated as arrays of strings rather than being stringified into a single text value.
- **`pgaa.seafowl_version()` function:** A new function that returns detailed Seafowl engine version information, including commit hash, build time, optimization level, and enabled features.

### Bug fixes

- Fixed an issue where CTAS queries returning zero rows didn't correctly create an empty table.
- Fixed an equality delete predicate pushdown bug affecting query correctness on Iceberg tables with row-level deletes.
- Fixed an issue where `pg_dump` incorrectly dumped the contents of PGAA-managed tables.
- Fixed overly aggressive query pushdown that could produce wrong results for certain queries containing correlated subqueries.
- PGAA now correctly infers the table format when creating tables using DDL for the PGAA access method.

### Infrastructure & other changes

- Upgraded to DataFusion 52, including backports for upstream issues DF-19049 and DF-21292.
- Improved PGD initial load and CTAS performance by optimizing internal batch append operations.
- Extended `pgaa._bench_replication()` to support catalog-based replication benchmarking in addition to storage location-based benchmarking.

## PGAA 1.7.0

Released: 5 March 2026

Analytics Accelerator 1.7 includes the following features, enhancements, and bug fixes:

### Features

- **Iceberg compaction maintenance:** Added support for compaction maintenance operations on Iceberg tables via the `pgaa.launch_task()` function. This workflow is handled natively by the PGAA background worker, removing the previous requirement for an external Spark Connect integration to execute compaction. This applies to both native PGAA tables and standard heap tables replicated with PGD.
- **PGD replication performance:** Achieved a 2–2.5x increase in replication TPS to PGD by migrating the Seafowl-based sync writer with to the PGAA engine.
- **Memory management:** Introduced the `pgaa.max_in_memory_mb` configuration parameter to allow granular control over size-related writer flush criteria.
- **Storage authentication:** Enabled support for static credentials for storage backends that don't support automated credential vending.

### Bug fixes

- Resolved an issue where lingering transaction locations prevented the promotion of durable LSNs.
- Fixed errors occurring during date and duration subtraction within the DirectScan engine.

### Infrastructure & other changes

- Added a synthetic pgbench-like replication benchmark, accessible via the `pgaa._bench_replication` SQL function.
- Merge end-to-end benchmarking scripts into a single unified utility, `pgaabench.sh`.

### Deprecations and removals

- The function `pgaa.execute_compaction()` is now deprecated and will be removed in a future release. Use `pgaa.launch_task()` for performing table maintenance.
- Removed the `pgaa.flush_task_interval_s` and `pgaa.write_lock_timeout_s` configuration parameters as part of the writer migration to PGAA. Use the new `pgaa.max_in_memory_mb` configuration parameter to control writer flush behavior instead.

## PGAA 1.6.0

Released: 4 February 2026

Analytics Accelerator 1.6 includes the following enhancements and bug fixes, reflecting all changes since version 1.3.1:

### Highlights

- **GPU-accelerated analytics:** Support for the Spark RAPIDS plugin allows you to leverage GPU acceleration for heavy analytical workloads when using the Spark Connect executor.
- **Native Azure support:** PGAA now officially supports Azure Blob Storage and Azure Data Lake Storage Gen2 (ADLS), allowing you to leverage Azure-based data lakes as primary storage locations for your analytical workloads.
- **Expanded Parquet support:** The Parquet storage format is now supported for PGFS locations using both `file://` and `s3://` protocols.
- **Advanced query pushdown:** Significant performance gains for CompatScan with new support for offloading joins and group-by aggregations directly to the vectorized engine.

### Features

#### Performance & query optimization

- Added general optimizations for the Iceberg storage format.
- Enabled DirectScan for `HTAP` tables when an `analytics_storage_location` is set.
- The caching object store now invalidates entries immediately upon file read errors, but doesn't invalidate in-memory entries if file writes fail.
- Updated DataFusion to version 51 for improved stability and query performance.
- Added native support for `NOT LIKE` and `NOT ILIKE` operators.

#### Replication & data types

- Added support for the Postgres UUID type during replication.
- Added the following wrapper functions for easier PGD management: `pgaa.enable_analytics_replication`, `pgaa.disable_analytics_replication`, `pgaa.convert_to_analytics`, `pgaa.restore_from_analytics`, and `pgaa.convert_to_tiered_table`.
- All integer-like types smaller than `BIGINT` are now coerced to `INTEGER`.
- Updated default `pgaa.max_replication_lag_s` and `pgaa.flush_task_interval_s` to 5 seconds for more responsive data freshing.
- Added support for `BYTEA` replication and schema inference.
- Introduced support for replicating Postgres array types to native lakehouse types, including specific support for `BPCHAR` and `UUID` arrays.
- Added a fallback mechanism that converts unsupported types to `TEXT` to prevent replication failures.
- Integrated the option `pgd.purge_analytics_target` into the `pgaa.enable_analytics_replication` and `pgaa.convert_to_tiered_table` functions to purge existing analytics before replicating.

#### Catalog & storage management

- Iceberg REST connections now support OAuth2 authentication.
- Added `pgaa.execute_compaction` to improve the performance and storage efficiency of an analytical Iceberg table using a Spark Connect executor engine.
- Added helper commands for environment management:
  - `pgaa.list_analytics_tables()` to monitor table sizes and replication status.
  - `pgaa.list_tiered_tables()` to view all tiered/partitioned tables.
  - `pgaa.pgaa_version()`: to retrieve detailed version information.
- Added `pgaa.test_storage_location()` and `pgaa.test_catalog()` functions to verify connectivity and configurations.
- Added support for Parquet format for a PGFS storage location using `file://` and `s3://` protocols.
- Added a `cascade` parameter to `pgaa.detach_catalog()`, which drops all tables managed by the catalog before detaching.
- Included a safety improvement to the `pgaa.delete_catalog()` function, by making it require an explicit `cascade := true` parameter if tables are present, preventing accidental metadata loss.
- Added automated catalog connection checks for the `pgaa.add_catalog()` and `pgaa.update_catalog()` functions.
- Added the `pgaa.list_catalog_tables()` function which allows you to explore the all tables and views in a catalog without having to import or attach the tables to your local database first, with optional namespace filtering.
- Added the `pgaa.drop_catalog_tables()` function, which removes all local Postgres table and view definitions managed by a specific Iceberg catalog, without affecting tables in the remote Iceberg catalog.
- Added namespace filtering to `pgaa.import_catalog()`, allowing for selective schema imports.
- Changed default value for configuration parameters such as `pgaa.tiered_table` and `pgaa.purge_data_if_exists` to `true` if specified without an explicit value.

### Bug fixes

- Fix object store cache issues when reading from Iceberg REST catalog.
- Fixed a lock-up issue where the PGAA `autoupgrade` worker could block PGD DDL replication.
- Resolved CTAS failures on multi-node setups by preventing tuple insertions on follower nodes.
- Fixed a segmentation fault occurring during `NULL` insertions in `CREATE TABLE AS SELECT` operations.
- Fixed table recreation issues after purging by resetting sync collection before CTAS execution.
- Fixed misleading batch size estimation in the replication writer.
- Refined row squashing logic for append or remove-only batches.
- Resolved an issue where pre-existing tables or incompatible views weren't correctly dropped for partitioned tables.
- Fixed query truncation issues in DirectScan query extraction.
- Resolved an issue where DirectScan failed to operate after a failed `CREATE TABLE AS SELECT` (CTAS).
- Fixed sync writer purges for views.
- Resolved duplicate key constraint violations when modifying the `pgaa.tiered_table` option.
- Corrected object deletion scoping when dropping `SingleTableFileCatalog` tables.
- Resolved an issue with table truncation where so now table truncation correctly replaces data with "no files" instead of an empty Parquet file.
- Resolved a memory leak during Create Table As Select (CTAS) operations that caused Out-of-Memory (OOM) errors on large tables.
- Fixed memory leaks occurring during internal table mapping operations.
- Fixed an issue where tiered table DML failed when using qualifiers without partition columns.
- Removed an unnecessary table existence warning from the CTAS hook.
- Fixed a duplicate key error triggered when repeatedly setting the `tiered_table` option.

### Infrastructure & other changes

- Added automated benchmarks for replication performance.
- Updated `rustc` to 1.92.0.
- Upgraded to DataFusion 50.
- Introduced ABI version 300, exposing new functionality including `pgaa_tabular_exists` and object purging.
- Exposed the ability to purge data via the PGAA ABI v300.

### Deprecations

- Removed standalone metastore-agent.
- Dropped support for PGD versions prior to 6.1.
- Removed BigAnimal sidecar images.
- Removed the `pgaa.get_all_analytics_table_settings` function.
- Upgrade paths from versions prior to 1.3 have been removed. Users on older versions must first upgrade to PGAA 1.3.1 before moving to 1.6.0.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
