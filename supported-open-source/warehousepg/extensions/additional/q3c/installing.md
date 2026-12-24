---
title: Installing and upgrading whpg-q3c
description: Install, upgrade, and uninstall the whpg-q3c extension for WarehousePG.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/installing/
lastModified: 2026-12-14T15:57:02Z
---

# Installing and upgrading whpg-q3c

Install whpg-q3c on each host in your WarehousePG cluster, as it doesn't ship as part of the WarehousePG server package.

> **Note: Version availability**
>
> whpg-q3c is available starting with WarehousePG 7.3.0.

## Installing the package

Refer to [Downloading and installing an extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/#downloading-and-installing-an-extension) for installation instructions. The package name is `edb-whpg7-q3c`.

## Registering whpg-q3c

After you install the package on every host, create the extension in each database where you want to use it:

```sql
CREATE EXTENSION q3c;
```

## Verifying the installation

Confirm that `q3c` is registered in the database, and check the installed version:

```sql
\dx q3c
SELECT q3c_version();
```

## Upgrading whpg-q3c

First, upgrade the `whpg-q3c` package on every host. Refer to [Upgrading an extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/#upgrading-an-extension) for downloading and distributing the new package. The package name is `edb-whpg7-q3c`.

Then restart WarehousePG with `gpstop -ar`, or reconnect every session. Upgrading the package replaces the `q3c` library on disk, but sessions that already loaded the old library keep using it until they reconnect.

Next, update the extension in each database where you registered it, for example:

```sql
ALTER EXTENSION q3c UPDATE TO '2.0.6';
```

Patch releases don't always change the SQL objects. For example, no SQL objects changed between 2.0.3 and 2.0.6, and all changes are in the shared library.

### Rebuilding indexes on ppc64le

On x86\_64, you don't need to rebuild existing q3c indexes after you upgrade.

On ppc64le, rebuild all q3c indexes after you upgrade to 2.0.6. This release is built with `-ffp-contract=off`, which can change the value `q3c_ang2ipix()` returns for a point that lies exactly on a pixel boundary. Without a rebuild, queries can miss such rows.

```sql
REINDEX INDEX <q3c_index_name>;
```

## Uninstalling whpg-q3c

```sql
DROP EXTENSION q3c;
```

> **Warning**
>
> `DROP EXTENSION` fails if objects such as indexes depend on `q3c` functions. For example, an index created with `q3c_ang2ipix()` blocks the drop. Using `CASCADE` drops those indexes. Rebuild them if you re-register the extension.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
