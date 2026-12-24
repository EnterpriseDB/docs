---
title: Using PGFS
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/
lastModified: 2026-12-22T13:23:26+01:00
---

# Using PGFS

Create and manage storage locations using the PGFS extension.

Storage locations are used by [AIDB volumes](https://www.enterprisedb.com/docs/aidb/latest/external-data-sources/) or by [Analytics Accelerator](https://www.enterprisedb.com/docs/pgaa/latest/read_no_catalog/).

## Creating a storage location

A storage location is a reference to a location in an external file system or your local file system.

Create a storage location with the `pgfs.create_storage_location` function:

```sql
SELECT pgfs.create_storage_location(name=>'storage_location_name',
                                    url=>'protocol://path',
                                    options => '{}',
                                    credentials => '{}');
```

Where:

- `name` is the name of the storage location.

- `url` is the URL of the storage location, which can point to S3-compatible storage, Azure, GCS, SharePoint, OneDrive, or a local file system path.

- `options` is an optional JSON object with additional options for the storage location.

- `credentials` is an optional JSON object with credentials for the storage location.

To create a storage location, you must be a superuser or have `USAGE` on the `pgfs_fdw` foreign data wrapper. See [Granting the right to create storage locations](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#granting-the-right-to-create-storage-locations).

The name must be unused. If a storage location with that name exists, whoever owns it, the function fails with an error that names the owner. Choose another name, or use `pgfs.update_storage_location` to change a location you own.

To let other roles create foreign tables or AIDB volumes on the location, grant them `USAGE` on it. See [Letting other roles use a storage location](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#letting-other-roles-use-a-storage-location).

The difference between `options` and `credentials` is that `options` are visible to anyone who can list storage locations, while `pgfs.list_storage_locations` shows only the names of the `credentials` and hides their values.

## Listing storage locations

List all storage locations using the `pgfs.list_storage_locations` function:

```sql
SELECT * FROM pgfs.list_storage_locations();
```

This command returns a table of currently defined storage locations. The `credentials` column shows the name of each credential and replaces each value except `credentials_env` with `<redacted>`. To read the values, use `pgfs.get_storage_location`. See [pgfs.list\_storage\_locations](https://www.enterprisedb.com/docs/pg_extensions/pgfs/reference/#pgfslist_storage_locations).

## Getting details of a storage location

Get the details of a specific storage location with the `pgfs.get_storage_location` function:

```sql
SELECT * FROM pgfs.get_storage_location('my_storage');
```

This command returns the details of the storage location named `my_storage`.

## Updating a storage location

To update an existing storage location, use the `pgfs.update_storage_location` function. This function replaces the existing configuration by deleting the storage location and creating it again. Deleting drops the location with `CASCADE`, so foreign tables on it, including the one that `pgfs.create_storage_location_with_foreign_table` created, and grants on it are removed and must be created again.

If you pass `NULL` for a specific parameter such as `credentials`, PGFS removes those settings from the storage location.

**Syntax**:

The first parameter identifies the target storage location, while the subsequent parameters define the new configuration values.

````sql
SELECT pgfs.update_storage_location(
    'storage_location_name',
    'new_uri',
    'new_config_options_json',
    'new_credentials_json'
);
This example shows how to update both the S3 bucket URL and the region for an existing location named `my_storage`:

```sql
SELECT pgfs.update_storage_location('my_storage', 's3://my_bucket', '{"region": "eu-west"}', null);
````

The fourth parameter value is set to `NULL`, which removes any existing static credentials associated with this location.

## Deleting a storage location

Delete a storage location with the `pgfs.delete_storage_location` function:

```sql
SELECT pgfs.delete_storage_location('my_storage');
```

This command removes the link to storage location named `my_storage` from the database. However the data from the storage location is not removed.

For more information on each of these functions, see [PGFS functions](https://www.enterprisedb.com/docs/pg_extensions/pgfs/reference/#functions).

## Storage provider types

For more information on each storage provider for specific configuration options and features, see:

- [Azure Blob Storage](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/azure/)
- [Google Cloud Storage](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/gcs/)
- [Local file system](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/local/)
- [S3-compatible storage](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/s3/)
- [SharePoint and OneDrive](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/sharepoint/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
