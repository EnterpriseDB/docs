---
title: Monitoring and maintaining analytical tables
description: Audit storage utilization, monitor table health, and perform table maintenance tasks for PGAA-managed tables.
product: EDB Postgres AI Analytics Accelerator
version: "1.12"
url: https://www.enterprisedb.com/docs/pgaa/latest/monitoring/
lastModified: 2026-12-10T22:26:48Z
---

# Monitoring and maintaining analytical tables

Postgres Analytics Accelerator (PGAA) provides built-in functions to help you audit storage utilization, table formats, and metadata health of your data lake tables directly from the Postgres prompt.

## Analyzing table statistics

In environments with hundreds of standard Postgres tables, identifying which ones are managed by PGAA can be challenging. The `pgaa.list_analytics_tables()` function provides a global overview of all lakehouse-integrated tables.

```sql
SELECT * FROM pgaa.list_analytics_tables();
```

The function output provides the following insights:

- **Identity & format:** Displays the schema, table name, and storage format (e.g., Iceberg, Delta, or Parquet).
- **Storage location:** The exact path to where the data files reside.
- **Catalog metadata:** If using an external catalog, this function output shows the external catalog service name, namespace, and remote table name.
- **Replication status:** Displays the current state of data movement (only for [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) replication scenarios).
- **Storage metrics:**
  - `object_storage_snapshot_size_bytes`: The size of the latest live snapshot. This represents the actual volume of data scanned during a `SELECT *`.
  - `object_storage_total_size_bytes`: The total footprint in the bucket, including metadata, manifests, and historical data files not used by the current version.
  - `object_storage_total_size_bytes`: The total footprint in the bucket, including metadata, manifests, and historical data files not used.

The function `pgaa.lakehouse_table_stats()` provides specific information about table's physical characteristics. This is essential for capacity planning and fine-tuning query performance.

```sql
SELECT * FROM pgaa.lakehouse_table_stats('my_schema.my_table'::regclass);
```

This function queries the underlying object storage to verify what is happening "under the hood" of a specific mapping. It helps you:

- **Distinguish live vs. dead data:** Identify exactly how much storage is being "wasted" by old transaction logs or uncompacted small files.
- **Monitor growth:** Track how snapshot sizes evolve over time as new data is ingested from external sources.
- **Cache awareness:** The results of this function are governed by the [pgaa.lakehouse\_table\_stats\_cache\_ttl\_s](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaalakehouse_table_stats_cache_ttl_s) configuration parameter. If you need the absolute latest stats and aren't seeing them, ensure your cache TTL is set to 0.

Comparing `latest_snapshot_size` and `total_size` is essential for balancing performance and cost. The snapshot size represents "live" data—the actual volume scanned during a query—while the total size includes the entire bucket footprint, such as historical versions, transaction logs, and uncompacted rows.

In formats like Iceberg or Delta Lake, the total size exceeds the snapshot size to support time-travel and rollbacks. A significant gap between these values indicates a buildup of historical overhead and serves as a signal to perform a `VACUUM` or compaction. Monitoring these metrics helps you maintain a lean, high-performing data lake.

## Optimizing table performance

Analytical performance is heavily impacted by the "small file problem", where frequent data updates create thousands of tiny files that increase metadata overhead.

### Controlling Iceberg manifest concurrency

Tables affected by the small file problem also accumulate many Iceberg manifest entries. Seafowl reads and decodes these manifests to plan scans and maintenance operations, and doing so for a large number of manifests at once can drive up memory use and generate a burst of object store requests. Bound this concurrency with [`pgaa.autostart_seafowl_concurrent_manifest_ops`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaautostart_seafowl_concurrent_manifest_ops), which caps the number of concurrent manifest object-store operations. Lower it to reduce peak memory and request bursts on tables with very large manifests, or raise it to speed up planning on tables with many small manifests, provided your object store and host have the capacity.

### Performing table maintenance with pgaa.launch\_task

Maintenance for both Delta and Iceberg tables is handled asynchronously by a native background worker, which you enable with the [`pgaa.enable_maintenance_worker`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaenable_maintenance_worker) parameter and a Postgres restart. You trigger maintenance with the `pgaa.launch_task()` function, which allows you to run heavy operations without blocking your active SQL session. If the worker isn't running, `pgaa.launch_task()` still returns a task ID, but the task stays in `pending` status until the worker starts.

> **Note**
>
> On WarehousePG, background maintenance workers run on the coordinator only and don't run on segment hosts. Before calling `pgaa.launch_task()`, install the `pgcrypto` extension on the coordinator: `CREATE EXTENSION IF NOT EXISTS pgcrypto;`.

```sql
SELECT pgaa.launch_task(
    table_name => 'my_delta_table'::regclass,
    task_type => 'compaction', -- or 'zorder', 'vacuum', 'purge'
    task_options => '{"target_size": "128MB"}'
);
```

> **Note**
>
> While Delta Lake supports all available task types, Iceberg tables support only the `compaction` and `purge` task types. The `zorder` and `vacuum` task types are Delta only. Furthermore, Iceberg compaction doesn't support the granular configuration keys available for Delta Lake, except for `dry_run`.

Supported task types include:

- **Compaction:** Merges small files into larger, optimized blocks (defined by `target_size`) to speed up analytical scans.
- **Z-order (`zorder`, Delta only):** Reorganizes data across multiple columns so related values are stored physically close together. This enables data skipping, where the engine ignores entire files that don't match query filters.
- **Vacuum (Delta only):** Deletes data files no longer associated with active snapshots and older than a specified retention period. This reclaims object storage space.
- **Purge:** An administrative tool to explicitly remove data from a specific storage path, regardless of table format, useful for manual cleanup of failed exports.

**Examples**

- Use compaction against a Delta Lake table to merge small files into larger, 256MB blocks to speed up scan performance:

  ```sql
  SELECT pgaa.launch_task(
      table_name   => 'lakehouse.sales_data'::regclass,
      task_type    => 'compaction',
      task_options => '{"target_size": "256MB"}'
  );
  ```

- Use z-order to physically reorganize data so that rows with similar values in `customer_id` and `region` are stored together, allowing the engine to skip irrelevant files:

  ```sql
  SELECT pgaa.launch_task(
      table_name   => 'lakehouse.sales_data'::regclass,
      task_type    => 'zorder',
      task_options => '{"columns": ["customer_id", "region"]}'
  );
  ```

- Use vacuum to delete files that are no longer part of the active table state and are older than 7 days to reclaim storage space:

  ```sql
  SELECT pgaa.launch_task(
      table_name   => 'lakehouse.sales_data'::regclass,
      task_type    => 'vacuum',
      task_options => '{"retention_period": "7 days"}'
  );
  ```

See the function reference section for [pgaa.launch\_task()](https://www.enterprisedb.com/docs/pgaa/latest/reference/functions/#pgaalaunch_task) for a complete list of supported options and examples.

### Advanced maintenance

For complex maintenance operations not yet supported by the native background worker, use the following functions.

**pgaa.spark\_sql()**

Run Iceberg compaction routines or Spark functions that aren't available in Postgres via the configured Spark Connect endpoint. See [Spark procedures](https://iceberg.apache.org/docs/latest/spark-procedures/) for a list of the available procedures.

```sql
SELECT pgaa.spark_sql('query', 'catalog_name');
```

> **Note**
>
> To use this function, you must set the `pgaa.spark_connect_url` configuration parameter to point to an available Spark Connect service.

**pgaa.execute\_compaction() (deprecated)**

The `pgaa.execute_compaction()` function consolidates fragmented data files into larger, more efficient Parquet files, improving the performance and storage efficiency of an analytical Iceberg or Delta table:

```sql
SELECT pgaa.execute_compaction('my_iceberg_table'::regclass);
```

> **Note**
>
> The function `pgaa.execute_compaction()` is deprecated in favor of `pgaa.launch_task()`.

**Examples**

- Use standard table compaction to merge fragmented data files into larger files and updates the Iceberg manifest:

  ```sql
  SELECT pgaa.execute_compaction('lakehouse.inventory_iceberg'::regclass);
  ```

- Use `pgaa.spark_sql()` to reduce metadata overhead via the `rewrite_data_files` Spark task:

  ```sql
  SELECT pgaa.spark_sql($$  
          CALL preexisting.system.rewrite_data_files(  
            table => '"preexisting"."ns-1"."table-1"',  
            strategy => 'sort',  
            sort_order => 'value DESC',  
            options => map('rewrite-all', 'true')  
          )  
      $$);  
  ```

See the [function reference section](https://www.enterprisedb.com/docs/pgaa/latest/reference/functions/) for a complete list of supported options and examples.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
