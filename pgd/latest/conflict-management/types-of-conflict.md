---
title: Types of conflict
description: The types of conflict PGD detects, what causes each one, and how PGD handles it by default.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/
lastModified: 2026-12-10T22:04:34Z
---

# Types of conflict

PGD assigns a conflict type to each situation that causes a conflict, such as two nodes inserting the same key, or one node updating a row that another node deleted. PGD detects conflicts using a method that you set for each table, so the same situation can generate a different conflict type. See [Conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/) for the methods.

PGD then resolves the conflict with the resolver that the node's configuration maps to that conflict type. You can check the mapping by querying [`bdr.node_conflict_resolvers`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/catalogs-visible/#bdrnode_conflict_resolvers). To change the resolver for a conflict type, see [Configuring resolvers](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-resolvers).

See [List of conflict types](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/#list-of-conflict-types) in the reference for every conflict type, [Default conflict resolvers](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/#default-conflict-resolvers) for the resolver that each type uses by default, and [Conflict resolution](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/) for how PGD maps each conflict type to a resolver.

## Row conflicts

The most common conflicts are row conflicts, where two operations affect a row with the same key in ways they can't on a single node. PGD detects most of these and, by default, resolves them with the [`update_if_newer`](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/#choosing-a-resolver) resolver. The resolver keeps one change and discards the other, so each resolved conflict loses the data of the discarded row. To avoid the loss, see [How to avoid conflicts](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/#how-to-avoid-conflicts).

### INSERT/INSERT conflicts

The most common conflict, `INSERT`/`INSERT`, happens when `INSERT` operations on two different nodes create a row with the same key. PGD treats this scenario as an `insert_exists` conflict. By default, it resolves the conflict with the `update_if_newer` resolver, which keeps the newer row, based on the commit timestamp from the originating node, and discards the other.

To prevent this type of conflict for keys that a sequence generates, use [global sequences](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/sequences/#pgd-global-sequences).

### INSERT/INSERT conflicts on multiple constraints

An incoming `INSERT` can conflict with more than one existing row. For example, the new row has the same primary key as one existing row and the same value in another unique column as a different existing row. PGD treats this scenario as a `multiple_unique_conflicts` conflict. The same conflict type applies when the new row violates `EXCLUDE` constraints against more than one existing row.

By default, PGD resolves this conflict with the [`update_if_newer`](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/#choosing-a-resolver) resolver. If PGD applies the incoming row, it deletes some of the existing rows, trying to preserve the row with the matching primary key. The `skip` resolver skips the incoming row instead, and the `error` resolver makes the apply process exit with an error.

You can also define a different behavior using a [conflict trigger](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/).

### UPDATE/UPDATE conflicts

When two concurrent `UPDATE` operations on different nodes change the same row but not its `PRIMARY KEY`, an `UPDATE`/`UPDATE` conflict occurs when each node applies the other node's change. The conflict type depends on the [conflict detection method](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/) of the table.

- With the default [origin conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#origin-conflict-detection), PGD checks the origin of the row, which is the node that the current local row came from. If the origin changed, PGD generates an `update_origin_change` conflict.
- With [row version conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#row-version-conflict-detection), PGD compares the version of the row that the sending node updated with the version of the row on the receiving node. If the versions differ, PGD generates an `update_differing` conflict.
- With [column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#column-level-conflict-detection), PGD tracks when each column last changed and keeps the most recent value of each column. Concurrent updates to the same row aren't conflicts, so PGD generates no conflict type for them.

By default, PGD resolves `update_origin_change` and `update_differing` with the [`update_if_newer`](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/#choosing-a-resolver) resolver.

### UPDATE conflicts on the PRIMARY KEY

An `UPDATE` that changes a `PRIMARY KEY` to a value that already exists on the node applying the change generates an `update_pkey_exists` conflict. If the old key also no longer exists on that node, PGD logs an `update_missing` conflict as well, so a single incoming change can log two conflicts.

PGD can't reliably resolve conflicts where an `UPDATE` changes a primary key, and these conflicts can leave nodes with different data. See [Divergent conflicts](#divergent-conflicts). The outcome depends on what the nodes change at the same time.

- If two nodes update the same row to different new keys, each of these nodes keeps its own change and generates an `update_missing` conflict when it applies the other node's change. Every other node receives both changes and keeps only one of them, so the nodes end up with different data.
- If two nodes update the same row to the same new key, each node generates an `update_missing` conflict, because the old key no longer exists, and an `update_pkey_exists` conflict, because the new key already exists. By default, PGD resolves `update_missing` with [`insert_or_skip`](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/#choosing-a-resolver) and `update_pkey_exists` with `update_if_newer`, which keeps the newer change on every node, so the nodes converge.
- If two nodes update different rows to the same new key, each node generates an `update_pkey_exists` conflict when it applies the other node's change, because the new key already exists. By default, PGD resolves it with `update_if_newer`, so every node keeps the same one of the two rows.

For example, take a table with one row:

```sql
CREATE TABLE pktest (pk integer PRIMARY KEY, val integer);
INSERT INTO pktest VALUES (3,1);
```

If the nodes update the same row to different new keys, they diverge. In a two-node cluster, node 1 ends up with `(1,1)` and node 2 with `(2,1)`:

```sql
--node 1:
UPDATE pktest SET pk=1 WHERE pk=3;
--node 2 at the same time:
UPDATE pktest SET pk=2 WHERE pk=3;
```

If the nodes update the same row to the same new key with different values, they converge on the newer change:

```sql
--node 1:
UPDATE pktest SET pk=6, val=8 WHERE pk=3;
--node 2 at the same time:
UPDATE pktest SET pk=6, val=9 WHERE pk=3;
```

You can find and fix diverged data using [LiveCompare](https://www.enterprisedb.com/docs/livecompare/latest/).

> **Warning**
>
> When a resolver applies the incoming update for an `update_pkey_exists` conflict, two rows end up with the same key. A table can hold only one, so PGD deletes the other row and its data is lost.

> **Note**
>
> Avoid updating primary keys in your applications. If you have to, make the changes using [Quorum Commit](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/), which prevents concurrent conflicting commits before any node commits.

### UPDATE conflicts on multiple constraints

Like [INSERT/INSERT conflicts on multiple constraints](#insertinsert-conflicts-on-multiple-constraints), an incoming `UPDATE` can violate more than one `UNIQUE` or `EXCLUDE` index, such as the primary key index and another unique index, or violate a single `EXCLUDE` index so that more than one row is in conflict. PGD then generates a `multiple_unique_conflicts` conflict.

PGD supports deferred unique constraints. A transaction that commits on the source node applies cleanly on the other nodes, unless it generates a conflict there. However, a deferred primary key can't serve as a `REPLICA IDENTITY`, which limits this support.

### UPDATE/DELETE conflicts

One node can update a row that another node deletes at the same time. In this case, an `UPDATE`/`DELETE` conflict occurs when each node applies the other node's change. The conflict type depends on which operation arrives first and on what the receiving node still knows about the row.

- If an `UPDATE` arrives for a row that the receiving node deleted, and the deleted row is still detectable because `VACUUM` hasn't removed it, PGD generates an `update_recently_deleted` conflict. By default, PGD resolves this conflict with the `skip` resolver, which discards the incoming `UPDATE` and leaves the row deleted.
- If an `UPDATE` arrives for a row that the receiving node deleted, and the database already cleaned up the deleted row, PGD generates an `update_missing` conflict. This conflict can happen when the local node lags behind in replication. In that case, PGD can't tell an `UPDATE`/`DELETE` conflict from an [INSERT/UPDATE conflict](#insertupdate-conflicts).
- If a `DELETE` arrives for a row that a local update changed, the outcome depends on the [conflict detection method](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/). With the default [origin conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#origin-conflict-detection), PGD detects no conflict, applies the `DELETE`, and removes the row. With [row version conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#row-version-conflict-detection), PGD generates a `delete_recently_updated` conflict. By default, PGD resolves this conflict with the `skip` resolver, which discards the incoming `DELETE` and keeps the updated row.

### INSERT/UPDATE conflicts

In the default asynchronous mode, a node can receive an `UPDATE` of a row before it receives the original `INSERT`. This ordering can happen only when three or more nodes are active. See [Conflicts with three or more nodes](#conflicts-with-three-or-more-nodes).

PGD generates an `update_missing` conflict. The default resolver is `insert_or_skip`. It tries to `INSERT` the missing row from the data in the `UPDATE`, which works only if PGD received the whole row, and skips the `UPDATE` if it can't. To receive the whole row, the table needs `REPLICA IDENTITY FULL`, or the row must not contain any toasted data. See [TOAST support details](#toast-support-details) for more information about toasted data. The `insert_or_error` resolver also tries the `INSERT`, but stops replication with an error if it can't. The `skip` resolver always skips the `UPDATE`.

### INSERT/DELETE conflicts

Similar to the `INSERT`/`UPDATE` conflict, a node can receive a `DELETE` for a row before it receives the `INSERT`. This ordering is again possible only with three or more nodes. See [Conflicts with three or more nodes](#conflicts-with-three-or-more-nodes).

PGD has no conflict type for an `INSERT`/`DELETE` conflict. The `DELETE` arrives for a row that doesn't exist yet, so PGD generates a `delete_missing` conflict and, by default, skips the `DELETE`. The `INSERT` then arrives with no conflict, and PGD applies it. The node ends up with a row that the other nodes deleted.

### DELETE/DELETE conflicts

A `DELETE`/`DELETE` conflict arises when two different nodes delete the same tuple at the same time. This scenario always generates a `delete_missing` conflict, which PGD resolves by default by skipping the operation. The conflict is harmless, because both `DELETE` operations have the same effect, and you can safely ignore it.

### Conflicts with three or more nodes

With three or more nodes, where at least two accept writes, replication lag can differ between nodes, so a node can receive changes out of order. In an `INSERT`/`UPDATE` conflict, a node receives an `UPDATE` before the `INSERT` that created the row. PGD discards the `UPDATE`, which can leave different data on different nodes. See [Divergent conflicts](#divergent-conflicts).

This conflict needs enough replication lag from node 1 to node 3 to allow the following sequence of actions:

1. Node 2 receives `INSERT` from node 1
2. Node 2 performs `UPDATE`
3. Node 3 receives `UPDATE` from node 2
4. Node 3 receives `INSERT` from node 1

Using `insert_or_error`, or in some cases `insert_or_skip`, as the resolver for `update_missing` mitigates this conflict. However, it makes `INSERT`/`DELETE` conflicts possible, as in the following sequence:

1. Node 1 performs `UPDATE`
2. Node 2 performs `DELETE`
3. Node 3 receives `DELETE` from node 2
4. Node 3 receives `UPDATE` from node 1, turning it into an `INSERT`

To avoid both conflicts, [configure the freeze settings](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-freeze-settings-for-node-outages) for a table or database so that PGD detects them as `update_recently_deleted`. EDB Postgres Extended Server and EDB Postgres Advanced Server hold back freezing automatically, so this step applies only to community Postgres. Alternatively, use [Quorum Commit](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/), which always applies [eager conflict resolution](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/how-quorum-commit-works/#eager-conflict-resolution) and aborts conflicting transactions before either commits.

PGD doesn't check each `INSERT` for recently deleted rows, because the check slows down every `INSERT` for all users. It logs `delete_missing` instead. To check for these anomalies, query the `bdr.conflict_history_summary` view.

### Reusing identifiers

[`INSERT`/`DELETE` conflicts](#insertdelete-conflicts) occur mainly when an application deletes a row soon after inserting it, such as an application that uses a table as a queue, or when an application reuses the primary key identifier of a table. Neither case is common, but if your application does either, don't replicate the affected tables.

PGD relies on the uniqueness of identifiers to make replication work correctly. When an application inserts, deletes, and later reuses the same identifier, PGD can't know whether a row is the current row, the last row, or a much older row. This pattern is known as the [ABA problem](https://en.wikipedia.org/wiki/ABA_problem).

Reusing identifiers also hurts auditing, traceability, and data quality, because the same identifier no longer points to one thing over time. Applications don't need to reuse identifiers, so don't. If you must, wait at least a year before reusing one, because a node that's down can delay changes by hours or days.

Sequences and UUIDs avoid the problem, because they never repeat an identifier.

The same problem applies to object names. The `skip_if_recently_dropped` resolver skips changes for a table that was dropped in the last 24 hours. If a node is behind, for example because it was down, it can receive data changes for a re-created table before it receives the original `DROP` command. The resolver then skips those changes as if the new table were the dropped one.

Before you re-create a table, or any other object, with the name of a dropped one, make sure that the `DROP` has replicated to all nodes in the cluster. This approach prevents the loss of changes.

## Schema and DDL conflicts

Conflicts arise when a table has a different structure on the receiving node than on the sending node, or when a replicated DDL command fails on the receiving node. These conflicts are common during rolling schema changes. See [Upgrading application schemas](https://www.enterprisedb.com/docs/pgd/latest/upgrades/schema-upgrades/) for how to prepare for them.

- `target_column_missing`, when the receiving node's table lacks a column that the incoming change has. The default resolver is `ignore_if_null`.
- `source_column_missing`, when the incoming change lacks a column that the receiving node's table has. The default resolver is `use_default_value`.
- `target_table_missing`, when the table is missing on the receiving node. The default resolver is `skip_if_recently_dropped`. PGD doesn't detect this conflict type on community Postgres. There, a missing table causes an error that halts replication, and PGD doesn't invoke the resolver.
- `apply_error_ddl`, when Postgres returns an error while applying a replicated DDL command, such as a command that refers to a role that doesn't exist on the receiving node. The default resolver is `error`, which stops replication. PGD doesn't log this conflict to the `bdr.conflict_history` table or to the conflict log, because the transaction aborts. The error appears in the Postgres log as a plain error, without a `CONFLICT:` prefix.

## Foreign key constraint conflicts

PGD applies changes with `session_replication_role = 'replica'`, so it doesn't recheck foreign keys (FKs) when applying them. In an active/active environment, a change on one node can then violate an FK that a concurrent change on another node relies on. This scenario is similar to an `INSERT`/`DELETE` conflict.

On a single node, an `INSERT` or `UPDATE` that refers to a value in the referenced table waits for any concurrent `DELETE` of that value to finish, and fails the FK check if the `DELETE` removes it. PGD has no row-level locks between nodes, so the `INSERT` or `UPDATE` on one node and the `DELETE` on another node can run at the same time. The result is a value in the referencing table that's no longer present in the referenced table.

In practice, an FK violation happens only if the `DELETE` operations on referenced tables run in separate transactions from the `DELETE` operations on referencing tables, which isn't common. In a parent-child relationship such as Orders to OrderItems, it's more likely to mark an OrderItem as canceled than to remove it. Reference or lookup data is rarely removed while new data still uses the same values.

Because the risk is low, PGD doesn't impose a generic solution. You have two options.

- Restrict FKs to closely related entities that you modify from only one node at a time, modify infrequently, or protect with application-level concurrency control. This approach avoids FK violations at the application level.
- Add triggers using the PGD-provided functions `bdr.ri_fkey_trigger()` and [`bdr.ri_fkey_on_del_trigger()`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/streamtriggers/rowfunctions/#bdrri_fkey_on_del_trigger). When called as `BEFORE` triggers, these functions use the `FOREIGN KEY` information to avoid FK anomalies by setting referencing columns to NULL, much as a `SET NULL` constraint does. One trigger per table rechecks all of its FKs.

For example, suppose the table `fact` has an FK that references the table `refdata`. Add one trigger to each table.

1. Add a trigger that sets columns to NULL in `fact` if the referenced row in `refdata` was already deleted:

   ```sql
   CREATE TRIGGER bdr_replica_fk_iu_trg
       BEFORE INSERT OR UPDATE ON fact
       FOR EACH ROW
       EXECUTE PROCEDURE bdr.ri_fkey_trigger();

   ALTER TABLE fact
       ENABLE REPLICA TRIGGER bdr_replica_fk_iu_trg;
   ```

2. Add a trigger that sets columns to NULL in `fact` when a `DELETE` occurs on the `refdata` table:

   ```sql
   CREATE TRIGGER bdr_replica_fk_d_trg
       BEFORE DELETE ON refdata
       FOR EACH ROW
       EXECUTE PROCEDURE bdr.ri_fkey_on_del_trigger();

   ALTER TABLE refdata
       ENABLE REPLICA TRIGGER bdr_replica_fk_d_trg;
   ```

With both triggers in place, a row in `fact` never keeps a value that `refdata` no longer holds.

## TRUNCATE conflicts

`TRUNCATE` removes all rows from a table at once, without processing each row. PGD can't detect conflicts between a `TRUNCATE` and other changes to the same table, even when a conflict is clear. If other nodes change the table at the same time as a `TRUNCATE`, the order in which each node applies the changes can leave nodes with different data.

To avoid this problem, take one of the following actions:

- Don't run `TRUNCATE` alongside concurrent changes to the same table. Use [LiveCompare](https://www.enterprisedb.com/docs/livecompare/latest/) to find any inconsistency that still occurs.
- Replace `TRUNCATE` with a `DELETE` statement with no `WHERE` clause. This approach is slow on large tables.
- Set `bdr.truncate_locking = 'on'` so that `TRUNCATE` obeys the `bdr.ddl_locking` setting. By default, `TRUNCATE` doesn't obey it, because obeying it requires all nodes to be up.

## Conflicts from differing roles and tablespaces

Roles exist for the whole Postgres instance, not for one database, so they can differ between nodes. When a role exists on one node but not on another, a DDL command can commit on the first node and then fail on the others.

For example, node 1 has a user named fred, and node 2 doesn't. If fred creates a table on node 1, PGD replicates the table with fred as the owner. When PGD applies the DDL command on node 2, it fails because fred doesn't exist there, and PGD writes an error to the Postgres log.

To resolve this conflict, create fred on node 2. See [Recovering from a missing role](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/ddl/ddl-role-manipulation/#recovering-from-a-missing-role) for the steps. To prevent it, set `bdr.role_replication = on`.

## Lock conflicts and deadlock aborts

PGD writer processes behave like user sessions, so row and table locks can make them wait on locks held by user transactions or by each other. The relevant locks are:

- Explicit table-level locks (`LOCK TABLE ...`) by user sessions
- Explicit row-level locks (`SELECT ... FOR UPDATE/FOR SHARE`) by user sessions
- Implicit locks from row `UPDATE`, `INSERT`, or `DELETE` operations, either from local activity or from replication from other nodes

A writer process can deadlock with a user transaction, and two writer processes can deadlock with each other. Postgres's deadlock detector terminates one of the transactions. If it terminates a writer process, the writer retries and generally succeeds.

These waits are transient and generally need no administrator action. If a writer process is stuck for a long time behind a lock held by an idle user session, terminate that session to get replication flowing again. To identify replication stalls caused by locks, enable Postgres's [`log_lock_waits`](https://www.postgresql.org/docs/current/runtime-config-logging.html#GUC-LOG-LOCK-WAITS) configuration parameter.

## Divergent conflicts

Divergent conflicts arise when data that has to be the same on different nodes differs unexpectedly. PGD can't reliably prevent all of them.

Changing the primary key of a row can cause a divergent conflict if another node changes the key of the same row before all nodes have applied the change. Avoid changing primary keys, or change them only on one designated node. Reusing the name of a dropped table or sequence soon after dropping it can also cause divergence. See [Reusing identifiers](#reusing-identifiers).

Divergent conflicts in row data don't arise as long as you use PGD as documented and avoid settings or functions marked as unsafe. When they do arise, an administrator must resolve them manually, generally by adjusting the data on one node to match the others. Some conflicts also require advanced options such as `bdr.ddl_replication` and `bdr.ddl_locking`. Use these options carefully, because they can make the conflict worse.

## TOAST support details

Postgres stores larger columns out of line, using [TOAST](https://www.postgresql.org/docs/current/storage-toast.html). Logical decoding, which PGD is built on, and logical replication handle TOAST values differently from inline data.

Postgres logs a TOAST value to the transaction log (WAL) only if the value changed. An `UPDATE` that doesn't change a toasted column therefore produces a row without that column, which causes problems when handling `UPDATE` conflicts. As described in [INSERT/UPDATE conflicts](#insertupdate-conflicts), PGD reports an error if it resolves an `update_missing` conflict using `insert_or_error` and TOAST columns are missing.

Concurrent workloads with asynchronous replication cause more subtle issues. Eager transactions aren't affected. Take a PGD cluster with three nodes called A, B, and C, and the following workload:

1. On node A: transaction A1 does an `UPDATE SET col1 = 'toast data...'` and commits first.
2. On node B: transaction B1 does an `UPDATE SET other_column = 'anything else'` and commits after A1.
3. On node C: the connection to node A lags behind.
4. On node C: transaction B1 is applied first, it misses the TOASTed column in `col1`, but gets applied without conflict.
5. On node C: transaction A1 conflicts (on `update_origin_change`) and is skipped.
6. Node C misses the toasted data from A1 forever.

PGD prevents this scenario, but built-in logical replication and plain pglogical don't. When PGD detects a local `UPDATE` to a row that recently replicated a TOAST column modification, and the `UPDATE` doesn't modify that column, PGD adds its own logging of the TOAST column. The extra logging keeps toasted data consistent across nodes, and it increases WAL logging when updates occur on multiple nodes, meaning when the origin of a tuple changes. If all updates come from a single node, there's no additional WAL overhead.

> **Note**
>
> From PGD 6.5, PGD rejects `VACUUM FULL` or `CLUSTER` run directly on a `TOAST` table by default. Run these commands on the owning table instead, which rewrites its `TOAST` table as part of the same operation and keeps the extra logging metadata intact. Running either command directly on just the `TOAST` table removes that metadata, leaving the protection against these concurrency issues absent for a short period. To run these commands directly on a `TOAST` table anyway, enable [`bdr.permit_unsafe_commands`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrpermit_unsafe_commands).

> **Warning**
>
> PGD does the additional WAL logging of TOAST using the `BEFORE UPDATE` trigger on standard Postgres. This trigger must sort alphabetically last, based on trigger name, among all `BEFORE UPDATE` triggers on the table. It's prefixed with `zzzz_bdr_` to make this easier, but make sure you don't create any trigger with a name that sorts after it. Otherwise you won't have the protection against the concurrency issues.

The `insert_or_error` resolver still requires `REPLICA IDENTITY FULL`.

None of these problems affect tables with `REPLICA IDENTITY FULL`, because it always logs a toasted value as part of the key. PGD can then reconstruct the new row, filling the missing data from the key row. However, `REPLICA IDENTITY FULL` can increase WAL size significantly.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
