---
title: Query Performance
product: WarehousePG
version: "7.7"
url: https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/query-performance/
lastModified: 2026-12-18T14:48:23Z
---

# Query Performance

WarehousePG dynamically eliminates irrelevant partitions in a table and optimally allocates memory for different operators in a query.These enhancements scan less data for a query, accelerate query processing, and support more concurrency.

- Dynamic Partition Elimination

  In WarehousePG, values available only when a query runs are used to dynamically prune partitions, which improves query processing speed. Enable or deactivate dynamic partition elimination by setting the server configuration parameter `gp_dynamic_partition_pruning` to `ON` or `OFF`; it is `ON` by default.

- Staged scan, runtime filters, and window top-N

  Starting with WarehousePG 7.7.0, the planner and executor reduce the data that queries read, move, and sort. See [Optimizing queries](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/query-execution-optimizations/).

- Memory Optimizations

  WarehousePG allocates memory optimally for different operators in a query and frees and re-allocates memory during the stages of processing a query.

> **Note** WarehousePG uses GPORCA, the WarehousePG next generation query optimizer, by default. GPORCA extends the planning and optimization capabilities of the Postgres optimizer. For information about the features and limitations of GPORCA, see [Overview of GPORCA](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/query-piv-optimizer/query-piv-opt-overview/).

**Parent topic:** [SQL: Querying Data](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
