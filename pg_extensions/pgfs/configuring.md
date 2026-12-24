---
title: Configuring PGFS
description: Install the PGFS extension, configure storage locations and credentials for each provider, and restrict network access.
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/
lastModified: 2026-12-22T13:23:26+01:00
---

# Configuring PGFS

To configure PGFS, install the extension using the `CREATE EXTENSION` command:

```sql
CREATE EXTENSION pgfs;
```

You can check whether the extension was installed by running the `\dx` command in `psql`:

```sql
\dx
```

```output title="Output"
                                     List of installed extensions
       Name       | Version |   Schema   |                        Description
------------------+---------+------------+------------------------------------------------------------
 pgfs             | 4.0.0   | pgfs       | pgfs: enables access to filesystem-like storage locations
```

In addition to the PGFS extension listed in the output, other extensions are typically listed as well.

Once the PGFS extension is created, a `pgfs` schema, functions, metadata catalog tables, and integration points for pipelines are created in the `pgfs` schema. For more information, see [Reference](https://www.enterprisedb.com/docs/pg_extensions/pgfs/reference/).

## Granting the right to create storage locations

Only superusers and roles with `USAGE` on the `pgfs_fdw` foreign data wrapper can create storage locations. No role has this privilege after you create the extension. Grant it to each role that creates storage locations:

```sql
GRANT USAGE ON FOREIGN DATA WRAPPER pgfs_fdw TO storage_admin;
```

A storage location's options can make the server read secret files, environment variables, or its own cloud identity, and send the result to a host that the location names. Grant this privilege only to roles that you trust with the server:

- Never grant `USAGE` on `pgfs_fdw` to `PUBLIC`.
- A role granted `USAGE ... WITH GRANT OPTION` can pass the privilege on to any other role.
- To manage these roles as a group, create a role without login, grant it `USAGE` on `pgfs_fdw`, and grant that role to the others. PGFS doesn't create such a role. `pg_dump` keeps the grant on `pgfs_fdw`, but not role memberships.

```sql
CREATE ROLE pgfs_location_admins NOLOGIN;
GRANT USAGE ON FOREIGN DATA WRAPPER pgfs_fdw TO pgfs_location_admins;
GRANT pgfs_location_admins TO alice, bob;
```

A storage location works only while its owner is a superuser or has `USAGE` on `pgfs_fdw`. PGFS checks this each time the location is used, so revoking the privilege from the owner disables the owner's storage locations. To change the owner with `ALTER SERVER ... OWNER TO`, the new owner needs the privilege too.

### Letting other roles use a storage location

Other roles don't need `USAGE` on `pgfs_fdw` to use a storage location. The owner grants `USAGE` on the location to the roles that create foreign tables or AIDB volumes on it:

```sql
GRANT USAGE ON FOREIGN SERVER my_storage TO analyst;
```

Querying a foreign table needs only privileges on that table.

A role with `USAGE` on a storage location can create its own user mapping for it, to use its own credentials. If the role has no `USAGE` on `pgfs_fdw`, its user mapping can hold only credentials:

| Provider   | Options allowed in the user mapping                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| S3         | `access_key_id`, `secret_access_key`, `session_token`                                                   |
| Azure      | `account_key`, a SAS key or token, a bearer token, and `client_id` with `client_secret` and `tenant_id` |
| GCS        | `google_service_account_key`, a bearer token, `gcs.oauth2.token`                                        |
| SharePoint | `client_secret`, `token`                                                                                |

PGFS refuses any other option in such a user mapping, including endpoints, URLs, proxies, file options, and `credentials_env`, with a `permission denied` error that names the option. It also refuses:

- An Azure `client_id` or `tenant_id`, unless the user mapping also has a `client_secret`, a tenant ID is set in the user mapping or on the location, and the location sets no federated token file and no credential type other than `client_secret`.
- A GCS `google_service_account_key` that sets `gcs_base_url` or `disable_oauth`, or that isn't a JSON object.

## Authentication

PGFS provides a seamless authentication framework for connecting to various object storage providers. The system adapts its security protocols based on the visibility and requirements of your target data.

PGFS distinguishes between private and public storage to optimize for both security and performance:

- **Private buckets**: Standard for sensitive or production-grade data, they require explicit authorization. The PGFS engine manages secure access by signing every request using IAM roles, environment variables, or static keys to ensure data integrity and restricted access.
- **Public buckets**: Designed for open-access scenarios like hosting benchmark datasets or public research repositories, these buckets skip the signing process entirely, allowing for unauthenticated, high-speed read access.

Authentication in PGFS is handled directly within the configuration settings for each storage location. This ensures that credentials remain mapped to the specific backend and simplifies multi-cloud or multi-account configurations.

PGFS supports the following methods for authorizing access to your object storage:

| Method                                | Supported providers  | Description                                                                                                         |
| ------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Static credentials                    | S3, Azure, GCS       | Stores keys directly in the `auth` block.                                                                           |
| IAM roles                             | AWS S3               | It uses host-level permissions only, and keys are not required for configuration.                                   |
| Environment variables                 | GCS                  | Credentials read dynamically from the environment variables.                                                        |
| Managed identities                    | Azure                | Uses client credentials for Microsoft Entra ID auth.                                                                |
| Microsoft Entra ID app or device code | SharePoint, OneDrive | Signs in through Microsoft Graph as a Microsoft Entra ID app with a client secret, or as a user with a device code. |
| System permissions                    | Local                | Managed via OS-level folder permissions, no `auth` block.                                                           |

We recommend using IAM roles or environment variables wherever possible. These methods avoid persisting sensitive secrets in your database.

If you must use static credentials, ensure the `auth` block is nested inside your specific provider settings to allow the driver to initialize correctly.

### Static credentials

Static credentials allow you to embed security keys directly within a storage location definition. When you pass these secrets as the `credentials` parameter in `pgfs.create_storage_location`, PGFS stores them as a Postgres user mapping for the role that creates the location. The location's options decide where these credentials are sent, so never add credentials to a storage location that another role owns.

While this method is highly convenient for testing and development, always ensure you manage these sensitive keys according to your organization's security policies.

PGFS uses the `protocol://` prefix to identify storage providers (`s3:`, `s3a:`, `gs:`, `az:`, `adl:`, `azure:`, `abfs:`, `abfss:`, `https:`, `file:`, or `sharepoint:`). Use the following structure to define a location with static credentials:

```sql
SELECT pgfs.create_storage_location(
    'storage_location_name',
    's3://bucket_name',
    options => '{ }',
    credentials => '{ }'
);
```

The parameters required for static authentication vary by storage provider. For the storage provider specific syntax and usage see:

- [AWS S3/non-AWS S3-compatible](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/s3/)
- [Google Cloud Storage (GCS)](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/gcs/)
- [Azure](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/azure/)
- [SharePoint and OneDrive](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/sharepoint/)

## Secret files

Some options name a file that PGFS reads a secret from and sends to a token endpoint:

- `aws_web_identity_token_file`
- `aws_container_authorization_token_file`
- `azure_federated_token_file`
- `google_service_account`
- `google_application_credentials`

The file must exist, and the option must give its absolute path under one of the prefixes in `pgfs.secret_allowed_path_prefix`. PGFS checks this each time the location is used, after it resolves symbolic links and `credentials_env`. The error names the option, the file, and the setting.

| Parameter                         | Type   | Default | Description                                                                                                                                                                                                                |
| --------------------------------- | ------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pgfs.secret_allowed_path_prefix` | string | unset   | Colon-separated list of path prefixes that secret file options can name. When unset or empty, PGFS uses `pgfs.allowed_local_fs_paths`, which defaults to `/tmp/pgfs`. `/` allows any file. Only a superuser can change it. |

PGFS reads the file again when it refreshes a token, so make the allowed directories writable only by trusted users. The files of `file://` storage locations are governed by `pgfs.allowed_local_fs_paths` alone. See [Using PGFS with local file storage](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/local/).

For example, to allow the token files that Kubernetes projects for Azure workload identity and Amazon EKS:

```sql
ALTER SYSTEM SET pgfs.secret_allowed_path_prefix = '/var/run/secrets/azure/tokens:/var/run/secrets/eks.amazonaws.com/serviceaccount';
SELECT pg_reload_conf();
```

Workload identity that you configure only through the server's environment variables doesn't need this setting.

## Network egress

PGFS supports an optional outbound egress allowlist that restricts which hosts the extension is allowed to reach (for example, S3, Azure Blob, GCS, or Microsoft Graph endpoints). When unset, no restriction is applied and PGFS can reach any host.

| Parameter               | Type   | Default | Description                                                                                                                                                                                             |
| ----------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pgfs.egress_allowlist` | string | unset   | Comma-separated list of hosts and CIDR ranges that PGFS is allowed to reach. When set, any outbound request to a destination not on the list is rejected before the connection is made.                 |
| `edb.egress_allowlist`  | string | unset   | Shared fallback allowlist used by all EDB extensions when the per-extension `pgfs.egress_allowlist` is not set. Useful when PGFS and other EDB extensions (such as AIDB) share the same network policy. |

### Entry format

Each comma-separated entry is one of:

| Form               | Matches                                                                       |
| ------------------ | ----------------------------------------------------------------------------- |
| `host.example.com` | Exact hostname match (case-insensitive).                                      |
| `.example.com`     | Any subdomain of `example.com` (does not match `example.com` itself).         |
| `203.0.113.10`     | Exact IPv4 or IPv6 literal in the destination URL.                            |
| `203.0.113.0/24`   | IPv4 CIDR range; matches IP literals in that range. Does not match hostnames. |
| `2001:db8::/32`    | IPv6 CIDR range.                                                              |

Whitespace around entries is ignored. CIDR entries are checked only against IP literals — hostnames are not resolved for matching. Redirects are re-checked against the same allowlist.

### Checked hosts

Besides the storage host, PGFS checks the following hosts against the allowlist. For S3, Azure, and GCS, PGFS checks the hosts of these options when a location sets them:

| Provider   | Hosts checked                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S3         | `endpoint_url_sts`, `metadata_endpoint`, `container_credentials_full_uri`, `proxy_url`                                                                                                                                                                                   |
| Azure      | `authority_host`, `msi_endpoint`, `fabric_token_service_url`, `proxy_url`                                                                                                                                                                                                |
| GCS        | `google_base_url`, `proxy_url`, and `gcs_base_url` in a service account key, whether inline or in a file                                                                                                                                                                 |
| SharePoint | The Microsoft Graph host, the sign-in host, and the download and upload hosts that Microsoft Graph returns. See [Allowing network access for SharePoint](https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/sharepoint/#allowing-network-access-for-sharepoint). |

When PGFS refuses the host of an option, the error names the option but not its value. For S3, Azure, and GCS, PGFS doesn't check the hosts that the cloud SDKs use by default.

For Azure, PGFS checks the Blob Storage host that it connects to, such as `<account>.blob.core.windows.net` or `<account>.blob.fabric.microsoft.com`, also for `abfss://...dfs.core.windows.net` URLs. An allowlist for Azure must list the `.blob.` host, for example `.blob.core.windows.net`.

### Resolution order

For each outbound request, PGFS checks `pgfs.egress_allowlist` first. If it isn't set, PGFS falls back to `edb.egress_allowlist`. If neither is set, no check is applied.

### Example

`pgfs.egress_allowlist` takes effect when the server reloads its configuration, so you can't change it with `SET`. Allow only `s3.amazonaws.com` and its subdomains:

```sql
ALTER SYSTEM SET pgfs.egress_allowlist = 's3.amazonaws.com,.s3.amazonaws.com';
SELECT pg_reload_conf();

SELECT pgfs.create_storage_location_with_foreign_table(
    'my_s3',
    's3://my-bucket',
    options     => '{"endpoint": "http://forbidden.example.test:9000"}',
    credentials => '{"access_key_id": "x", "secret_access_key": "x"}'
);

-- Reads against the storage location are rejected because the endpoint
-- host is not on the allowlist.
SELECT key FROM my_s3 LIMIT 1;
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
