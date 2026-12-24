---
title: Using PGFS with local file storage
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/local/
lastModified: 2026-12-22T13:23:26+01:00
---

# Using PGFS with local file storage

PGFS supports the server's local native file system. Access is governed by the OS permissions of the Postgres process.

## Configuring local file system access

You can manage how the PGFS interacts with your local data with the `pgfs.allowed_local_fs_paths` configuration setting.

By default, PGFS is only able to access files in `/tmp/pgfs` of the local filesystem. This setting is a security measure to prevent the extension from accessing files it shouldn't.

To allow PGFS to access files in other locations, add those locations to the
`pgfs.allowed_local_fs_paths` GUC. This parameter accepts a colon-separated list of file system paths that PGFS is allowed to access.

| Possible values          | Description                                                                      |
| ------------------------ | -------------------------------------------------------------------------------- |
| `'/tmp/pgfs'`            | The default location for PGFS to access files.                                   |
| `'/tmp/pgfs:/tmp/other'` | PGFS is able to access files in both `/tmp/pgfs` and `/tmp/other`.               |
| `'/'`                    | PGFS is able to access all files on the system. This setting is not recommended. |
| `''`                     | PGFS is not able to access any local files.                                      |

Only a superuser can change the setting. For example, to allow PGFS to access files in `/tmp/pgfs` and `/tmp/other`:

```sql
ALTER SYSTEM SET pgfs.allowed_local_fs_paths = '/tmp/pgfs:/tmp/other';
SELECT pg_reload_conf();
```

When `pgfs.secret_allowed_path_prefix` isn't set, this setting also limits the token and key files that storage locations can read. See [Secret files](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#secret-files).

## Configuring local storage

To register a local directory as a storage backend, use the `file:` prefix in the URL. This tells PGFS to interact with the server's native filesystem. Note that the PostgreSQL process must have the necessary OS-level read/write permissions for the specified path.

### Syntax

```sql
SELECT pgfs.create_storage_location(
    'storage_location_name',
    'file:///path_to_directory',
    '{"create_dir": true | false}' --optional: default is false
);
```

- Paths must always be absolute. For example, start at the root directory `/`. Together with the protocol prefix `file://`, your path has three slashes as in the example below.

- Any local path that you want to access must be listed in the `pgfs.allowed_local_fs_paths` configuration setting.

- Make sure to end your path with a `/` as in the examples below. This is required for path concatenation and validation with AIDB volumes.

### Examples

This example shows how to create a storage location with local file system storage:

```sql
SELECT pgfs.create_storage_location(
    'local_images',
    'file:///var/lib/edb/pipelines/images/'
       );
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
