---
title: Conflict detection
description: How PGD detects database conflicts.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/
lastModified: 2026-12-10T22:04:34Z
---

# Conflict detection

PGD decides whether an incoming change conflicts with the current state of a row on the receiving node. You choose how PGD makes this decision for each table, from three methods. The method only detects conflicts. See [Conflict resolution](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/) for how PGD resolves them.

[Origin conflict detection](#origin-conflict-detection) is the default. It checks whether the row last changed on a different node, using the commit timestamps that nodes record. [Row version conflict detection](#row-version-conflict-detection) uses a counter that PGD increments on each update, so detection doesn't depend on node clocks. [Column-level conflict detection](#column-level-conflict-detection) tracks when each column last changed, so concurrent changes to different columns aren't conflicts. To enable or change the method for a table, see [Choosing a detection method](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#choosing-a-detection-method).

## Origin conflict detection

Origin conflict detection is the default method. It flags a conflict when the row last changed on a different node than the one that sent the incoming change. It compares the commit timestamps that each node records, so it works only if [`track_commit_timestamp`](https://www.postgresql.org/docs/current/runtime-config-replication.html#GUC-TRACK-COMMIT-TIMESTAMP) is `on`.

Because it relies on commit timestamps, node clocks must be in sync, or within a tolerance of the fastest message between two nodes. Otherwise, conflict resolution tends to favor the node whose clock is further ahead. See [Keeping clocks in sync](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#keeping-clocks-in-sync) for how to manage clock skew between nodes.

> **Note**
>
> If a local node's clock lags behind a remote node's commit timestamp, transactions that use [Quorum Commit](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/) have increased commit latency. This delay occurs regardless of the settings for `bdr.maximum_clock_skew` or `bdr.maximum_clock_skew_action`, because the local node must wait until its clock is no longer behind the remote commit timestamp. Keep system clocks strictly synchronized to minimize latency.

PGD first checks whether the replication origin changed, so it can flag situations that turn out not to be conflicts.

### Frozen rows and node outages

Origin information is available only until Postgres freezes a row. An update that arrives for a frozen row raises no conflict, and PGD applies it.
A node that was offline can cause divergence when it reconnects, if its updates are older than the frozen rows that they update. Inserts and deletes aren't affected. Avoid leaving nodes down for extended outages. See [Node restart and down node recovery](https://www.enterprisedb.com/docs/pgd/latest/node_management/node_recovery/).

On EDB Postgres Extended Server and EDB Postgres Advanced Server, PGD holds back the freezing of rows while a node is down, so you don't need to change parameter settings. On community Postgres, set the freeze parameters high enough to cover your longest expected outage. See [Configuring freeze settings for node outages](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-freeze-settings-for-node-outages).

## Row version conflict detection

Row version conflict detection adds a column to the table that holds a version counter for each row, instead of relying on commit timestamps, so detection doesn't depend on node clocks. PGD increments the counter on each `UPDATE` only, but uses it to detect conflicts for both `UPDATE` and `DELETE`. This approach resembles Lamport timestamps and fully prevents the [ABA problem](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/#reusing-identifiers) for conflict detection.

The table needs `REPLICA IDENTITY FULL`. Enable row version tracking with [`bdr.alter_table_conflict_detection`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflict_functions/#bdralter_table_conflict_detection), which adds the version column. Without both, PGD uses [origin conflict detection](#origin-conflict-detection) instead. See [Enabling row version conflict detection](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-row-version-conflict-detection) for the steps.

## Column-level conflict detection

Column-level conflict detection tracks when each column of a row last changed, so concurrent changes to different columns aren't considered conflicts and PGD keeps both. With origin and row version detection, concurrent changes to the same row conflict, and PGD keeps one row and discards the other.

For example, table `t` has two integer columns, `a` and `b`, and a single row `(1,1)`. One node runs `UPDATE t SET a = 100`, and another node runs `UPDATE t SET b = 100` before receiving that change. With origin or row version detection, the two changes conflict and PGD keeps only one of them, for example `(1,100)`, so the change to `a` is lost. With column-level detection, the result is `(100,100)` on both nodes, even though neither node ever saw that row.

Column-level detection suits clusters where different parts of the application write to different nodes and update separate sets of columns in a shared table.
PGD determines which columns an `UPDATE` changed by comparing the old and new row in a trigger. A column set to the value it already has isn't marked as modified, even if the statement sets it explicitly.

An `INSERT` sets the timestamp of every column to the same value, so two concurrent inserts of the same key still generate an `insert_exists` conflict. If the timestamps are the same, the higher node ID wins.

Column-level detection requires `REPLICA IDENTITY FULL` on the table and adds a timestamp column that triggers maintain automatically. Don't set or override the value of that column in your queries, because the results can be unpredictable. See [Enabling column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-column-level-conflict-detection) for the steps.

Enabling or disabling column timestamps on a table uses DDL locking, which ensures that no changes from before the switch are pending. This approach means PGD sees only conflicts where both tuples have timestamps or neither does, and not a timestamp in the local tuple and `NULL` in the remote one. It also ensures that every node resolves the changes the same way, at column level or row level.

Triggers maintain the timestamp column, so the order in which triggers run matters. If your own triggers modify tuples and run after the `pgl_clcd_` triggers, PGD doesn't detect the modified columns correctly, which can lead to incorrect conflict resolution. Make sure that triggers that modify tuples run before the `pgl_clcd_` triggers. To inspect the timestamp column, for example when investigating how PGD resolved a conflict, see the [column-level conflict functions](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/clcd/).

### Constraint violations

Because PGD treats columns independently, concurrent changes can violate constraints that a single node enforces. For example, table `t (id INT PRIMARY KEY, a INT, b INT, CHECK (a > b))` has the row `(1, 1000, 1)`. One node runs `UPDATE t SET a = 100`, and another concurrently runs `UPDATE t SET b = 500`. Each update is valid on its own node, but the combined row violates `CHECK (a > b)`, and replication stops until you resolve the problem manually. See [Recovering from a constraint violation](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/#recovering-from-a-constraint-violation).

### Choosing a timestamp type

You choose the type of timestamp that PGD stores for each modified column when you enable column-level detection on a table, as the second argument to [`bdr.alter_table_conflict_detection`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflict_functions/#bdralter_table_conflict_detection). See [Enabling column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-column-level-conflict-detection) for the steps.

- `column_modify_timestamp` uses the current time when the column is modified, similar to [`clock_timestamp()`](https://www.postgresql.org/docs/current/functions-datetime.html#FUNCTIONS-DATETIME-CURRENT). It suits workloads where nodes change different columns of the same row. However, a multi-row `UPDATE` gives each row a slightly different timestamp, because the clock keeps ticking while the statement runs, so concurrent changes can mix in unexpected ways. It's also affected by clock skew between nodes.
- `column_commit_timestamp` uses the commit timestamp, which is the same for all changes in one `UPDATE`.

Neither type matches commit order. If two nodes generate the same timestamp, the higher node ID wins, so all nodes apply the same changes.

### Using CRDTs with column-level detection

By default, column-level resolution keeps the value with the higher timestamp and discards the other. [CRDT data types](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/) require column-level detection on the table, and they merge conflicting values without discarding any information.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
