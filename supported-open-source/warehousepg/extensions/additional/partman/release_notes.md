---
title: whpg-partman release notes
description: Release notes for the whpg-partman extension for WarehousePG.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/release_notes/
lastModified: 2026-12-15T16:36:59Z
---

# whpg-partman release notes

The whpg-partman documentation describes the latest version, including minor releases and patches. These release notes cover what's new in each release.

## 4.7.4-WHPG.1

Release date: December 1, 2026

Based on [pg\_partman](https://github.com/pgpartman/pg_partman) 4.7.4.

### Bug fixes

- Fixed child tables not inheriting the storage of their parent table. Previously, `create_parent()`, `create_partition_time()`, and `create_partition_id()` created child tables as standalone tables, so an append-optimized (row or column) parent table got heap child tables that lost its reloptions and column encodings. Child tables, the default partition, sub-parent tables, and partitions that `run_maintenance()` creates later now keep the access method, reloptions, and column encodings of the parent table. The same applies to the pg\_partman template table. whpg-partman applies template reloptions to a child table only when the template and the child table have the same access method. Otherwise, it raises a notice that lists the skipped options. Heap parent tables are unaffected.
- Fixed `partition_data_time()` and `partition_data_id()` failing with the error `writable CTE queries cannot be themselves writable`. WarehousePG doesn't support writable CTEs, so the functions no longer use them. They now move rows with `INSERT ... SELECT` followed by `DELETE`, and they still report the number of rows moved.

### Upgrade considerations

Run `ALTER EXTENSION pg_partman UPDATE` in each database where you registered the extension. Don't drop and re-create the extension to upgrade it. See [Upgrading whpg-partman](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/installing/#upgrading-whpg-partman).

- Existing child tables aren't changed. Child tables created before the upgrade keep their storage, such as heap storage under an append-optimized parent table. Only child tables created afterward inherit the storage of the parent table.
- Existing template tables keep their storage.

## 4.7.4-WHPG

Release date: July 15, 2026

Based on [pg\_partman](https://github.com/pgpartman/pg_partman) 4.7.4.

- First release of whpg-partman for WarehousePG 7.
- Supports native partitioning only (`p_type := 'native'`). See [Limitations](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/partman/using/#limitations).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
