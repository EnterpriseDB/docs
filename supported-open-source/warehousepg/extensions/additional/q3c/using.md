---
title: Using whpg-q3c
description: Run cone searches, cross-match catalogs, and account for proper motion in WarehousePG with whpg-q3c.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/using/
lastModified: 2026-12-14T08:58:20Z
---

# Using whpg-q3c

Use whpg-q3c to run cone searches, cross-match catalogs, and account for proper motion in WarehousePG. Before you start, [install and register whpg-q3c](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/installing/) in your database.

The whpg-q3c extension installs a set of functions, all prefixed with `q3c_`, including index-aware search and cross-match functions, distance and coordinate-conversion functions, and `q3c_version()`. See the [q3c functions reference](https://github.com/segasai/q3c#q3c-functions) for the full list of functions and their arguments.

## Preparing a table for whpg-q3c

Before running whpg-q3c searches, prepare tables with `ra` and `dec` columns (right ascension and declination, in degrees). For example:

1. Create `table1` and `table2`:

   ```sql
   CREATE TABLE table1 (
       ra    double precision,
       dec   double precision,
       epoch double precision,
       pmra  double precision,
       pmdec double precision
   );

   CREATE TABLE table2 (
       id    serial PRIMARY KEY,
       ra    double precision,
       dec   double precision,
       epoch double precision
   );
   ```

2. Insert some data:

   ```sql
   INSERT INTO table1 (ra, dec, epoch, pmra, pmdec) VALUES
       (10.6847, 41.2687, 2000.0, 5.0, -3.0);

   INSERT INTO table2 (ra, dec, epoch) VALUES
       (10.685,  41.269,  2024.5),
       (83.822,  -5.391,  2024.5),
       (56.75,   24.117,  2024.5);
   ```

3. Create a spatial index on the larger table:

   ```sql
   CREATE INDEX ON table2 (q3c_ang2ipix(ra, dec));
   ```

4. Cluster the table on the new index. Clustering orders the data on disk by the `q3c` spatial index value and improves query performance on large tables. Clustering can take hours on large datasets, so skip this step if you already loaded the data in spherical-zone order.

   ```sql
   CLUSTER table2_q3c_ang2ipix_idx ON table2;
   ```

5. Analyze the table:

   ```sql
   ANALYZE table2;
   ```

## Running a cone search

Query all objects within 0.1 degrees of `(ra, dec) = (10.6847, 41.2687)`:

```sql
SELECT * FROM table2 WHERE q3c_radial_query(ra, dec, 10.6847, 41.2687, 0.1);
```

Put the table's `ra` and `dec` columns first in the argument list, and the search location after, so that `q3c` can use the index.

## Cross-matching two catalogs

Cross-match `table1` and `table2` by position, with a matching radius of 0.001 degrees:

```sql
SELECT * FROM table1 AS a, table2 AS b
  WHERE q3c_join(a.ra, a.dec, b.ra, b.dec, 0.001);
```

Put the `ra, dec` columns from the indexed table (`table2`) after the `ra, dec` columns from the unindexed table, so that `q3c` can use the index. The query returns all pairs within the matching distance, not only the nearest neighbor. For nearest-neighbor lookups, use a `LATERAL` join with `q3c_join()` in the `WHERE` clause and `q3c_dist()` in the `ORDER BY` clause, limited to one row.

## Accounting for proper motion

Cross-match `table1` and `table2` while accounting for proper motion. `table1` has `epoch`, `pmra`, and `pmdec` columns (with the cosine of declination term included in `pmra`), `table2` has only an `epoch` column, and the maximum epoch difference between the catalogs is 30 years:

```sql
SELECT * FROM table1 AS a, table2 AS b
  WHERE q3c_join_pm(a.ra, a.dec, a.pmra, a.pmdec, 1, a.epoch, b.ra, b.dec, b.epoch, 30, 0.001);
```

## Limitations

- Querying polygons that span an area with a diameter greater than about 25 degrees isn't supported.
- Polygons with more than 100 vertices aren't supported.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
