---
title: Conflict-free replicated data types
description: Column data types that avoid conflicts by merging concurrent changes from multiple nodes.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/
lastModified: 2026-12-10T22:04:34Z
---

# Conflict-free replicated data types

Conflict-free replicated data types (CRDTs) are column data types for values that nodes change by adding to them, such as counters and sums. CRDTs avoid conflicts by merging concurrent changes. Unlike [conflict resolvers](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/), which keep one change and discard the other, a CRDT combines both changes, so no update is lost. For example, a counter has the value 10, and two nodes each increase it by 1 at the same time. With a CRDT column, the counter ends at 12 on every node. With a regular column, one increase is lost and the counter ends at 11. CRDTs require the table to have [column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-column-level-conflict-detection) enabled.

PGD installs the CRDTs in the `bdr` schema. Each CRDT is a Postgres data type with an extra callback registered in the `bdr.crdt_handlers` catalog, and the merge happens inside the PGD writer on the apply side. The only action that you take is to use a CRDT type for the column instead of a built-in type such as `integer`. For convenience, PGD creates the basic operators (`+`, `#`, and `!`) and the common aggregate functions (`min`, `max`, `sum`, and `avg`) in `pg_catalog`, so you can use them without changing `search_path`.

To choose, create, update, read, and reset CRDT columns in your application, see [Avoiding conflicts with CRDTs](https://www.enterprisedb.com/docs/pgd/latest/crdts-dev/).

## Combining CRDTs with conflict resolution

A table can have both CRDT and non-CRDT columns. CRDT merging requires column-level conflict detection on the table. Without it, regular row-level conflict resolution and logging apply, even to CRDT columns. With column-level conflict detection enabled, PGD merges the CRDT columns as their data type defines. For the non-CRDT columns, PGD uses the per-column timestamp to keep the newest value, which works like last update wins, but for each column instead of the entire row. PGD doesn't log these changes as conflicts.

- [Types of CRDTs](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/types-of-crdts/): The differences between operation-based and state-based CRDTs, including their disk-space requirements.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
