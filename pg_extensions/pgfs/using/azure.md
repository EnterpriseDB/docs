---
title: Using PGFS with Azure
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/azure/
lastModified: 2026-12-22T13:23:26+01:00
---

# Using PGFS with Azure

PGFS provides support for Azure Blob Storage and Azure Data Lake Storage Gen2 (ADLS Gen2) using:

- **Static credentials**: PGFS uses Azure's shared access key as static credentials. For more information, see [Static credentials](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#static-credentials).

- **Managed identities**: PGFS supports Microsoft Entra ID (formerly Azure AD), the Azure-native identity feature that allows Azure services to authenticate to other Azure services without storing credentials in code. The applications request short-lived access tokens dynamically.

## Syntax

PGFS uses the `protocol://path` to point to a location in object storage. For Azure:

```sql
SELECT pgfs.create_storage_location(
               'storage_location_name',
               'prefix://bucket_name',
               options => '{}',
               credentials => '{}'
       );
```

- Where `prefix` identifies the Azure resources:

| Resource Type          | Supported Prefixes / Formats                                                                                                                       |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Standard Blob Storage  | `az://`, `adl://`, `azure://`                                                                                                                      |
| Filesystem (ADLS Gen2) | `abfs://`, `abfss://`                                                                                                                              |
| Direct HTTPS Endpoint  | `https://<account>.blob.core.windows.net`,<br/>`https://<account>.blob.core.windows.net/<container>`,<br/>`https://<account>.dfs.core.windows.net` |

- The `options` argument (JSON) defines the connection behavior for Azure.

  | Option           | Description                                                                                           |
  | ---------------- | ----------------------------------------------------------------------------------------------------- |
  | `account_name`   | The name of your Azure storage account.                                                               |
  | `container_name` | The name of the container within the storage account. Use it when the URL doesn't name the container. |

- The `credentials` argument (JSON) provides the authentication secrets.

  - For shared access key:

    | Option        | Description                                                   |
    | ------------- | ------------------------------------------------------------- |
    | `account_key` | The primary secret key used for shared access authentication. |

  - For client credentials:

    | Option          | Description                                                  |
    | --------------- | ------------------------------------------------------------ |
    | `client_id`     | The unique ID assigned to your app registration in Entra ID. |
    | `client_secret` | The secret key generated for your Azure app registration.    |
    | `tenant_id`     | The ID of your Microsoft Entra tenant.                       |

  - For workload identity, set `azure_federated_token_file` to the token file that your platform provides. The file must exist and must be under `pgfs.secret_allowed_path_prefix`. See [Secret files](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#secret-files).

## Examples

These examples show how to use PGFS for Azure Blob Storage and Azure Data Lake Storage Gen2 (ADLS Gen2).

### Static credentials (shared access key)

The simplest method for connecting to an Azure storage account. You provide the account name and one of the two access keys found in the Azure portal.

Create a storage location in Azure Blob storage using a shared access key credential:

```sql
SELECT pgfs.create_storage_location('edb_ai_example_images', 'az://ai-images',
    options     => '{"account_name": "edb-account"}',
    credentials => '{"account_key": "<your azure storage key>"}'
);
```

### Managed identities

For enterprise environments, you can use a service principal. This method is more secure than shared keys and allows for granular role-based access control.

Create a storage location in Azure Blob storage using client credentials:

```sql
SELECT pgfs.create_storage_location('edb_ai_example_images', 'az://ai-images',
    options     => '{"account_name": "edb-account"}',
    credentials => '{
        "client_id": "<your azure clientID>",
        "client_secret": "<your azure client secret>",
        "tenant_id": "<your azure tenantID>"
    }'
);
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
