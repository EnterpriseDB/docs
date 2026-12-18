---
title: whpg-partman
description: Automate time-based and serial ID partition management in WarehousePG with the whpg-partman extension.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/
lastModified: 2026-12-15T16:36:59Z
---

# whpg-partman

> **Note: Version availability**
>
> whpg-partman is available starting with WarehousePG 7.5.0.

The whpg-partman extension automates the creation, maintenance, and retention of time-based and serial ID-based partition sets in WarehousePG (WHPG). Instead of manually creating new child partitions and dropping old ones, you configure a partition set once, and whpg-partman keeps it up to date.

The WarehousePG whpg-partman extension is based on the [pg\_partman extension](https://github.com/pgpartman/pg_partman) for PostgreSQL. The [release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/release_notes/) list the pg\_partman version each release is based on. The source is in the [whpg-partman repository](https://github.com/warehouse-pg/whpg-partman). See [Limitations](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/using/#limitations) before you use whpg-partman on WarehousePG.

To get started with whpg-partman, see:

- [Release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/release_notes/)
- [Installing and upgrading whpg-partman](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/installing/)
- [Using whpg-partman](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/using/)

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/release_notes/): Release notes for the whpg-partman extension for WarehousePG.
* [Installing and upgrading](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/installing/): Install, upgrade, and uninstall the whpg-partman extension for WarehousePG.
* [Using](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/using/): Create and maintain time-based and serial ID partition sets in WarehousePG with whpg-partman.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
