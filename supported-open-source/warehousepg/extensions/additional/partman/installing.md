---
title: Installing and upgrading whpg-partman
description: Install, upgrade, and uninstall the whpg-partman extension for WarehousePG.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/installing/
lastModified: 2026-12-15T16:36:59Z
---

# Installing and upgrading whpg-partman

Install whpg-partman on each host in your WarehousePG cluster, as it doesn't ship as part of the WarehousePG server package.

> **Note: Version availability**
>
> whpg-partman is available starting with WarehousePG 7.5.0.

## Installing the package

Refer to [Downloading and installing an extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/#downloading-and-installing-an-extension) for installation instructions. The package name is `edb-whpg7-pg_partman`.

## Registering whpg-partman

After you install whpg-partman on every host, create the extension in a dedicated schema in each database where you want to use it:

```sql
CREATE SCHEMA partman;
CREATE EXTENSION pg_partman SCHEMA partman;
```

## Verifying the installation

Confirm that `pg_partman` is registered in the database, and check the installed version:

```sql
\dx pg_partman
```

## Upgrading whpg-partman

First, upgrade the `whpg-partman` package on every host. Refer to [Upgrading an extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/#upgrading-an-extension) for downloading and distributing the new package. The package name is `edb-whpg7-pg_partman`.

Then update the extension in each database where you registered it:

```sql
ALTER EXTENSION pg_partman UPDATE;
```

After the update, `\dx pg_partman` shows the extension version. It's the same as the release name in the [release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/release_notes/), except for the first release, 4.7.4-WHPG, which registers as extension version `4.7.4`.

The extension version differs from the package version. Package `edb-whpg7-pg_partman` 4.7.4.1-1 installs extension version 4.7.4-WHPG.1, and package 4.7.4-1 installs extension version 4.7.4.

> **Warning**
>
> Don't drop and re-create the extension to upgrade it. `DROP EXTENSION` removes the `part_config`, `part_config_sub`, and `custom_time_partitions` tables, and the privileges granted on the extension's objects.

### Existing tables

Upgrading doesn't change existing tables:

- Child tables created before the upgrade keep their storage. For example, they stay heap tables under an append-optimized parent table. If the storage must be uniform, re-create the child tables or convert them with `ALTER TABLE ... SET ACCESS METHOD ... WITH (...)`.
- Template tables created before the upgrade keep their storage. A template table created while `default_table_access_method` was append-optimized carries the reloptions of that default, such as `compresstype=none`. Set the options you want with `ALTER TABLE ... SET (...)`.

## Uninstalling whpg-partman

```sql
DROP EXTENSION pg_partman;
```

> **Warning**
>
> `DROP EXTENSION` removes the `part_config`, `part_config_sub`, and `custom_time_partitions` tables, so whpg-partman no longer manages your partition sets. Back up the configuration first if you plan to re-register the extension.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
