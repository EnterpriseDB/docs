---
title: Optimizing queries
description: How to use staged scan, runtime filters, and window top-N to reduce the run time of selective scans, joins, and queries that return the top rows of each group.
product: WarehousePG
version: "7.7"
url: https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/query-execution-optimizations/
lastModified: 2026-12-18T14:48:23Z
---

# Optimizing queries

Reduce the data that analytic queries read, move, and sort by using these optimizations, which are on by default and available with both ORCA and the Postgres-based planner:

- Use [staged scan](#staged-scan) to decompress only the blocks of an append-optimized column-oriented (AOCO) table that hold the rows a selective filter keeps.
- Use [runtime filters](#runtime-filters) to stop a hash join from processing rows of its larger input that have no match in its smaller input.
- Use [window top-N](#window-top-n) to stop a query from redistributing and sorting rows that can't be in the top N of their group.

> **Note: Version availability**
>
> Staged scan, runtime filters, and window top-N are available starting with WarehousePG 7.7.0.

## Staged scan

Reduce the amount of data that selective queries decompress from AOCO tables, without creating an index, by using a staged scan.

Without a staged scan, a scan of an AOCO table decompresses every column the query reads for every row, and only then applies the `WHERE` condition. When the condition keeps only a small part of the rows, most of the decompressed data is discarded. A staged scan reads the filter column first, finds the matching rows, and then decompresses the other columns only in the blocks that hold those rows.

For example, a query that filters on `customer_id` and reads `quantity`, `amount`, and `note` matches only a few rows:

```sql
SELECT count(1), sum(quantity), sum(amount), max(note)
FROM sales
WHERE customer_id = 4242;
```

The diagram compares how an ordinary scan and a staged scan read the table:

![A staged scan reads the filter column in full, then decompresses only the blocks of the other columns that hold matching rows](https://media.githubusercontent.com/media/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/warehousepg/7.7/images/staged_scan_how.png)

Each box in the diagram is one compressed block of a column:

- Red: a block that the ordinary scan decompresses. It decompresses every block of every column.
- Orange: a block of the filter column. The staged scan reads this column first, in full, and records which rows match.
- Blue: a block of another column that holds a matching row. The staged scan decompresses only these blocks.
- Dashed gray: a block that holds no matching row. The staged scan skips it.
- White dot: a row that matches `customer_id = 4242`. The diagram has three.

On a 100-million-row `sales` table, the query runs about 8 times faster with a staged scan than with an ordinary scan, taking 115 ms instead of 896 ms. The measurement used one 16-vCPU container with 8 segments, a warm cache, and ORCA. The speedup you get depends on your data, the selectivity of the filter, and your hardware.

### Comparing a staged scan with indexes

A staged scan skips data in a similar way to an [index](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/ddl/ddl-index/). Once it has identified the matching rows in the filter column, it decompresses only the blocks of the other columns that contain those rows and skips the remaining blocks. Compared with indexes, a staged scan:

- Isn't tied to columns chosen in advance. It applies to a selective condition on any column or on several columns, including ad hoc filters.
- Doesn't require a separate structure, so it needs no additional storage and adds no overhead to data loads.
- Remains small when you [add a block directory](#adding-a-block-directory). For example, on a 100-million-row table, an index on one integer column can take 2,126 MB, which is 62% of the size of the table, while a block directory takes 8 MB.

An index remains the better choice for a lookup of a single key that requires a response in a few milliseconds. A staged scan is suited to other selective queries, and both can be used together.

### Using staged scan

Staged scan is enabled by default and applies to existing AOCO tables without requiring any changes. It doesn't alter how the data is stored and doesn't use an index. To further improve performance, you can [add a block directory](#adding-a-block-directory) to the table. To turn off staged scans, set [`whpg_enable_staged_scan`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_enable_staged_scan) to `off`.

ORCA and the Postgres-based planner apply a staged scan to a query when all of the following are true:

- The query reads an AOCO table, for example one created with [`USING ao_column`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/sql_commands/CREATE_TABLE/#using-access-method).
- The query has a `WHERE` condition that is expected to keep less than about 10% of the rows.
- The [`WHERE` condition](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/sql_commands/SELECT/#the-where-clause) is a comparison, a range, an `IN` list, a `LIKE` pattern, an expression over several columns, or a combination of these with `AND` or `OR`.
- The optimizer estimates, based on the [table statistics](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/intro/about_statistics/), that a staged scan costs less than an ordinary scan.

Outdated statistics can cause the optimizer to misjudge how many rows match, so run [`ANALYZE`](https://www.enterprisedb.com/docs/warehousepg/latest/best_practices/maintenance/analyze/) after significant changes to the table.

A staged scan isn't applied when the condition calls a volatile function, uses a subquery that runs for each row, references a system column or the whole row, or compares with a query parameter, as in a prepared statement's generic plan. For a partitioned table, ORCA decides once for the whole table, while the Postgres-based planner decides for each partition. With ORCA, a staged scan applies only if you declared the partitioned table as AOCO. Partitions that use another table type, such as heap, get an ordinary scan.

When the `WHERE` condition uses several columns, the scan reads them in stages:

- **`AND`.** The scan reads one column at a time, in the order that the optimizer chooses, and reads each further column only for the rows that still match.
- **`OR`.** The scan reads the columns together, because a row that fails the condition on one column can still match on another.
- **`OR` inside `AND`.** For a condition such as `WHERE a = 1 AND (b = 2 OR c = 3)`, the scan reads the columns of the `OR` only for the rows that aren't settled yet. A row that matches `b = 2` doesn't need column `c`.

The performance gain is the largest when:

- The `WHERE` condition matches only a small number of rows.
- The matching rows are stored close together, for example the rows of a date range in a table that was loaded in date order.
- The query selects many columns, or columns that hold a lot of data. For example, a query that selects one column runs about 5.5 times faster with a staged scan than with an ordinary scan, and a query that selects ten columns runs about 11 times faster.

If the condition matches too many rows, or the matching rows are found in nearly every block, a staged scan has little to skip. In that case, the scan switches to an ordinary scan for that segment file while the query runs, so the staged scan doesn't make the query slower.

### Adding a block directory

Further improve the performance of a staged scan by adding a block directory to an AOCO table. A block directory is a small auxiliary structure that maps row numbers to the locations of the blocks that hold them. A table that has an index already has a block directory. With a block directory, a staged scan can locate the blocks it needs directly, instead of reading the header of every block in between.

For example, when the following query runs, the staged scan finds the rows where `customer_id = 4242` and decompresses the `note` column only in the blocks that hold those rows:

```sql
SELECT max(note) FROM sales WHERE customer_id = 4242;
```

The diagram shows how the staged scan locates those blocks without and with a block directory. The `note` column is stored in ten compressed blocks, and the matching rows are in only two of them:

![Without a block directory, a staged scan steps over the blocks one after another. With a block directory, it looks up the two blocks that it needs](https://media.githubusercontent.com/media/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/warehousepg/7.7/images/staged_scan_blkdir.png)

Without a block directory, the scan goes through the blocks of the column one after another until it reaches the two blocks that hold matching rows, and decompresses only those two blocks. With a block directory, the scan looks up the matching rows in the directory, which lists the rows stored in each block, and reads only the two blocks that hold them.

The scan uses the block directory when the next matching row is far from the current block. When the matching rows are close together, the scan steps over the blocks in between as it does without a block directory. When the data has to be read from disk, using the directory also avoids reading the skipped blocks.

We recommend adding a block directory to AOCO tables that you query with selective conditions. In a measurement on a 100-million-row table, a block directory made the staged scan 22% to 46% faster for three of four queries, and 1% to 14% faster for the fourth. Use the [`blockdirectory`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/sql_commands/CREATE_TABLE/#blockdirectory) storage option on a new or existing table, or set [`gp_default_storage_options`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#gp_default_storage_options) to add one to every append-optimized table created afterwards:

```sql
-- a new table
CREATE TABLE sales (...) USING ao_column
  WITH (compresstype = zstd, blockdirectory = true);

-- an existing table
ALTER TABLE sales SET (blockdirectory = true);

-- every append-optimized table created afterwards
SET gp_default_storage_options = 'blockdirectory=true';
```

Adding a block directory has the following effects:

- `ALTER TABLE ... SET (blockdirectory = true)` reads the table once and holds an `ACCESS EXCLUSIVE` lock on it while it runs. It doesn't rewrite the table.
- `INSERT`, `COPY`, and `VACUUM` update the block directory, so they take longer on a table that has one. In a measurement, loading 100 million rows took 10.1 to 10.6 seconds with a block directory and 7.5 to 7.7 seconds without one.
- Setting the `blockdirectory` option back to `false` doesn't remove an existing block directory.

### Identifying a staged scan in the query plan

To verify that a query uses a staged scan, look at its plan. `EXPLAIN` shows a `Staged Seq Scan` node in place of the `Seq Scan` node. For a partitioned table, ORCA shows a `Dynamic Staged Seq Scan` node, and the Postgres-based planner shows a `Staged Seq Scan` node for each partition that gets a staged scan. `EXPLAIN ANALYZE` also reports how much of the table the scan skipped:

```text
->  Staged Seq Scan on sales
      Filter: (customer_id = 4242)
      Rows Removed by Filter: 12502932
      Stages: customer_id
      Stage Survivors: 57 of 100000000 rows
      Stage Blocks: 171 decompressed, 108273 skipped
```

The lines under the node report the following:

- `Rows Removed by Filter`: the number of rows that the filter removed. Like the actual row count, it describes one segment, while the `Stage` lines are totals over all segments.
- `Stages`: the filter columns, in the order the scan reads them. Columns in parentheses are read together, for example for an `OR`.
- `Stage Survivors`: the number of rows that passed the condition on the first entry of `Stages`, out of the rows read. The first entry can be several columns read together. Segment files that switched to an ordinary scan aren't counted.
- `Stage Blocks`: the number of blocks of the other columns that were decompressed and the number that were skipped.
- `Stage Fallback`: shown only when the scan read some segment files with an ordinary scan instead, for example because too many rows matched. It reports how many segment files were read that way.

If a query that you expect to benefit shows a `Seq Scan` node, check that it meets the conditions in [Using staged scan](#using-staged-scan).

## Runtime filters

Reduce the amount of work that a hash join does on its larger input by using runtime filters.

In a [hash join](https://www.enterprisedb.com/docs/warehousepg/latest/best_practices/tuning_queries/#how-to-read-explain-plans), the executor builds a hash table from the smaller input and then reads the larger input, looking up each row in the hash table. Rows that have no match are read, decompressed, and looked up only to be discarded. With a runtime filter, the join gives the scan of the larger input a filter over the join keys as soon as the hash table is built, and the scan drops the rows that can't match as it reads them. On an AOCO table, the filter runs in the first phase of a [staged scan](#staged-scan), so the other columns of the dropped rows are never decompressed.

For example, the join in the following query keeps only the sales of customers in one country:

```sql
SELECT c.city, sum(s.amount)
FROM sales s JOIN customers c ON c.customer_id = s.customer_id
WHERE c.country = 'ES'
GROUP BY c.city;
```

The hash join builds its hash table from the customers in `ES`, and a runtime filter lets the scan of `sales` drop the rows of all other customers.

A large table joined to a smaller table with a restrictive condition is common in star-schema workloads. In a star-schema workload, queries that get a runtime filter run about 24% faster on average.

### Using runtime filters

Runtime filters are on by default and apply to existing tables without requiring any changes. To turn them off, set [`whpg_enable_runtime_filter`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_enable_runtime_filter) to `off`.

ORCA and the Postgres-based planner add a runtime filter to a hash join when all of the following are true:

- The join keeps only the rows that have a match, as an inner or a semi join does. Left, full, and anti joins keep rows that have no match, so they get no filter.
- The scan of the larger input is a `Seq Scan` or `Dynamic Seq Scan` that runs in the same slice as the join, with no Motion in between. The scan can also be one of the partition scans under an `Append`.
- The join key is a plain column of that scan. For a join on several columns, the filter covers the column that is expected to remove the most rows.
- The optimizer estimates, based on the [table statistics](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/intro/about_statistics/), that the larger input has at least 10,000 rows per segment and that the join keeps no more than half of them.
- The filter that the smaller input needs fits within [`whpg_runtime_filter_max_size`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_runtime_filter_max_size).

Outdated statistics can cause the optimizer to misjudge how many rows the join keeps, so run [`ANALYZE`](https://www.enterprisedb.com/docs/warehousepg/latest/best_practices/maintenance/analyze/) after significant changes to the tables. A runtime filter isn't added to plans that use parallel-aware joins or scans, or to queries that are subject to row-level security.

When a runtime filter removes very few of the rows that the scan reads, the scan stops applying the filter for a while and then tests the filter again on a sample of rows.

To change the maximum size of one filter, set [`whpg_runtime_filter_max_size`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_runtime_filter_max_size). A higher limit lets joins with more rows in the smaller input get a filter. Each filter uses memory of its own, which is at most the maximum size, for each filtered join in each segment process. This memory is in addition to the memory that the join uses under [`statement_mem`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#statement_mem).

### Identifying a runtime filter in the query plan

To verify that a join uses a runtime filter, look at its plan. `EXPLAIN` shows a `Runtime Filter` line with the join column under the scan that applies the filter. `EXPLAIN ANALYZE` also reports the rows that the filter removed, summed over all segments. The count is separate from `Rows Removed by Filter`, which counts the rows removed by the conditions of the query itself:

```text
->  Staged Seq Scan on sales s
      Runtime Filter: customer_id
      Rows Removed by Runtime Filter: 5900000
```

If a join that you expect to benefit has no filter, run `EXPLAIN (VERBOSE)`. A `Runtime Filter: declined` line under the join gives the reason, for example that the larger input has too few rows. If the plan shows no such line, check that [`whpg_enable_runtime_filter`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_enable_runtime_filter) is `on`.

## Window top-N

Reduce the number of rows that a query redistributes and sorts when it returns only the top N rows of each group by using window top-N.

Many analytic queries ask for the top rows of each group, such as the 3 best-selling products per region or the latest 10 events per device. In SQL, such a query uses a [ranking window function](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/defining-queries/#window-expressions) in a subquery, with a filter on the rank in the outer query:

```sql
SELECT region, product_id, amount
FROM (SELECT region, product_id, amount,
             rank() OVER (PARTITION BY region ORDER BY amount DESC) AS rk
      FROM sales) ranked
WHERE rk <= 3;
```

Without window top-N, WarehousePG sends every row of `sales` to the segment that owns its `region`, sorts all of them, and ranks all of them, and only then keeps 3 rows per region. With window top-N, each segment first drops the rows that can't be in the top 3, and only the remaining rows are redistributed, sorted, and ranked. For example, a query derived from the [TPC-DS](https://www.tpc.org/TPC_Documents_Current_Versions/pdf/TPC-DS_v4.0.0.pdf) benchmark ranks products within each category and keeps the top 100. On a 10 TB data set, the sort of its window function spilled 372 GiB to disk without window top-N. With window top-N, the sort runs in memory.

With window top-N, the example query runs 3.8 times faster with ORCA and 2.9 times faster with the Postgres-based planner on a 1 TB data set, and 3.7 times faster with ORCA on a 10 TB data set. With ORCA on a 1 TB data set, the example query alone makes a run of 99 decision-support queries 15.9% faster.

### Using window top-N

Window top-N is on by default and applies to existing queries without requiring any changes. To turn it off, set [`whpg_enable_window_topn`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_enable_window_topn) to `off`.

ORCA and the Postgres-based planner use window top-N for a query when it costs less than the alternative and all of the following are true:

- The [window function](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/function-summary/#window-functions) is `row_number()`, `rank()`, or `dense_rank()`, and it is computed in a subquery or a view.
- The query that reads the subquery or view filters the result of the window function with `<`, `<=`, or `=` against a constant of any integer type, for example `rk < 10`, `rk <= 10`, `10 >= rk`, or `rk = 1`. With the Postgres-based planner, the constant can also be a parameter of a [prepared statement](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/sql_commands/PREPARE/).
- The subquery has no `LIMIT`, `OFFSET`, `DISTINCT ON`, or set-returning function in its select list.
- If the query has several windows with different `OVER` clauses, only the window evaluated last gets the early filter.
- Any other window function that uses the same `OVER` clause needs only the current row and the rows before it. A running total such as `sum(...) OVER (PARTITION BY ... ORDER BY ...)` qualifies, but with `row_number()` the running total needs a `ROWS` frame. A frame that ends after the current row, such as `UNBOUNDED FOLLOWING`, prevents window top-N. `lead()`, `ntile()`, `percent_rank()`, `cume_dist()`, and `last_value()` don't qualify.

`PARTITION BY` is optional. Rows that tie at the N-th place are kept for `rank()` and `dense_rank()`. Window top-N never changes the results of a query.

Filters such as `rk > 3` and `rk >= 3`, and filters on other window functions, aren't optimized, because a row can't be ruled out early.

Outdated statistics can cause the optimizer to misjudge how many rows the early filter keeps, so run [`ANALYZE`](https://www.enterprisedb.com/docs/warehousepg/latest/best_practices/maintenance/analyze/) after significant changes to the table.

The performance gain is the largest when the number of rows that the query keeps from each group is small compared with the number of rows in each group, and the input of the window is large, for example the output of a join or an aggregation over a fact table.

Window top-N keeps the rows that it might need in memory and never spills to disk. If these rows exceed the memory that the operation can use, window top-N stops filtering and passes the rest of its input through, so the result stays correct but the savings are smaller. The optimizer doesn't choose window top-N when it estimates that the rows to keep won't fit in memory.

### Identifying window top-N in the query plan

To verify that a query uses window top-N, look at its plan. `EXPLAIN` shows the early filter as a `WindowTopN` node below the Redistribute Motion that brings each group to one segment, or below the `Sort` of the window when no Motion is needed:

```text
->  Redistribute Motion 3:3  (slice2; segments: 3)
      Hash Key: sales.region
      ->  WindowTopN
            Partition By: sales.region
            Order By: sales.amount DESC
            Top N: rank() <= 3
            ->  Seq Scan on sales
```

The Postgres-based planner can also apply the early filter with a `Sort`, a `WindowAgg`, and a filter below the Motion, and it chooses between the two forms by cost. It can't use the `WindowTopN` node for a `rank()` or `dense_rank()` without `ORDER BY`, for a partitioning column whose type has no hash support, or when the kept rows are estimated not to fit in memory. In those cases it uses the `Sort` form, which saves less.

If a query that you expect to benefit shows neither form, check that it meets the conditions in [Using window top-N](#using-window-top-n).

**Parent topic:** [SQL: Querying Data](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
