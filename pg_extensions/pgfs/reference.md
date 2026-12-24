---
title: Reference
description: Reference for the PGFS schema and the functions that create, manage, and sign in to storage locations.
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/reference/
lastModified: 2026-12-22T13:23:26+01:00
---

# Reference

When you create the PGFS extension, the system automatically initializes a dedicated environment within your database to manage external files.

## pgfs schema

To keep your database organized and avoid naming conflicts with your existing data, PGFS keeps all internal objects, such as tables, views, and functions, in a dedicated `pgfs` schema.

### Catalog tables

The extension creates internal catalog tables that can help track your storage locations. These tables store:

- **Endpoint URLs**: The location of the storage. For example, AWS S3, Google Cloud Storage (GCS), or Azure Blob Storage.

- **Authentication configuration**: References to static credentials or the keys of IAM roles needed to access the data.

- **Path mapping**: Definitions of which virtual paths in Postgres map to which physical paths in the cloud.

### Integration points for Pipelines

PGFS is a dependency for AI Accelerator Pipelines. It creates the hooks necessary for:

- **Volumes**: Virtual storage abstractions that Pipelines use as data sources.

- **Format handlers**: The logic required to identify and process different data formats like `Text` or `Image` stored in the cloud.

### Functions

PGFS provides these functions in the `pgfs` schema to create, manage, and view the storage locations:

| Function name                                     | Return type | Description                                                                                                                  |
| ------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pgfs.create_storage_location`                    | TEXT        | Creates a foreign server and user mapping for cloud storage using a URL, options, and credentials or to a local file system. |
| `pgfs.create_foreign_table`                       | TEXT        | Creates a foreign table with a standard schema (`key`, `size`, `last_modified`, `body`) on a specified server.               |
| `pgfs.create_storage_location_with_foreign_table` | TEXT        | Creates a storage location in the database and associates it with a foreign table.                                           |
| `pgfs.delete_storage_location`                    | VOID        | Removes the foreign server and user mapping for a storage location.                                                          |
| `pgfs.get_default_storage_location`               | TABLE       | Retrieves details of the default storage location.                                                                           |
| `pgfs.get_storage_location`                       | TABLE       | Retrieves details for a specific storage location by name.                                                                   |
| `pgfs.list_storage_locations`                     | TABLE       | Returns a list of all PGFS storage locations including their URLs, IDs, options, and credential names.                       |
| `pgfs.oauth_device_start`                         | TABLE       | Starts a device code sign-in for a `sharepoint://` storage location and returns the code the user enters.                    |
| `pgfs.oauth_device_poll`                          | TEXT        | Checks whether the user finished a device code sign-in, and stores the token when the user finishes.                         |
| `pgfs.set_default_storage_location`               | TEXT        | Updates the `pgfs.config` table to set a global default storage location.                                                    |
| `pgfs.update_storage_location`                    | TEXT        | Replaces an existing storage location with new configuration details.                                                        |

#### pgfs.create\_storage\_location

Creates a storage location in the database using the following parameters:

| Parameter     | Type | Default | Description                                                                                                                                                                           |
| ------------- | ---- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | TEXT | None    | Name for storage location.                                                                                                                                                            |
| `url`         | TEXT | None    | URL for this storage location in the `prefix://path` format. The prefix can be `s3:`, `s3a:`, `gs:`, `az:`, `adl:`, `azure:`, `abfs:`, `abfss:`, `https:`, `file:`, or `sharepoint:`. |
| `options`     | JSON | Null    | Options for the storage location (optional).                                                                                                                                          |
| `credentials` | JSON | Null    | Credentials for the storage location (optional).                                                                                                                                      |

The `options` and `credentials` parameters values vary by storage providers. For more information, see [Storage specific provider](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/) section.

The caller must be a superuser or have `USAGE` on the `pgfs_fdw` foreign data wrapper. Otherwise, the function raises an `insufficient_privilege` error. See [Granting the right to create storage locations](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#granting-the-right-to-create-storage-locations).

The function always creates a new storage location. If a storage location with that name exists, whoever owns it, the function raises a `duplicate_object` error that names the owner. To change a storage location you own, use `pgfs.update_storage_location`.

#### pgfs.create\_foreign\_table

Creates a foreign table in the database using following parameters:

| Parameter     | Type | Default | Description                             |
| ------------- | ---- | ------- | --------------------------------------- |
| `table_name`  | TEXT | None    | The name of the table to create.        |
| `server_name` | TEXT | None    | The storage location server to link to. |

#### pgfs.create\_storage\_location\_with\_foreign\_table

Creates a storage location in the database and associates it with a foreign table using following parameters:

| Parameter               | Type | Default | Description                                                                                                                                                                           |
| ----------------------- | ---- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storage_location_name` | TEXT | None    | Name for storage location and the table prefix.                                                                                                                                       |
| `url`                   | TEXT | None    | URL for this storage location in the `prefix://path` format. The prefix can be `s3:`, `s3a:`, `gs:`, `az:`, `adl:`, `azure:`, `abfs:`, `abfss:`, `https:`, `file:`, or `sharepoint:`. |
| `options`               | JSON | Null    | Connection parameters for the storage location  (optional).                                                                                                                           |
| `credentials`           | JSON | Null    | Authentication parameters for the storage location (optional).                                                                                                                        |

The `options` and `credentials` parameters values vary by storage providers. For more information, see [Storage specific provider](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/) section.

#### pgfs.delete\_storage\_location

Deletes a storage location from the database using the following parameter:

| Parameter               | Type | Default | Description                         |
| ----------------------- | ---- | ------- | ----------------------------------- |
| `storage_location_name` | TEXT | None    | Name of storage location to delete. |

#### pgfs.get\_default\_storage\_location

Returns the default storage location.

| Column                     | Type | Description                                          |
| -------------------------- | ---- | ---------------------------------------------------- |
| `default_storage_location` | TEXT | Returns the details of the default storage location. |

#### pgfs.get\_storage\_location

Returns information about a storage location using the following parameter:

| Parameter               | Type | Default | Description                   |
| ----------------------- | ---- | ------- | ----------------------------- |
| `storage_location_name` | TEXT | None    | Name of the storage location. |

It returns the following values:

| Column        | Type | Description                                                                                                                                                                           |
| ------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | TEXT | Name for storage location.                                                                                                                                                            |
| `url`         | TEXT | URL for this storage location in the `prefix://path` format. The prefix can be `s3:`, `s3a:`, `gs:`, `az:`, `adl:`, `azure:`, `abfs:`, `abfss:`, `https:`, `file:`, or `sharepoint:`. |
| `options`     | JSON | Options used to connect the given storage location.                                                                                                                                   |
| `credentials` | JSON | Credentials used to connect the given storage location.                                                                                                                               |

#### pgfs.list\_storage\_locations

Lists all storage locations in the database with the following values:

| Column        | Type | Description                                                                                                                                                                                                                                              |
| ------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | TEXT | Name for storage location.                                                                                                                                                                                                                               |
| `url`         | TEXT | URL for this storage location in the `prefix://path` format. The prefix can be `s3:`, `s3a:`, `gs:`, `az:`, `adl:`, `azure:`, `abfs:`, `abfss:`, `https:`, `file:`, or `sharepoint:`.                                                                    |
| `options`     | JSON | Options used for the storage location.                                                                                                                                                                                                                   |
| `credentials` | JSON | The names of the credentials configured for the storage location. PGFS replaces each value with `<redacted>`, except the value of `credentials_env`, which is the name of an environment variable. Use `pgfs.get_storage_location()` to read the values. |

Credentials come from the calling user's own user mapping, or from the `PUBLIC` mapping if the user has none.

#### pgfs.oauth\_device\_start

Starts a user sign-in to a `sharepoint://` storage location using the OAuth device code flow. Only the owner of the storage location, a member of the owning role who inherits the role's privileges, or a superuser can run the function. The storage location must have a `client_id` and no `client_secret`. See [Using PGFS with SharePoint and OneDrive](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/sharepoint/).

| Parameter               | Type | Default | Description                   |
| ----------------------- | ---- | ------- | ----------------------------- |
| `storage_location_name` | TEXT | None    | Name of the storage location. |

The function returns the following values:

| Column                      | Type | Description                                                               |
| --------------------------- | ---- | ------------------------------------------------------------------------- |
| `user_code`                 | TEXT | The code the user enters at the verification URL.                         |
| `verification_url`          | TEXT | The URL the user opens, on any device, to enter the code and sign in.     |
| `verification_url_complete` | TEXT | The verification URL with the code included, when Microsoft provides one. |
| `expires_in`                | INT  | The number of seconds before the code expires.                            |
| `interval`                  | INT  | The number of seconds to wait between polls.                              |

#### pgfs.oauth\_device\_poll

Completes a sign-in that `pgfs.oauth_device_start()` began. When the user has signed in, the function stores the token in the user mapping of the storage location's owner, or in the `PUBLIC` mapping if the owner has no mapping of their own. If neither mapping exists, the function returns an error. Only the owner of the storage location, a member of the owning role who inherits the role's privileges, or a superuser can run the function. Run the poll in a separate transaction from `pgfs.oauth_device_start()`, after that call has committed.

| Parameter               | Type | Default | Description                                                                                                                                                                                         |
| ----------------------- | ---- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storage_location_name` | TEXT | None    | Name of the storage location.                                                                                                                                                                       |
| `wait_seconds`          | INT  | 0       | How long to keep checking before returning, up to a maximum of `900`. With `0`, it checks once. PGFS never asks Microsoft more often than the `interval` that `pgfs.oauth_device_start()` returned. |

The function returns one of the following values as TEXT:

| Value        | Meaning                                                                    |
| ------------ | -------------------------------------------------------------------------- |
| `pending`    | The user hasn't finished signing in yet.                                   |
| `slow_down`  | Microsoft asks you to poll less often. Wait longer between polls.          |
| `authorized` | The user signed in. PGFS stores the token, and the storage location works. |
| `declined`   | The user declined the sign-in. Start again.                                |
| `expired`    | The code expired. Start again.                                             |

#### pgfs.set\_default\_storage\_location

Sets the default storage location using the following parameter:

| Parameter               | Type | Default | Description                                 |
| ----------------------- | ---- | ------- | ------------------------------------------- |
| `storage_location_name` | TEXT | None    | The name of the location to set as default. |

#### pgfs.update\_storage\_location

Updates a storage location in the database using the following parameters:

| Parameter     | Type | Default | Description                                 |
| ------------- | ---- | ------- | ------------------------------------------- |
| `name`        | TEXT | None    | The name of the storage location to update. |
| `url`         | TEXT | None    | The new endpoint URL.                       |
| `options`     | JSON | Null    | New connection parameters with new values.  |
| `credentials` | JSON | Null    | New authentication parameters.              |

The function deletes the storage location and creates it again. Deleting drops the location with `CASCADE`, so foreign tables on it and grants on it are removed and must be created again. You must own the storage location.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
