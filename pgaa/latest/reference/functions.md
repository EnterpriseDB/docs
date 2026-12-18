---
title: Functions
description: Reference for the functions provided by the PGAA extension.
product: EDB Postgres AI Analytics Accelerator
version: "1.12"
url: https://www.enterprisedb.com/docs/pgaa/latest/reference/functions/
lastModified: 2026-12-10T22:26:48Z
---

# Functions

The reference section is a list of functions available with Analytics Accelerator.

Refer to [PGFS functions for Pipelines](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/) for details on how to create storage locations for PGAA.

## Table functions

### pgaa.list\_analytics\_tables()

Returns a list of all analytics tables managed by PGAA, including their configuration, storage statistics, and current replication status.

**Synopsis**

```sql
SELECT * FROM pgaa.list_analytics_tables();
```

**Parameters**

None.

**Returns**

| Column                               | Type                      | Description                                                                                                                                                                                 |
| ------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nspoid`                             | `OID`                     | The OID of the namespace (schema) containing the table.                                                                                                                                     |
| `reloid`                             | `OID`                     | The OID of the table relation.                                                                                                                                                              |
| `schema_name`                        | `TEXT`                    | Name of the Postgres schema.                                                                                                                                                                |
| `table_name`                         | `TEXT`                    | Name of the analytics table.                                                                                                                                                                |
| `format`                             | `TEXT`                    | The storage format (`delta`, `iceberg`, or `parquet`).                                                                                                                                      |
| `object_storage_snapshot_size_bytes` | `BIGINT`                  | The size in bytes of the latest table snapshot in object storage.                                                                                                                           |
| `object_storage_total_size_bytes`    | `BIGINT`                  | The total size in bytes of all versions/files for this table in object storage.                                                                                                             |
| `replication_status`                 | `pgaa.replication_status` | The current state of data movement (`enabled`, `disabled`, or `initial_offload`). Requires [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD) integration. |
| `storage_location_name`              | `TEXT`                    | The name of the PGFS storage location associated with the table.                                                                                                                            |
| `storage_location_path`              | `TEXT`                    | The path within the storage location where the data resides.                                                                                                                                |
| `catalog_name`                       | `TEXT`                    | Name of the external catalog, if applicable.                                                                                                                                                |
| `catalog_namespace`                  | `TEXT`                    | The namespace within the external catalog.                                                                                                                                                  |
| `catalog_table`                      | `TEXT`                    | The table name as defined in the external catalog.                                                                                                                                          |

A table can either have a storage location or a catalog. It can't have both.

The catalog details refer to either the replication target, if performing a catalog-managed offload or replication to object storage, or to the source catalog location, if [reading data from tables managed by an external catalog](https://www.enterprisedb.com/docs/pgaa/latest/catalog/).

> **Note**
>
> In a PGD environment, this function relies on the `bdr` extension and isn't available when restoring a single node in isolation. See [Restoring a single PGD node in isolation](https://www.enterprisedb.com/docs/pgaa/latest/backup_restore/#restoring-a-single-pgd-node-in-isolation) for alternatives.

### pgaa.lakehouse\_table\_stats()

Returns storage statistics for a specific analytical table, including the size of the latest active snapshot and the total cumulative size of all data versions (historical data and logs) stored in object storage.

**Synopsis**

```sql
SELECT * FROM pgaa.lakehouse_table_stats('table_name'::regclass);
```

**Parameters**

| Parameter  | Type       | Description                                             |
| ---------- | ---------- | ------------------------------------------------------- |
| `relation` | `REGCLASS` | The name or OID of the analytical table to investigate. |

**Returns**

| Column                 | Type     | Description                                                                                                                                       |
| ---------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `latest_snapshot_size` | `BIGINT` | The size in bytes of the latest active snapshot of the table.                                                                                     |
| `total_size`           | `BIGINT` | The total size in bytes of all files associated with the table in object storage, including metadata, transaction logs, and historical snapshots. |

### pgaa.test\_storage\_location()

Tests the connectivity and configuration of a defined storage location, and verifies read or write permissions.

**Synopsis**

```sql
SELECT pgaa.test_storage_location('location_name', test_writes:= true);
```

**Parameters**

| Parameter     | Type      | Description                                                                                                  |
| ------------- | --------- | ------------------------------------------------------------------------------------------------------------ |
| `name`        | `TEXT`    | The name of the storage location to test.                                                                    |
| `test_writes` | `BOOLEAN` | If `true`, the function attempts a write operation to verify permissions. If `false`, only reads are tested. |

**Returns**

Returns `NULL` if the test is successful. Returns a descriptive error message if the test fails.

### pgaa.pgaa\_version()

Returns the version information for the EDB Postgres Analytics Accelerator, including the specific build version, build date, and Git commit hash.

**Synopsis**

```sql
SELECT pgaa.pgaa_version();
```

**Parameters**

None.

**Returns**

A string containing the semantic version, the build timestamp, and the unique Git identifier for the current installation.

### pgaa.engine\_version()

Returns version information from the currently configured executor engine. Queries the backend engine selected by `pgaa.executor_engine` (Seafowl or Spark Connect) and returns its version details. For Seafowl, returns build and version metadata. For Spark Connect, returns the Spark version and, where available, Java, Scala, and OS information from the Spark driver.

Replaces `pgaa.seafowl_version()`, which was removed in PGAA 1.9.

**Synopsis**

```sql
SELECT pgaa.engine_version();
```

**Parameters**

None.

**Returns**

A string containing version details for the active executor engine.

### pgaa.replication\_slot\_name()

Returns the name of the logical replication slot that the native replication worker of the current database uses. Use it to look up the slot in `pg_replication_slots`. See [Replicating Postgres tables natively](https://www.enterprisedb.com/docs/pgaa/latest/replication/).

**Synopsis**

```sql
SELECT pgaa.replication_slot_name();
```

**Parameters**

None.

**Returns**

A `TEXT` value with the slot name.

## Catalog functions

### pgaa.add\_catalog()

Registers a new Iceberg catalog with PGAA. This function performs an automated connection check to validate credentials and accessibility before the catalog is registered in the system.

**Synopsis**

```sql
SELECT pgaa.add_catalog('catalog_name', 'catalog_type', 'catalog_options'::json);
```

**Parameters**

| Parameter         | Type      | Description                                                                                                                                                |
| ----------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_name`    | `VARCHAR` | A unique name for the catalog within PGAA.                                                                                                                 |
| `catalog_type`    | `VARCHAR` | The catalog type. Supported values are `iceberg-rest` (Iceberg REST catalog, including the AWS Glue Data Catalog), and `iceberg-s3tables` (AWS S3 Tables). |
| `catalog_options` | `JSON`    | A JSON object containing the the connection and authentication parameters.                                                                                 |

Depending on which storage you use, your JSON file for the `catalog_options` must specify different options.

- For REST catalogs

  ```json
  {
  "url": "https://your-catalog-endpoint.com",
  "warehouse_name": "your_warehouse_name",
  "warehouse": "your_warehouse_id",
  "token": "your_secret_auth_token",
  "danger_accept_invalid_certs": "false"
  }
  ```

  Where:

  - `url`: The HTTP(S) endpoint of the REST catalog service, up to but not including the `/v1` API path. PGAA adds `/v1` and the warehouse name to each request.

  - `warehouse_name`: A human-readable alternative to the warehouse ID, supported by some REST providers for easier configuration.

  - `warehouse`: The unique identifier for the specific warehouse within the catalog service.

  - `token`: (Optional) A bearer token that PGAA uses to authenticate with the catalog.

  - `danger_accept_invalid_certs`: If set to `true`, Postgres skips SSL certificate validation. Use this only for internal testing or with self-signed certificates; never use it for sensitive public connections.

    Most REST catalogs vend short-term, table-scoped object store credentials to the client, so no further configuration is needed. If your REST catalog doesn't vend credentials, add a `store_config` object with the object store connection details:

    ```json
    {
    "url": "https://your-catalog-endpoint.com",
    "store_config": {
        "type": "s3",
        "bucket": "your-bucket-name",
        "access_key_id": "your-access-key",
        "secret_access_key": "your-secret-key",
        "region": "us-east-1",
        "endpoint": "https://your-object-store-endpoint.com",
        "allow_http": "true"
    }
    }
    ```

    Where:

  - `store_config.type`: The object store type, for example `s3` for an S3-compatible store.

  - `store_config.bucket`: The name of the bucket holding the catalog's Iceberg tables.

  - `store_config.access_key_id` and `store_config.secret_access_key`: The credentials used to access the bucket.

  - `store_config.region`: (Optional) The object store region.

  - `store_config.endpoint`: (Optional) The object store endpoint, required for S3-compatible stores such as MinIO.

  - `store_config.allow_http`: (Optional) Set to `"true"` to allow non-TLS connections to the endpoint.

    `store_config` supports the same object store providers as PGFS. For the connection options for Azure or Google Cloud Storage, see the [PGFS storage provider documentation](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/#storage-provider-types).

    Some Iceberg REST Catalog providers, like Snowflake Open Catalog, might expect different parameters. Specify the following OAuth options:

    ```json
    {
    "oauth2.grant_type": "client_credentials",
    "oauth2.client_id": "oauth-client-id",
    "oauth2.client_secret": "oauth-client-secret",
    "oauth2.token_uri": "https://EXAMPLE-polaristest.snowflakecomputing.com/polaris/api/catalog/v1/oauth/tokens",
    "oauth2.scope": "PRINCIPAL_ROLE:read_only"
    }
    ```

    Where:

  - `oauth2.grant_type`: Specifies the OAuth2 flow. The most common value for service-to-service communication is `client_credentials`.

  - `oauth2.client_id`: The unique identifier for your application registered with the identity provider.

  - `oauth2.client_secret`: The secret key used to authenticate the client ID.

  - `oauth2.token_uri`: The full HTTP(S) endpoint where PGAA sends the credentials to request an access token.

  - `oauth2.scope`: (Optional) A space-delimited list of permissions or resources the client is requesting access to.

    To connect to the AWS Glue Data Catalog through its Iceberg REST endpoint, sign requests with AWS Signature Version 4 (SigV4) by adding a `sigv4` object:

    ```json
    {
    "url": "https://glue.us-east-1.amazonaws.com/iceberg",
    "warehouse": "your_warehouse_id",
    "sigv4": {
        "access_key": "your_access_key",
        "secret_key": "your_secret_key",
        "session_token": "your_session_token",
        "region": "us-east-1",
        "service": "glue"
    }
    }
    ```

    Where:

  - `sigv4.access_key` and `sigv4.secret_key`: The AWS credentials used to sign requests.

  - `sigv4.session_token`: (Optional) The AWS session token, if you use temporary credentials.

  - `sigv4.region`: (Optional) The AWS region.

  - `sigv4.service`: (Optional) The SigV4 signing service name, `glue` for the AWS Glue Data Catalog.

    If you don't specify `store_config`, PGAA also uses the `sigv4` credentials to access the table data in Amazon S3. See [AWS Glue Data Catalog](https://www.enterprisedb.com/docs/pgaa/latest/catalog/#aws-glue-data-catalog).

- For AWS S3 Tables:

  ```json
  {
  "arn": "arn:aws:s3tables:us-east-1:1234567890:bucket/my-bucket",
  "region": "us-east-1"
  }
  ```

  Where:

  - `arn`: Specifies the Amazon Resource Name (ARN), the unique identifier for your S3 Table bucket.
  - `region`: Specifies the physical AWS data center location where your S3 Table bucket resides.

**Returns**

Returns the name of the catalog on success.

### pgaa.update\_catalog()

Updates the configuration options (the JSON object) for an existing Iceberg catalog. Like `pgaa.add_catalog()`, this function performs a validation check to ensure the new connection parameters are functional before applying the changes.

**Synopsis**

```sql
SELECT * FROM pgaa.update_catalog('catalog_name', 'new_options'::json);
```

**Parameters**

| Parameter      | Type      | Description                                                                    |
| -------------- | --------- | ------------------------------------------------------------------------------ |
| `catalog_name` | `VARCHAR` | A unique name for the catalog within PGAA.                                     |
| `new_options`  | `JSON`    | A JSON object containing the updated connection and authentication parameters. |

See [pgaa.add\_catalog()](#pgaaadd_catalog) for a detailed breakdown of the required JSON fields for each catalog type.

**Returns**

Returns the name of the catalog upon successful update.

**Example**

Rotate an OAuth2 token:

```sql
SELECT * FROM pgaa.update_catalog(
    'marketing_lakehouse', 
    '{
        "url": "https://iceberg.example.com",
        "oauth2.client_id": "pgaa_service_user",
        "oauth2.client_secret": "new_secure_secret_2026",
        "oauth2.token_uri": "https://auth.example.com/token"
    }'::json
);
```

### pgaa.delete\_catalog()

Removes a registered catalog from the database. To prevent accidental data loss, this function requires a cascade parameter to be explicitly set to true if there are still tables managed by the catalog.

**Synopsis**

```sql
SELECT * FROM pgaa.delete_catalog('catalog_name', cascade := true);
```

**Parameters**

| Parameter      | Type      | Description                                                                                                                                    |
| -------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_name` | `VARCHAR` | The name of the catalog to be removed.                                                                                                         |
| `cascade`      | `BOOLEAN` | If `true`, PGAA automatically drops all local table definitions managed by this catalog before deleting the catalog entry. Default is `false`. |

**Returns**

Returns the name of the deleted catalog upon successful completion.

### pgaa.list\_catalogs()

Returns a list of all registered catalogs in the system, including their connection configuration, metadata synchronization timestamps, and current operational status.

**Synopsis**

```sql
SELECT * FROM pgaa.list_catalogs();
```

**Parameters**

None.

**Returns**

| Column              | Type          | Description                                                                                                                                                |
| ------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | `TEXT`        | The name of the catalog.                                                                                                                                   |
| `type`              | `TEXT`        | The catalog type. Supported values are `iceberg-rest` (Iceberg REST catalog, including the AWS Glue Data Catalog), and `iceberg-s3tables` (AWS S3 Tables). |
| `options`           | `JSON`        | The connection parameters (URL, ARN, etc.) used for this catalog.                                                                                          |
| `status`            | `TEXT`        | The current health of the catalog ( `detached`, `attached`, `refresh_retry`, or `refresh_failed`).                                                         |
| `created_at`        | `TIMESTAMPTZ` | The timestamp when the catalog was first registered.                                                                                                       |
| `last_refreshed_at` | `TIMESTAMPTZ` | The last time PGAA successfully synced metadata from this catalog.                                                                                         |

### pgaa.import\_catalog()

Performs a one-time scan and import of table definitions from a registered Iceberg catalog into Postgres. This function creates the local metadata required for PGAA to query the remote tables. This is a manual, once-off import and doesn't enable automatic, continuous synchronization.

**Synopsis**

```sql
SELECT pgaa.import_catalog('catalog_name', 'namespace_filter');
```

**Parameters**

| Parameter          | Type      | Description                                                                                                                                                           |
| ------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_name`     | `VARCHAR` | The name of the previously registered catalog to import from.                                                                                                         |
| `namespace_filter` | `VARCHAR` | If provided, only tables within this specific Iceberg namespace will be imported. If omitted or `NULL`, all tables in all namespaces are imported. Default is `NULL`. |

**Returns**

None.

### pgaa.attach\_catalog()

Enables continuous metadata synchronization for a previously registered Iceberg catalog (using [pgaa.add\_catalog()](#pgaaadd_catalog)). Once attached, PGAA automatically monitors the remote catalog for changes and updates the local Postgres metadata accordingly. See [Catalog synchronization](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#catalog-synchronization) for polling rate configuration.

> **Note**
>
> On WarehousePG, `pgaa.attach_catalog()` runs the metastore sync worker on the coordinator only.

**Synopsis**

```sql
SELECT pgaa.attach_catalog('catalog_name');    
```

**Parameters**

| Parameter      | Type      | Description                                                |
| -------------- | --------- | ---------------------------------------------------------- |
| `catalog_name` | `VARCHAR` | The name of the registered catalog to start synchronizing. |

**Returns**

None.

### pgaa.detach\_catalog()

Stops continuous metadata synchronization for a registered Iceberg catalog and moves it to a `detached` state. If `cascade` is `true`, it drops all tables managed by the catalog before detaching. If `cascade` is `false`, the tables remain in the database but synchronization is halted.

**Synopsis**

```sql
SELECT * FROM pgaa.detach_catalog('catalog_name', cascade := true);
```

**Parameters**

| Parameter      | Type      | Description                                                                                                                                  |
| -------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_name` | `VARCHAR` | The name of the registered catalog to detach.                                                                                                |
| `cascade`      | `BOOLEAN` | Optional. If `true`, PGAA automatically drops all local table definitions associated with this catalog before detaching. Default is `false`. |

**Returns**

The function returns the row from the `pgaa.catalog` system table for the catalog being detached.

| Column   | Type   | Description                               |
| -------- | ------ | ----------------------------------------- |
| `name`   | `TEXT` | The name of detached catalog.             |
| `type`   | `TEXT` | The catalog type.                         |
| `status` | `TEXT` | The new status, which will be `detached`. |

### pgaa.test\_catalog()

Tests the connectivity and configuration of a registered Iceberg catalog. This function verifies that the Postgres instance can communicate with the remote catalog endpoint and, optionally, validates that the provided credentials have write permissions.

**Synopsis**

```sql
SELECT pgaa.test_catalog('catalog_name', test_writes:=true);
```

**Parameters**

| Parameter     | Type      | Description                                                                                                                                             |
| ------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | `TEXT`    | The name of the registered catalog to test.                                                                                                             |
| `test_writes` | `BOOLEAN` | If `true`, the function attempts a write operation to the catalog metadata service to verify permissions. If `false`, only read permissions are tested. |

**Returns**

Returns `NULL` if the test is successful. Returns a descriptive error message if the test fails.

### pgaa.validate\_catalog\_connection()

Tests the connection to an Iceberg catalog using a catalog type and configuration you provide, without registering the catalog. Use this function to check a configuration before calling [`pgaa.add_catalog()`](#pgaaadd_catalog). To test a catalog that's already registered, use [`pgaa.test_catalog()`](#pgaatest_catalog).

**Synopsis**

```sql
SELECT pgaa.validate_catalog_connection('catalog_type', 'catalog_options'::json);
```

**Parameters**

| Parameter         | Type      | Description                                                                                                                              |
| ----------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_type`    | `VARCHAR` | The catalog type. Supported values are `iceberg-rest` (Iceberg REST catalog), and `iceberg-s3tables` (AWS S3 Tables).                    |
| `catalog_options` | `JSON`    | The connection configuration for the catalog. See [`pgaa.add_catalog()`](#pgaaadd_catalog) for the JSON structure for each catalog type. |

**Returns**

Returns `NULL` if the connection succeeds. Returns a descriptive error message if the connection fails.

### pgaa.list\_catalog\_tables()

Returns a list of all tables and views available in a registered Iceberg catalog. This function allows you to explore the contents of a remote catalog without having to import or attach the tables to your local database first.

**Synopsis**

```sql
SELECT * FROM pgaa.list_catalog_tables('catalog_name', 'namespace_filter');

```

**Parameters**

| Parameter          | Type   | Description                                                                                                                                          |
| ------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog_name`     | `TEXT` | The name of the registered catalog to explore.                                                                                                       |
| `namespace_filter` | `TEXT` | If provided, specifies the Iceberg namespace (schema) to filter by. If omitted or `NULL`, all tables in the catalog are returned. Default is `NULL`. |

**Returns**

| Column        | Type   | Description                          |
| ------------- | ------ | ------------------------------------ |
| `schema_name` | `TEXT` | The remote Iceberg namespace/schema. |
| `table_name`  | `TEXT` | The name of the table or view.       |

### pgaa.drop\_catalog\_tables()

Removes all local Postgres table and view definitions that are managed by a specific Iceberg catalog, including any dependent objects if `cascade` is `true`. It doesn't affect tables in the remote Iceberg catalog.

**Synopsis**

```sql
SELECT * FROM pgaa.drop_catalog_tables('catalog_name', cascade := true);
```

**Parameters**

| Parameter      | Type      | Description                                                                                          |
| -------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| `catalog_name` | `VARCHAR` | The name of the registered catalog to whose managed tables will be removed.                          |
| `cascade`      | `BOOLEAN` | If `true`, the function automatically drops objects that depend on these tables. Default is `false`. |

**Returns**

| Column        | Type   | Description                                        |
| ------------- | ------ | -------------------------------------------------- |
| `schema_name` | `TEXT` | The local Postgres schema where the table resided. |
| `table_name`  | `TEXT` | The name of the local table that was dropped.      |

## Spark functions

### pgaa.spark\_sql()

Executes a Spark SQL query directly on your Postgres cluster via the configured Spark Connect endpoint. This allows you to run Iceberg compaction routines or Spark functions that aren't available in Postgres.

See [Spark procedures](https://iceberg.apache.org/docs/latest/spark-procedures/) for a list of the available procedures.

To run this function, you must set the configuration parameter `pgaa.spark_connect_url` to point to an available Spark Connect service.

**Synopsis**

For a single catalog:

```sql
SELECT pgaa.spark_sql('query', 'catalog_name');
```

For multiple catalogs:

```sql
SELECT pgaa.spark_sql('query', ARRAY['catalog1', 'catalog2']);
```

**Parameters**

| Parameter | Type               | Description                                                               |
| --------- | ------------------ | ------------------------------------------------------------------------- |
| `query`   | `TEXT`             | The Spark SQL statement to execute.                                       |
| `catalog` | `TEXT` or `TEXT[]` | A single catalog name, or an array of catalog names to use for the query. |

**Returns**

The result set of the Spark query formatted as a JSON object.

**Example**

Reduce metadata overhead via the `rewrite_data_files` Spark task:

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

### pgaa.execute\_compaction()

Performs compaction to improve the performance and storage efficiency of an analytical table. Runs as a native background task and supports both Iceberg and Delta tables.

> **Note**
>
> The function `pgaa.execute_compaction()` is deprecated in favor of `pgaa.launch_task()`.

**Synopsis**

```sql
SELECT pgaa.execute_compaction('table_name'::regclass, 'settings'::json);
```

**Parameters**

| Parameter  | Type       | Description                                                                                                                  |
| ---------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `relation` | `REGCLASS` | The name or OID of the analytical table to compact.                                                                          |
| `settings` | `JSON`     | An optional JSON object defining compaction options, passed to [`pgaa.launch_task()`](#pgaalaunch_task) as the task options. |

**Returns**

None.

**Example**

```sql
SELECT pgaa.execute_compaction('lakehouse.inventory_iceberg'::regclass);
```

## Background task functions

### pgaa.launch\_task()

Schedules a background maintenance task for an analytical Delta or Iceberg table.

> **Note**
>
> While Delta Lake supports all available task types, Iceberg tables support only the `compaction` and `purge` task types. The `zorder` and `vacuum` task types are Delta only. Furthermore, Iceberg compaction doesn't support the granular configuration keys available for Delta Lake, except for `dry_run`.

> **Note**
>
> On WarehousePG, background maintenance workers run on the coordinator only and don't run on segment hosts. Additionally, this function requires the `pgcrypto` extension on the coordinator, as it uses `gen_random_uuid()` internally. Before calling this function, run `CREATE EXTENSION IF NOT EXISTS pgcrypto;` on the coordinator.

**Synopsis**

```sql
SELECT pgaa.launch_task(
    'table_name'::regclass, 
    'task_type', 
    'task_options'::jsonb, 
    'scheduled_at'::timestamp
);
```

**Parameters**

| Parameter      | Type        | Description                                                                    |
| -------------- | ----------- | ------------------------------------------------------------------------------ |
| `table_name`   | `REGCLASS`  | The name or OID of the analytical table to run the task on.                    |
| `task_type`    | `TEXT`      | The maintenance operation: `compaction`, `zorder`, `vacuum`, or `purge`.       |
| `task_options` | `JSONB`     | Configuration specific to the task type (see below).                           |
| `scheduled_at` | `TIMESTAMP` | If provided, the task will wait until this time to execute. Default is `NULL`. |

The values for the JSONB `task_options` depend on each `task_type`. All options are optional except `zorder`, which requires `columns`, and `purge`, which requires both `storage_location` and `path`.

- `compaction`: Merges small files into larger ones to speed up analytical scans. The available `task_options` are:

  ```json
  {
  "target_size": 536870912,
  "max_concurrent_tasks": 10,
  "max_spill_size": 2147483648,
  "min_commit_interval": 60,
  "dry_run": false
  }
  ```

  Where:

  - `target_size` (Delta only): Specifies the size of the output files in bytes.
  - `preserve_insertion_order` (Delta only): Accepted for backward compatibility, but PGAA ignores it. Compaction always preserves partition order.
  - `max_concurrent_tasks` (Delta only): Limits the number of parallel tasks the executor can run.
  - `max_spill_size` (Delta only): Sets the maximum data size in bytes allowed to spill to disk during the process.
  - `min_commit_interval` (Delta only): Sets the minimum wait time in seconds between committing updates to the Delta log.
  - `dry_run` (Iceberg only): If `true`, calculates and logs the operation, but doesn't perform compaction. Delta Lake tables don't accept this option.

- `zorder` (Delta only): A clustering technique that reorganizes data across multiple columns to improve "data skipping" for queries with filters on those columns. The available `task_options` are:

  ```json
  {
  "columns": ["customer_id", "transaction_date"],        
  "target_size": 1073741824,
  "max_concurrent_tasks": 4,
  "max_spill_size": 2147483648,
  "min_commit_interval": 30
  }
  ```

  Where:

  - `columns`: (Required) An array of strings representing the columns to be used for Z-ordering.
  - `target_size`: Specifies the size of the output files in bytes.
  - `preserve_insertion_order`: Accepted for backward compatibility, but PGAA ignores it. Z-ordering never preserves the existing row order.
  - `max_concurrent_tasks`: Limits the number of parallel tasks the executor can run.
  - `max_spill_size`: Sets the maximum data size in bytes allowed to spill to disk during the process.
  - `min_commit_interval`: Sets the minimum wait time in seconds between committing updates to the Delta log.

- `vacuum` (Delta only): Deletes old data files that are no longer referenced by the Delta transaction logs, freeing up space in object storage. The available `task_options` are:

  ```json
  {
  "retention_period": "168 hours",
  "dry_run": false,
  "enforce_retention_duration": true
  }
  ```

  Where:

  - `retention_period`: Defines the age at which unreferenced files become eligible for deletion.
  - `dry_run`: If `true`, calculates and logs the files that would be deleted, but performs no deletions.
  - `enforce_retention_duration`: If `true`, the task validates the `retention_period` against the system's global minimum safety limit.

- `purge`: Explicitly removes data from a specific storage path. PGAA deletes all objects under the path, and doesn't check the table format or whether the objects belong to the table. The available `task_options` are:

  ```json
  {
  "storage_location": "s3_main",
  "path": "archive/2023/temp/"
  }
  ```

  Where:

  - `storage_location`: Required. The name of the storage location.
  - `path`: The relative directory path or file prefix within the storage location that should be permanently deleted.

**Returns**

A unique task ID for the task.

You can check the task status by querying the `pgaa.background_task` table and the provided task ID.

The maintenance worker processes the task. If the worker isn't running, the task stays in `pending` status. See [`pgaa.enable_maintenance_worker`](https://www.enterprisedb.com/docs/pgaa/latest/reference/configuration_parameters/#pgaaenable_maintenance_worker).

A table can have only one pending task of each type. If you launch a second task of the same type for the same table before the first one starts, the call fails with a unique constraint error on `one_pending_task_per_type_per_table`.

**Examples**

- Delete old data files prior to the last 7 days:

  ```sql
  SELECT pgaa.launch_task(
      'sales.transactions', 
      'vacuum', 
      '{"retention_period": "7 days", "dry_run": false}'::jsonb
  );
  ```

- Perform compaction:

  ```sql
  SELECT pgaa.launch_task(
      'telemetry.logs', 
      'compaction', 
      '{
          "target_size": 536870912, 
          "max_concurrent_tasks": 2
      }'::jsonb
  );
  ```

- Reorganize data rows by clustering on columns `region` and `customer_id`:

  ```sql
  SELECT pgaa.launch_task(
      'crm.customers', 
      'zorder', 
      '{
          "columns": ["region", "customer_id"], 
          "target_size": 1073741824
      }'::jsonb
  );
  ```

## PGD integration functions

### pgaa.convert\_to\_analytics()

Converts a PGD-replicated table (HTAP) to the `PGAA` access method. This function points the table directly to the analytics data residing in object storage (Iceberg or Delta format) that has been synchronized via replication.

**Synopsis**

```sql
CALL pgaa.convert_to_analytics('relation_name'::regclass);
```

**Parameters**

| Parameter  | Type       | Description                                                                 |
| ---------- | ---------- | --------------------------------------------------------------------------- |
| `relation` | `REGCLASS` | The name or OID of the PGD-replicated table (HTAP) to convert to analytics. |

**Returns**

None.

> **Note**
>
> To convert a heap analytics table to a PGAA table, you can also run an `ALTER TABLE` command and `SET ACCESS METHOD PGAA`. See [Table options](https://www.enterprisedb.com/docs/pgaa/latest/reference/table_options/) for details.

### pgaa.convert\_to\_tiered\_table()

Converts a heap table into a PGD-managed tiered table with automatic partitioning and analytics offloading. This function automates the creation of a partitioned staging table, migrates existing data, and configures the lifecycle policies for both hot and cold tiers. See [Implementing tiered tables](https://www.enterprisedb.com/docs/pgd/latest/tiered-storage/tiered-tables/) for details.

**Synopsis**

```sql
CALL pgaa.convert_to_tiered_table(
    relation := 'relation_name'::regclass,
    range_partition_column := 'column_name',
    partition_increment := 'interval_string',
    analytics_offload_period := 'interval',
    initial_lower_bound := 'start_date_string',
    retention_period := 'interval' DEFAULT NULL,
    enable_replication := boolean DEFAULT false,
    minimum_advance_partitions := integer DEFAULT 2,
    maximum_advance_partitions := integer DEFAULT 5,
    drop_after_retention_period := boolean DEFAULT true,
    purge_analytics_target := boolean DEFAULT false
);
```

> **Note**
>
> The column used for range partitioning must be a primary key.
>
> Tables with sequences or foreign key constraints aren't supported with tiered tables. You must drop the sequence or constraint before converting to tiered table.

**Parameters**

| Parameter                     | Type       | Description                                                                                                                                                                                                                                       |
| ----------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `relation`                    | `REGCLASS` | The name or OID of the heap table to convert to tiered table.                                                                                                                                                                                     |
| `range_partition_column`      | `TEXT`     | The column used for range partitioning. It must be `DATE` or `TIMESTAMP`, and it must also be included in the primary key.                                                                                                                        |
| `partition_increment`         | `TEXT`     | The time interval defining the size of each partition, such as '1 month'.                                                                                                                                                                         |
| `analytics_offload_period`    | `INTERVAL` | The threshold age at which a partition is moved from local storage to the cold tier in the data lake.                                                                                                                                             |
| `initial_lower_bound`         | `TEXT`     | The starting value for the first partition's lower bound.                                                                                                                                                                                         |
| `retention_period`            | `INTERVAL` | (Optional) The period after which data is purged from the cold tier. Default is `NULL`.                                                                                                                                                           |
| `enable_replication`          | `BOOLEAN`  | (Optional) If `true`, enables real-time replication to object storage for active partitions (as an HTAP table). Default is `false`.                                                                                                               |
| `minimum_advance_partitions`  | `INTEGER`  | (Optional) Minimum number of future partitions to maintain. Default is 2.                                                                                                                                                                         |
| `maximum_advance_partitions`  | `INTEGER`  | (Optional) Maximum number of future partitions to maintain. Default is 5.                                                                                                                                                                         |
| `drop_after_retention_period` | `BOOLEAN`  | (Optional) Whether to drop the partition locally after the retention period expires. Defaults is `true`.                                                                                                                                          |
| `purge_analytics_target`      | `BOOLEAN`  | (Optional) If `true`, any pre-existing tables in the object store directory or catalog entry are deleted. If set to `false` and pre-existing tables are detected, the command will fail with an error. Supported in PGD 6.3+. Default is `false`. |

**Returns**

None.

**Example**

Converts a heap table into a tiered structure where data is partitioned by month, replicated to the cloud for real-time analytics, and automatically offloaded to cold storage once it is older than three months.

```sql
CALL pgaa.convert_to_tiered_table(
    relation                    := 'public.sensor_readings'::regclass,
    range_partition_column      := 'reading_time',
    partition_increment         := '1 month',
    analytics_offload_period    := '3 months',
    initial_lower_bound         := '2026-01-01',
    retention_period            := '2 years',
    enable_replication          := true,
    minimum_advance_partitions  := 3,
    maximum_advance_partitions  := 6,
    drop_after_retention_period := true,
    purge_analytics_target      := true
);
```

### pgaa.disable\_analytics\_replication()

Disables PGD replication to object storage for an HTAP table. This function reverts the table from an HTAP state back to a Heap state by stopping the continuous replication stream to object storage. See [Replicating to analytics](https://www.enterprisedb.com/docs/pgd/latest/tiered-storage/replicate/) for details.

**Synopsis**

```sql
CALL pgaa.disable_analytics_replication('relation_name'::regclass);
```

**Parameters**

| Parameter  | Type       | Description                                                                   |
| ---------- | ---------- | ----------------------------------------------------------------------------- |
| `relation` | `REGCLASS` | The name or OID of the HTAP table for which to disable analytics replication. |

**Returns**

None.

> **Note**
>
> To disable replication for an HTAP table, you can also run an `ALTER TABLE` command and `SET pgd.replicate_to_analytics = FALSE`. See [Table options](https://www.enterprisedb.com/docs/pgaa/latest/reference/table_options/) for details.

### pgaa.enable\_analytics\_replication()

Enables PGD replication for a heap table to object storage for analytics. This function transitions a standard Heap table to an HTAP table by initiating a continuous replication stream to the analytics engine. See [Replicating to analytics](https://www.enterprisedb.com/docs/pgd/latest/tiered-storage/replicate/) for details.

**Synopsis**

```sql
CALL pgaa.enable_analytics_replication(
    relation regclass,
    purge_analytics_target boolean DEFAULT false
);
```

**Parameters**

| Parameter                | Type       | Description                                                                                                                                    |
| ------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `relation`               | `REGCLASS` | The name or OID of the heap table for which to enable analytics replication.                                                                   |
| `purge_analytics_target` | `BOOLEAN`  | (Optional) If `true`, purges existing data in the analytics target before starting replication. Requires PGD 6.3 or later. Default is `false`. |

**Returns**

None.

> **Note**
>
> To enable replication for a heap table, you can also run an `ALTER TABLE` command and `SET pgd.replicate_to_analytics = TRUE`. See [Table options](https://www.enterprisedb.com/docs/pgaa/latest/reference/table_options/) for details.

> **Note**
>
> When using Barman to back up a PGD cluster with HTAP tables, a point-in-time recovery (PITR) with a target time that falls during this operation can leave the deployment in a partially recovered state. See [Known limitation: PITR restore after enabling analytics replication](https://www.enterprisedb.com/docs/pgaa/latest/backup_restore/#known-limitation-pitr-restore-after-enabling-analytics-replication) for details.

### pgaa.list\_tiered\_tables()

Returns detailed information about PGD-managed tiered tables, including their partition settings, data retention policies, analytics offloading configurations, and storage size metrics.

**Synopsis**

```sql
SELECT * FROM pgaa.list_tiered_tables();
```

**Parameters**

None.

**Returns**

| Column                | Type       | Description                                                       |
| --------------------- | ---------- | ----------------------------------------------------------------- |
| `schema_oid`          | `OID`      | The internal object identifier for the schema.                    |
| `table_oid`           | `OID`      | The internal object identifier for the table.                     |
| `schema_name`         | `TEXT`     | Name of the schema containing the tiered table.                   |
| `table_name`          | `TEXT`     | Name of the tiered table.                                         |
| `partition_increment` | `INTERVAL` | The interval defined for automatic partitioning.                  |
| `retention`           | `INTERVAL` | The duration for which data is kept before being dropped.         |
| `analytics_offload`   | `INTERVAL` | The period after which data is offloaded to the analytics engine. |
| `replication_enabled` | `BOOLEAN`  | Indicates if replication to analytics is active.                  |
| `tiered_data_size`    | `BIGINT`   | Total size of data stored in object storage in bytes.             |
| `untiered_data_size`  | `BIGINT`   | Total size of data remaining in local storage in bytes.           |

### pgaa.restore\_from\_analytics()

Converts a PGAA analytics table residing in object storage back to the standard PostgreSQL heap access method.

**Synopsis**

```sql
CALL pgaa.restore_from_analytics('relation_name'::regclass);
```

**Parameters**

| Parameter  | Type       | Description                                                             |
| ---------- | ---------- | ----------------------------------------------------------------------- |
| `relation` | `REGCLASS` | The name or OID of the PGAA analytics table to restore to a heap table. |

**Returns**

None.

> **Note**
>
> To convert a PGAA analytics table to heap, you can also run an `ALTER TABLE` command and `SET ACCESS METHOD heap`. See [Table options](https://www.enterprisedb.com/docs/pgaa/latest/reference/table_options/) for details.

## Utility functions

### pgaa.\_bench\_replication()

Runs a synthetic, pgbench-like replication benchmark to measure the performance of data ingestion into a specified storage location or catalog. It calculates the initial data load speed and the sustained transaction throughput.

> **Note: Internal function**
>
> This function is primarily intended for internal testing and is still under development.

**Synopsis**

```sql
SELECT * FROM pgaa._bench_replication(
    storage_location text DEFAULT NULL,
    catalog text DEFAULT NULL,
    format text DEFAULT 'iceberg',
    scale integer DEFAULT 100,
    transactions integer DEFAULT 100000,
    dry_run boolean DEFAULT false
);
```

**Parameters**

| Parameter          | Type      | Description                                                                                                                    |
| ------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `storage_location` | `TEXT`    | The name of the PGFS destination storage location where the benchmark data will be written. Mutually exclusive with `catalog`. |
| `catalog`          | `TEXT`    | The name of the Iceberg catalog to use as the benchmark target. Mutually exclusive with `storage_location`.                    |
| `format`           | `TEXT`    | The table format to use for the benchmark. Default is `iceberg`.                                                               |
| `scale`            | `INTEGER` | The scale factor for the benchmark, determining the size of the initial dataset. Default is 100.                               |
| `transactions`     | `INTEGER` | The total number of transactions to simulate during the throughput test. Default is 100000.                                    |
| `dry_run`          | `BOOLEAN` | If `true`, the function validates the parameters and connection without performing the actual benchmark. Default is `false`.   |

**Returns**

| Column                       | Type               | Description                                                                    |
| ---------------------------- | ------------------ | ------------------------------------------------------------------------------ |
| `initial load speed  (MB/s)` | `DOUBLE PRECISION` | The rate at which the initial dataset was written to storage.                  |
| `throughput (TPS)`           | `DOUBLE PRECISION` | The sustained number of transactions per second achieved during the benchmark. |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
