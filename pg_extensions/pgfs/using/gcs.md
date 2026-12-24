---
title: Using PGFS with Google Cloud Storage
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/gcs/
lastModified: 2026-12-22T13:23:26+01:00
---

# Using PGFS with Google Cloud Storage

PGFS supports Google Cloud Storage (GCS) using:

- **Static credentials**: The GCS service account keys are used as static credentials in the `auth` block. For more information, see [Static credentials](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#static-credentials).

- **Environment variables**: PGFS can be configured to inherit
  authentication credentials directly from the operating system environment where Postgres is running. This method is particularly effective for managed environments, such as Google Kubernetes Engine (GKE), where credentials can be injected into the container.

  When using this method, PGFS automatically searches for relevant
  environment keys to authorize the connection, allowing you to simplify your SQL commands by omitting the `credentials` parameter.

## Syntax

PGFS uses the `gs://` prefix to identify GCS buckets. Use the following structure to define a location for GCS:

```sql
SELECT pgfs.create_storage_location(
  'storage_location_name', 
  'gs://bucket_name',
   credentials => '{}');
```

The `credentials` argument is optional. If you choose to pass credentials manually using JSON instead of environment variables, the following options are supported for GCS:

| Option                           | Description                                         |
| -------------------------------- | --------------------------------------------------- |
| `google_application_credentials` | The file path to your application credentials JSON. |
| `google_service_account`         | The file path to your service account key file.     |
| `google_service_account_key`     | The service account key itself, as a JSON string.   |

The files that `google_application_credentials` and `google_service_account` name must exist and must be under `pgfs.secret_allowed_path_prefix`. See [Secret files](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#secret-files).

See the [Google Cloud documentation](https://cloud.google.com/iam/docs/keys-create-delete#creating) for more information on how to manage service account keys.

You can also set up these options via the equivalent environment variables to facilitate authentication in managed environments such as Google Kubernetes Engine.

## Examples

These examples show how to create a storage location for GCS:

### Static credentials: Private GCS bucket

Create a storage location for a private GCS bucket using a service account key file. A superuser first allows the directory that holds the file:

```sql
ALTER SYSTEM SET pgfs.secret_allowed_path_prefix = '/var/run/gcs';
SELECT pg_reload_conf();

SELECT pgfs.create_storage_location('edb_ai_example_images', 'gs://my-company-ai-images',
                                    credentials => '{"google_service_account": "/var/run/gcs/key.json"}'
       );
```

### Environment variables: GKE

PGFS can inherit credentials directly from the operating system environment where Postgres is running. For example:

- Set the variable at the OS level:

  ```bash
  export GOOGLE_APPLICATION_CREDENTIALS=/var/run/gcs.json
  ```

1. Create the storage location and omit the `credentials` parameter. PGFS automatically checks the relevant environment keys to authorize the connection:

   ```sql
   SELECT pgfs.create_storage_location(
      'edb_ai_example_images', 
      'gs://my-company-ai-images');
   ```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
