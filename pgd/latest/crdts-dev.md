---
title: Avoiding conflicts with CRDTs
description: How to design a table so that counters and sums changed on several PGD nodes at the same time keep every change instead of losing one.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/crdts-dev/
lastModified: 2026-12-10T22:04:34Z
---

# Avoiding conflicts with CRDTs

Use a conflict-free replicated data type (CRDT) column to avoid conflicts when your application increments a counter or adds to a sum from more than one node. With a plain `integer` or `numeric` column, PGD [resolves the conflict](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/) by keeping one of two concurrent changes and discarding the other, so you lose an increment. A CRDT column merges the concurrent changes on apply, on every node, so no change is lost. The merge needs no extra application logic or statements.

For example, two nodes each run `views = views + 1` on the same row at the same time. A plain `integer` column ends at 1. A CRDT counter ends at 2.

## Understanding how CRDTs affect conflict resolution and reporting

CRDT merging requires column-level conflict detection on the table. Without it, PGD doesn't merge even CRDT columns through the CRDT mechanism, and regular row-level conflict resolution and logging apply. With column-level conflict detection enabled, PGD merges the CRDT columns as their data type defines, so no change is lost. For the non-CRDT columns, PGD uses the per-column timestamp to keep the newest value. The approach works like last update wins, but for each column instead of the entire row, and every node ends with the same value.

PGD doesn't log these changes as conflicts. They don't appear in the log or in `bdr.conflict_history`, even when conflict logging is on.

The merge is an extra step on every concurrent change to a row, so these changes take longer to apply than changes to regular columns.

## Choosing a CRDT type

Pick the type from how your application changes the value.

- For a whole-number counter that only goes up, use `bdr.crdt_gcounter`.
- For a decimal sum that only goes up, use `bdr.crdt_gsum`.
- For a whole-number counter that goes up and down, use `bdr.crdt_pncounter` or `bdr.crdt_delta_counter`.
- For a decimal sum that goes up and down, use `bdr.crdt_pnsum` or `bdr.crdt_delta_sum`.

The types for values that only go up, `bdr.crdt_gcounter` and `bdr.crdt_gsum`, reject negative increments. The `pn` types are state-based and the `delta` types are operation-based. Choose a `delta` type when your application computes the new value itself and assigns it, for example `views = 2`. Choose a state-based type when you need to reset the value reliably. See [Types of CRDTs](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/types-of-crdts/) for the differences.

Consider disk space as well when choosing a type. Delta types use the same space as `bigint` or `numeric`. State-based types store information for each node that modified the value, so they grow with the number of writing nodes. See [Disk-space requirements](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/types-of-crdts/#disk-space-requirements) for the sizes.

## Creating a table with a CRDT column

Use the CRDT type in place of the built-in type:

```sql
CREATE TABLE page_views (
    page_id integer             PRIMARY KEY,
    views   bdr.crdt_gcounter   NOT NULL DEFAULT 0
);
```

CRDTs require column-level conflict detection on the table. Enable it with the following statements. See [Enabling column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-column-level-conflict-detection) for details.

```sql
ALTER TABLE page_views REPLICA IDENTITY FULL;

SELECT bdr.alter_table_conflict_detection('page_views',
			'column_modify_timestamp', 'cts');
```

Any user who accesses CRDT types needs at least the [bdr\_application](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/security/pgd-predefined-roles/#bdr_application) role.

## Updating a CRDT column

Change a state-based column such as `views` with a reflexive update, which adds to the current value:

```sql
UPDATE page_views
   SET views = views + 1
 WHERE page_id = 1;
```

If two nodes run this statement at the same time, the merged value is 2 on every node. Don't assign a value, such as `views = 5`, to a state-based column. PGD accepts the statement, but when nodes assign values at the same time, the result is neither of the assigned values.

To assign a value, use a delta type such as `bdr.crdt_delta_counter` or `bdr.crdt_delta_sum`. With these types, PGD compares the new value with the previous value on the same node and applies the difference as a delta on the other nodes. If two nodes both run `SET stock = 2` against a delta counter column named `stock` that starts at 0, the result is 4, where a regular `integer` ends at 2.

## Reading a CRDT column

Select the column to read its current numeric value:

```sql
SELECT views FROM page_views WHERE page_id = 1;
```

```output title="Output"
 views
-------
 1
(1 row)
```

To return the full internal state instead, set `bdr.crdt_raw_value` to `on`. Reload a value dumped this way only with `bdr.crdt_raw_value = on`.

```sql
SET bdr.crdt_raw_value = on;
SELECT views FROM page_views WHERE page_id = 1;
```

This setting formats only the columns in the select list. A `WHERE` clause still compares the numeric value. An expression in the select list, such as `views + 1`, returns the internal state while the setting is on, so use the `#` operator or cast the column to `bigint` or `numeric`:

```sql
SELECT #views + 1 FROM page_views WHERE page_id = 1;
```

## Resetting a CRDT column

Reset a CRDT column when its value starts a new period, such as a daily or monthly total.

Don't reset a CRDT column with `UPDATE ... SET views = 0` or with a `DELETE` followed by an `INSERT`. Both approaches fail in a cluster with concurrent changes. The `UPDATE` discards the state of the other nodes only on the local node, and the other nodes merge it back. On operation-based types, two concurrent resets subtract the value twice and leave a negative value. With `DELETE` and `INSERT`, nodes can see the reinserted row at different positions in the change stream, and reusing a primary key can cause data anomalies.

To reset a state-based column, use the `!` operator:

```sql
UPDATE page_views SET views = !views WHERE page_id = 1;
```

To reset a delta column, which uses an operation-based type, run the reset in a [Quorum Commit](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/) scope that uses eager conflict resolution, so that concurrent resets can't happen. Use a Quorum Commit scope also to set either kind of CRDT column to a specific value.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
