---
title: Upgrading Vector Plus
description: How to upgrade EDB Vector Plus to a newer version by dropping and recreating the extension.
product: EDB Vector Plus
version: "0"
url: https://www.enterprisedb.com/docs/vector-plus/latest/install/upgrading/
lastModified: 2026-12-02T13:05:24+05:30
---

# Upgrading Vector Plus

Vector Plus has no `ALTER EXTENSION edb_vectorplus UPDATE` path. Each version reads only its own on-disk index format, so you drop and recreate the extension to upgrade.

1. Check the installed version in each database:

   ```sql
   SELECT extversion FROM pg_extension WHERE extname = 'edb_vectorplus';
   ```

2. Install the new package.

3. In each database where the extension is enabled, drop and recreate the extension. `CASCADE` drops the `ivfplus` indexes.

   ```sql
   DROP EXTENSION edb_vectorplus CASCADE;
   CREATE EXTENSION edb_vectorplus;
   ```

4. Recreate your `ivfplus` indexes.

If you skip step 3, an index built by an earlier version fails with `ivfplus index has an incompatible on-disk version -- REINDEX` until it's rebuilt.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
