---
title: Using PGFS with SharePoint and OneDrive
description: Connect PGFS to a SharePoint document library or a OneDrive through Microsoft Graph, signing in as an app or as a user with a device code.
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/using/sharepoint/
lastModified: 2026-12-22T13:23:26+01:00
---

# Using PGFS with SharePoint and OneDrive

PGFS provides support for reading and writing files in a SharePoint document library or a OneDrive through Microsoft Graph, using:

- **App sign-in**: PGFS signs in as a Microsoft Entra ID app with a client secret. App sign-in requires no user or browser and suits servers and background pipelines.

- **User sign-in**: PGFS signs in as a user with the OAuth device code flow, which requires no browser on the database server. User sign-in reaches only what the signed-in user can reach.

Use SharePoint storage to bring Word, PowerPoint, Excel, and Visio files that people already keep in Microsoft 365 into AIDB pipelines without copying the files to another store first. To parse the files in a pipeline, see [Reading Office documents from SharePoint](https://www.enterprisedb.com/docs/aidb/latest/external-data-sources/#reading-office-documents-from-sharepoint).

## Syntax

PGFS uses the `sharepoint://` prefix. The host and path of the URL are the folder to use inside the library. For example, `sharepoint://Reports/2025` is the `Reports/2025` folder, and `sharepoint://` is the root of the library. Use the following structure to define a SharePoint or OneDrive storage location:

```sql
SELECT pgfs.create_storage_location(
  'storage_location_name',
  'sharepoint://folder/path',
  options     => '{ }',
  credentials => '{ }');
```

- The `options` argument identifies the library and the app, and defines the connection behavior.

  | Option       | Description                                                                                                                                                                                                                                                        |
  | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `site_id`    | A site's default library, in the form `hostname,siteCollectionId,siteId`. Set either `site_id` or `drive_id`, not both. PGFS rejects a storage location that sets both. If you sign in as a user and set neither, the storage location is the user's own OneDrive. |
  | `drive_id`   | A specific library, in the form `b!...`. Use `drive_id` instead of `site_id` to choose a library other than a site's default. To find the ID, see [Setting up app sign-in](#setting-up-app-sign-in).                                                               |
  | `client_id`  | The application (client) ID of your Microsoft Entra ID app registration.                                                                                                                                                                                           |
  | `tenant`     | The directory (tenant) ID of your Microsoft Entra ID. Required for app sign-in, where `common` doesn't work. For user sign-in, the default is `common`.                                                                                                            |
  | `region`     | The Microsoft cloud to use: `global` (default), `us` (US Government), or `cn` (China).                                                                                                                                                                             |
  | `chunk_size` | The size of each piece of a large upload, as a multiple of 320 KiB. Default 10 MiB.                                                                                                                                                                                |
  | `list_chunk` | The number of items to request per page when listing a folder.                                                                                                                                                                                                     |
  | `timeout`    | The request timeout, in seconds.                                                                                                                                                                                                                                   |

- The `credentials` argument provides the authentication secret.

  | Option          | Description                                                                                                                                                                                  |
  | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `client_secret` | The client secret of the app registration. Use `client_secret` for app sign-in only. For user sign-in, omit `client_secret` and pass `'{}'`, because a public client must not send a secret. |

PGFS combines `options` and `credentials` before it uses them and doesn't check which argument holds which key. If the same key appears in both, PGFS uses the `credentials` value.

> **Note**
>
> Put `client_secret` in `credentials` to hide the secret from users who query the extension. Options such as `client_id`, `tenant`, and `site_id` are visible to anyone who can list storage locations.

## Choosing a sign-in method

Choose how PGFS signs in to SharePoint or OneDrive:

| Method       | Options and credentials                                                                                                                                                                                 | Notes                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App sign-in  | `client_id`, `tenant`, and `site_id` or `drive_id`, plus `client_secret` in `credentials`                                                                                                               | Needs Microsoft Graph application permissions with admin consent. Application permissions apply to every site where you grant access, so prefer `Sites.Selected` with a grant on a single site. |
| User sign-in | `client_id`, with empty `credentials`. Optionally `tenant`, which defaults to `common`, and `site_id` or `drive_id`. Without `site_id` and `drive_id`, the storage location is the user's own OneDrive. | Reaches only what the user can reach. PGFS stores the token that the sign-in produces.                                                                                                          |

To set up a sign-in method, follow the steps for the method you chose.

### Setting up app sign-in

To sign in as the app, register an app in Microsoft Entra ID, grant it access to SharePoint, then create the storage location. For the current Azure portal steps, see the Microsoft documentation on [registering an application](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) and [granting access to a specific site with `Sites.Selected`](https://learn.microsoft.com/en-us/graph/permissions-selected-overview).

In the Azure portal:

1. Register an app. Go to **Microsoft Entra ID > App registrations > New registration**. A single-tenant app is enough. Note the **Application (client) ID** and the **Directory (tenant) ID**. The tenant ID is required for app sign-in. `common` doesn't work.
2. Create a client secret. Under **Certificates & secrets**, create a secret and copy its value immediately. A client secret expires after 24 months at most. To replace it before it expires, see [Keeping secrets current](#keeping-secrets-current).
3. Grant Microsoft Graph application permissions. Under **API permissions > Add a permission > Microsoft Graph > Application permissions**, choose one of:

   - `Sites.Selected` (recommended). The app can reach only the sites you grant it in step 6.
   - `Files.ReadWrite.All`. The app can reach every site and library in the tenant.

   Then select **Grant admin consent**. This operation needs a Global Administrator or Privileged Role Administrator, so ask your Microsoft 365 administrator early.

In Microsoft Graph, for example from Graph Explorer:

4. Find the site ID with `GET https://graph.microsoft.com/v1.0/sites/<hostname>:/sites/<site name>`. The site ID looks like `contoso.sharepoint.com,<guid>,<guid>`.
5. Optional: to use a library other than the site's default, list the libraries with `GET https://graph.microsoft.com/v1.0/sites/<site id>/drives`. Use the library's `id` (`b!...`) as `drive_id` in step 7.
6. If you chose `Sites.Selected`, grant the app access to the site. Have an administrator call Microsoft Graph with a token that has `Sites.FullControl.All`:

   ```http
   POST https://graph.microsoft.com/v1.0/sites/<site id>/permissions

   {"roles": ["read"],
    "grantedToIdentities": [{"application": {"id": "<app id>", "displayName": "<app name>"}}]}
   ```

   Use `"write"` instead of `"read"` if you also write files through the storage location. AIDB pipelines only read, so `read` is enough to ingest files.

At the Postgres prompt:

7. Create the storage location. Replace each placeholder with the value from the earlier step:

   | Placeholder       | Where the value comes from                                                    |
   | ----------------- | ----------------------------------------------------------------------------- |
   | `<tenant id>`     | The **Directory (tenant) ID** from step 1                                     |
   | `<app id>`        | The **Application (client) ID** from step 1                                   |
   | `<client secret>` | The secret value from step 2                                                  |
   | `<site id>`       | The site ID from step 4                                                       |
   | `<folder>`        | The folder to use inside the library. Omit it to use the root of the library. |

   ```sql
   SELECT pgfs.create_storage_location(
       '<storage location name>',
       'sharepoint://<folder>',
       options     => '{"tenant": "<tenant id>", "client_id": "<app id>", "site_id": "<site id>"}',
       credentials => '{"client_secret": "<client secret>"}'
   );
   ```

   To use a library other than the site's default, replace `site_id` with `"drive_id": "<drive id>"`, using the library ID from step 5.

### Setting up user sign-in

To sign in as a user, register an app in Microsoft Entra ID, then run the OAuth device code flow from SQL. For the current Azure portal steps, see the Microsoft documentation on [registering an application](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) and the [Microsoft Graph permissions reference](https://learn.microsoft.com/en-us/graph/permissions-reference). Before you start, review the requirements:

- Only the owner of the storage location, a member of the owning role who inherits the role's privileges, or a superuser can sign in for the storage location.
- The storage location needs a user mapping to hold the token, so the example passes `credentials => '{}'`. That creates the mapping for the user who creates the storage location, who is also its owner. It isn't a `PUBLIC` mapping. PGFS stores the token in the owner's mapping, or in the `PUBLIC` mapping if the owner has no mapping of their own. If neither mapping exists, the sign-in returns an error.

> **Warning**
>
> If the owner has no mapping and PGFS stores the token in the `PUBLIC` mapping, every user who can use the storage location and has no mapping of their own reads files as the person who signed in. To keep the token private to the owner, make sure the owner has a user mapping before you sign in.

In the Azure portal:

1. Register an app in Microsoft Entra ID and turn on **Allow public client flows**. Note the **Application (client) ID** and the **Directory (tenant) ID**.
2. Give the app the delegated Microsoft Graph permissions `Files.ReadWrite.All`, `Sites.ReadWrite.All`, and `offline_access`.

At the Postgres prompt:

3. Create the storage location with the app's `client_id` and `tenant`. Omit `client_secret`, since a public client must not send one, and pass an empty `credentials` object. Replace each placeholder with the value from the earlier step:

   | Placeholder   | Where the value comes from                                                                                                                  |
   | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
   | `<app id>`    | The **Application (client) ID** from step 1                                                                                                 |
   | `<tenant id>` | The **Directory (tenant) ID** from step 1                                                                                                   |
   | `<site id>`   | The ID of the site, found as in step 4 of [Setting up app sign-in](#setting-up-app-sign-in). Omit `site_id` to use the user's own OneDrive. |

   ```sql
   SELECT pgfs.create_storage_location(
       '<storage location name>',
       'sharepoint://',
       options     => '{"client_id": "<app id>", "tenant": "<tenant id>", "site_id": "<site id>"}',
       credentials => '{}'
   );
   ```

4. Start the sign-in. The function returns a verification URL and a `user_code` that you use in the next step:

   ```sql
   SELECT * FROM pgfs.oauth_device_start('<storage location name>');
   ```

   ```output title="Output"
    user_code |          verification_url          | ...
   -----------+------------------------------------+-----
    ABCD-EFGH | https://login.microsoft.com/device | ...
   ```

5. On any device, open the verification URL, enter the value of `user_code`, and sign in.

6. Back at the Postgres prompt, wait for the sign-in to finish. Run this command as its own statement, after the call in step 4 has committed. Don't put both calls in one transaction, because the poll can't see a sign-in that hasn't committed:

   ```sql
   SELECT pgfs.oauth_device_poll('<storage location name>', wait_seconds => 120);
   ```

   ```output title="Output"
    oauth_device_poll
   -------------------
    authorized
   ```

Once the poll returns `authorized`, the storage location works. The token is masked by `pgfs.list_storage_locations()`.

- If the code expires or is declined, run `pgfs.oauth_device_start()` again.
- The refresh token lasts 90 days. PGFS keeps a renewed refresh token in memory only and doesn't write it back to the storage location. When Postgres restarts, or a new database session uses the storage location, PGFS uses the token saved when you signed in, so sign in again after 90 days, or sooner if Microsoft has revoked the older token. See [Keeping secrets current](#keeping-secrets-current).

See [`pgfs.oauth_device_start()`](https://www.enterprisedb.com/docs/pg_extensions/pgfs/reference/#pgfsoauth_device_start) and [`pgfs.oauth_device_poll()`](https://www.enterprisedb.com/docs/pg_extensions/pgfs/reference/#pgfsoauth_device_poll) for the full result columns and values.

## Keeping secrets current

Replace credentials before they expire:

- **App sign-in**: create a new client secret in the Azure portal, then run `pgfs.update_storage_location()` with the new `client_secret` in `credentials` before the old secret expires.
- **User sign-in**: repeat the sign-in. Run `pgfs.oauth_device_start()` and `pgfs.oauth_device_poll()` again after 90 days, or sooner if Microsoft has revoked the token.

## Behavior and limits

Keep the following behavior and limits in mind when you read and write files:

- Files over 4 MiB are uploaded in pieces. An interrupted upload resumes from where the server stopped.
- SharePoint doesn't support copying or renaming files or folders.
- SharePoint doesn't allow `"`, `*`, `:`, `<`, `>`, `?`, `\`, or `|` in names, and refuses control characters and a trailing dot or space. PGFS refuses these names with an error.
- Names are case-insensitive.
- Folder-only entries, shortcuts, and OneNote notebooks are skipped when listing.
- Throttled requests and temporary server errors are retried automatically.

## Allowing network access for SharePoint

If you restrict outbound traffic with the [egress allowlist](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#network-egress), add every host PGFS contacts for the storage location. The hosts depend on `region`:

| Region   | Microsoft Graph host              | Sign-in host                |
| -------- | --------------------------------- | --------------------------- |
| `global` | `graph.microsoft.com`             | `login.microsoftonline.com` |
| `us`     | `graph.microsoft.us`              | `login.microsoftonline.us`  |
| `cn`     | `microsoftgraph.chinacloudapi.cn` | `login.chinacloudapi.cn`    |

Microsoft Graph answers file reads with a redirect to a short-lived download URL on another host, and large uploads go to an upload URL on another host. PGFS checks those hosts against the allowlist too, so your allowlist must include the hosts Microsoft returns for your tenant. PGFS never sends the access token to those hosts.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
