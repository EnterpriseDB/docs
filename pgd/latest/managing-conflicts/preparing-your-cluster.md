---
title: Preparing your cluster for conflicts
description: How to synchronize clocks, choose a conflict detection method, set freeze parameters, configure resolvers, and enable conflict logging before applications write on multiple nodes.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/
lastModified: 2026-12-10T22:04:34Z
---

# Preparing your cluster for conflicts

Prepare your cluster so PGD detects, resolves, and logs conflicts the way your business expects. Complete these tasks before applications write on multiple nodes, and review them when you add tables or change how applications write.

## Keeping clocks in sync

Make sure PGD keeps the most recent change when two nodes change the same data by synchronizing node clocks. By default, PGD detects and resolves conflicts using commit timestamps, so run NTP or chronyd on every node. If clocks drift apart, a difference known as clock skew, the wrong change can win. For example, if one node's clock runs fast, its changes can win over newer changes from other nodes.

Detect skew by setting [`bdr.maximum_clock_skew`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrmaximum_clock_skew) to the largest difference you accept between an incoming transaction's commit timestamp and the current time on the receiving node. When a node replays a transaction from another node, that commit has already happened, so its timestamp can't be later than the receiving node's current time. If it is, the originating node's clock runs fast. The default of `-1` turns the check off. A value of `0` suits servers with fully synchronized clocks.

Choose what happens when the difference exceeds that limit by setting [`bdr.maximum_clock_skew_action`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrmaximum_clock_skew_action):

- `WARN` logs a warning, at most once per minute.
- `WAIT` waits until the local timestamp is no longer older than the remote commit timestamp minus `bdr.maximum_clock_skew`.

Keep clocks tightly synchronized in any case. If a local node's clock lags behind a remote node's commit timestamp, transactions that use [Quorum Commit](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/) scopes see higher commit latency, regardless of these settings.

## Choosing a detection method

Choose how PGD detects conflicts on each table, based on how reliable your clocks are and which conflicts you need to detect. Detection only identifies a conflict. How PGD resolves it depends on the [resolver configuration](#configuring-resolvers) method you choose.

- [Origin conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#origin-conflict-detection) is the default. PGD compares the commit timestamps recorded on the node where each change originated. It needs no extra column or setup. However, it depends on synchronized clocks, it can flag false positives, and it misses a `DELETE` that arrives after a local update of the same row.
- [Row version conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#row-version-conflict-detection) adds a counter column to the table that increases on every `UPDATE`. PGD compares counters instead of timestamps, so it doesn't depend on clocks, and it also detects a `DELETE` that arrives after a local update of the same row. However, it requires a primary key and `REPLICA IDENTITY FULL` on the table, which can increase WAL volume, and it adds an `UPDATE` trigger to each table you enable it on.
- [Column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#column-level-conflict-detection) tracks the timestamp of the last change to each column, so concurrent changes to different columns of the same row are both kept instead of one overwriting the other. It suits tables where different parts of the application update different columns. However, it requires `REPLICA IDENTITY FULL`, adds a managed timestamp column to the table, and can produce rows that violate constraints such as `CHECK`, which stops replication until you resolve it manually. Its results never match commit order.

See [Conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/) for how each method works.

To view the method a table uses, run:

```sql
SELECT nspname, relname, conflict_detection
FROM bdr.tables
WHERE nspname = 'public' AND relname = 'orders';
```

You set the detection method per table, so tables in the same cluster can use different methods. Switch a table to row version conflict detection if you can't depend on synchronized clocks, or if you need to detect a `DELETE` that arrives after a local update of the same row. Use column-level conflict detection if nodes commonly change different columns of the same row.

> **Note**
>
> When you switch a table to another method, PGD drops the extra column that the previous method added.

### Enabling row version conflict detection

Enable row version conflict detection on a table so PGD detects conflicting changes to its rows without relying on clocks.

> **Note**
>
> Row version conflict detection requires the table to have a primary key.

1. Check that the table uses `REPLICA IDENTITY FULL`. This Postgres table setting writes the entire old row to the WAL for every update and delete, so PGD can compare it with the row on the receiving node. PGD creates new tables with this setting by default.

   ```sql
   SELECT relname, relreplident
   FROM pg_class
   WHERE oid = 'public.orders'::regclass;
   ```

   The `relreplident` column shows a one-letter code, and `f` means `FULL`. If the table doesn't use `FULL`, run `ALTER TABLE public.orders REPLICA IDENTITY FULL;`.

2. Enable row version tracking on the table by using [`bdr.alter_table_conflict_detection`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflict_functions/#bdralter_table_conflict_detection). The third argument names the new column, `rowver` in this example. The function adds that column to the table and an `UPDATE` trigger that increases its value each time a row is updated.

   ```sql
   SELECT bdr.alter_table_conflict_detection('public.orders'::regclass, 'row_version', 'rowver');
   ```

3. To list the tables that use row version conflict detection:

   ```sql
   SELECT DISTINCT nspname, relname
   FROM bdr.tables
   WHERE conflict_detection = 'row_version';
   ```

### Enabling column-level conflict detection

Enable column-level conflict detection on a table so PGD keeps concurrent changes to different columns of the same row instead of discarding one of them.

> **Note**
>
> Users who read or write the table need at least the [bdr\_application](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/security/pgd-predefined-roles/#bdr_application) role, because the timestamp column uses the `bdr.column_timestamps` type.

1. Check that the table uses `REPLICA IDENTITY FULL`, as described in step 1 of [Enabling row version conflict detection](#enabling-row-version-conflict-detection).

2. Enable column-level tracking on the table by using [`bdr.alter_table_conflict_detection`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflict_functions/#bdralter_table_conflict_detection). The second argument is the conflict detection method. Column-level detection has two options, `column_modify_timestamp`, which records the time a column was modified, and `column_commit_timestamp`, which records the time the transaction committed. See [Choosing a timestamp type](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#choosing-a-timestamp-type) for the differences. The third argument names the new column, `cts` in this example. The function adds that column, and two triggers that maintain it, `bdr_clcd_before_insert` and `bdr_clcd_before_update`.

   ```sql
   SELECT bdr.alter_table_conflict_detection('public.orders'::regclass, 'column_modify_timestamp', 'cts');
   ```

   > **Note**
   >
   > Avoid using columns of the `bdr.column_timestamps` type for other purposes. A column of that type switches the table to column-level conflict resolution, which doesn't work correctly without the triggers.

   > **Note**
   >
   > If the table has custom triggers that modify rows, the order in which triggers execute matters. When they run after the `bdr_clcd_` triggers, PGD doesn't detect the modified columns correctly, and conflicts can resolve incorrectly. Make sure custom triggers that modify rows run before the `bdr_clcd_` triggers.

3. To list the tables that have column-level conflict resolution enabled, look for columns of the `bdr.column_timestamps` type:

   ```sql
   SELECT nc.nspname, c.relname
   FROM pg_attribute a
   JOIN (pg_class c JOIN pg_namespace nc ON c.relnamespace = nc.oid)
   ON a.attrelid = c.oid
   JOIN (pg_type t  JOIN pg_namespace nt ON t.typnamespace = nt.oid)
   ON a.atttypid = t.oid
   WHERE NOT pg_is_other_temp_schema(nc.oid)
   AND nt.nspname = 'bdr'
   AND t.typname = 'column_timestamps'
   AND NOT a.attisdropped
   AND c.relkind IN ('r', 'v', 'f', 'p');
   ```

### Returning to origin conflict detection

Return a table to the default detection method when you no longer need row version or column-level detection. Run [`bdr.alter_table_conflict_detection`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflict_functions/#bdralter_table_conflict_detection) with the `row_origin` method.

```sql
SELECT bdr.alter_table_conflict_detection('public.orders'::regclass, 'row_origin');
```

> **Warning**
>
> PGD drops the column that the previous method added, such as `rowver` for row version detection or `cts` for column-level detection, along with the data in it.

## Configuring freeze settings for node outages

Keep conflicts detectable during a node outage if you run PGD on community Postgres. EDB Postgres Extended Server and EDB Postgres Advanced Server hold back row freezing while a node is down, so those servers need no changes.

Origin conflict detection depends on origin information that Postgres discards when vacuum freezes a row, a routine step that marks old rows as visible to all transactions. Once a row is frozen, updates for it raise no conflict, so a node that returns from a long outage with older updates can cause divergence. Set the freeze parameters high enough that rows don't freeze during your longest expected outage. These values are a good starting point:

- [`autovacuum_freeze_max_age`](https://www.postgresql.org/docs/current/runtime-config-autovacuum.html#GUC-AUTOVACUUM-FREEZE-MAX-AGE): Set to `1000000000` (1 billion, 10 GB). You can set it only at node start.
- [`vacuum_freeze_min_age`](https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-VACUUM-FREEZE-MIN-AGE): Set to `500000000`. A low value freezes rows early and can result in conflicts being ignored. You can also set `autovacuum_freeze_min_age` and `toast.autovacuum_freeze_min_age` for individual tables.
- [`vacuum_freeze_table_age`](https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-VACUUM-FREEZE-TABLE-AGE): Set to `900000000` (90% of `autovacuum_freeze_max_age`).

Adjust the values to your transaction rate. For example, with `vacuum_freeze_min_age` at 500 million, a node performing 1000 TPS can be down for just over 5.5 days before conflict data is removed, and the CommitTS data structure takes 5 GB of disk. Systems with lower transaction rates can use lower values. Running `CLUSTER` or `VACUUM FREEZE` also freezes rows early and can result in conflicts being ignored.

## Configuring resolvers

Choose what PGD does with each type of conflict by pairing the conflict type with a resolver. The default resolver, `update_if_newer`, keeps the most recent change. If keeping the most recent change gives the wrong outcome for your workload on a conflict type, pair that type with a different resolver, such as `skip` or `error`.

Use [`bdr.alter_node_set_conflict_resolver`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflict_functions/#bdralter_node_set_conflict_resolver) to set the pair. Pass the node name, the conflict type, and the resolver that PGD applies to that type. The pairing applies to every table on the node that has a conflict of that type. The function call isn't replicated, so you must run it with the same values on every node to keep resolution consistent across the cluster. This example pairs the `update_origin_change` conflict type with the `skip` resolver. An `update_origin_change` conflict occurs when an incoming update hits a row that a different node changed. With `skip`, PGD ignores the incoming update and keeps the row as it is:

```sql
SELECT bdr.alter_node_set_conflict_resolver(
    node_name         => 'node1',
    conflict_type     => 'update_origin_change',
    conflict_resolver => 'skip'
);
```

Query `bdr.node_conflict_resolvers` on a node to see which resolver it pairs with each conflict type. See [Conflicts](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/) in the reference for the conflict types and the resolvers that each one accepts.

A resolver applies to a conflict type across the whole node. If you need a different outcome for one table, use a conflict trigger instead. See [Creating a conflict trigger](#creating-a-conflict-trigger).

To keep concurrent changes to different columns of a row instead, use [column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#column-level-conflict-detection).

## Creating a conflict trigger

Decide the outcome of a conflict on one table with your own logic by creating a [conflict trigger](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/).

> **Note**
>
> A conflict trigger bypasses the resolvers. When PGD detects a conflict on a table that has a conflict trigger, it calls the trigger and doesn't apply the resolver paired with that conflict type, so you don't change the pairing.

1. Check that the table uses `REPLICA IDENTITY FULL`, or has no columns that TOAST applies to, as described in step 1 of [Enabling row version conflict detection](#enabling-row-version-conflict-detection). You need the [bdr\_application](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/security/pgd-predefined-roles/#bdr_application) role, `TRIGGER` privilege on the table, and `EXECUTE` privilege on the function.

2. Create the trigger function. The function returns the row that PGD applies, or `NULL` to skip the incoming change. This example always skips the incoming row:

   ```sql
   CREATE FUNCTION public.skip_incoming() RETURNS trigger
   LANGUAGE plpgsql AS $$
   BEGIN
       RETURN NULL;
   END;
   $$;
   ```

3. Register the function as a conflict trigger by using [`bdr.create_conflict_trigger`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/streamtriggers/interfaces/#bdrcreate_conflict_trigger). Pass the trigger name, the operations that the trigger handles, the table, and the function. PGD replicates the command like DDL and takes a global DML lock on the table:

   ```sql
   SELECT bdr.create_conflict_trigger(
       'skip_incoming_trg', '{INSERT}', 'public.orders'::regclass,
       'public.skip_incoming()'::regprocedure);
   ```

4. Check that the trigger exists on every node:

   ```sql
   SELECT * FROM bdr.triggers;
   ```

The example trigger skips the incoming row on every node, so two nodes that insert the same key at the same time each keep their own row, and the nodes hold different data. Write your function so that it gives the same result on every node for the same conflict. To remove a conflict trigger, use [`bdr.drop_trigger`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/streamtriggers/interfaces/#bdrdrop_trigger).

## Enabling conflict logging

Record the conflicts that each node detects so you can report on them and trace repeated conflicts to a table. PGD 6.0 and later doesn't log conflicts by default, and logging is a per-node setting, so you must enable it on every node you want to monitor. A node that joins the cluster inherits the logging configuration of the node it joins. Use [`bdr.alter_node_set_log_config`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflict_functions/#bdralter_node_set_log_config) with the node name:

```sql
SELECT bdr.alter_node_set_log_config('<node_name>', true, true, NULL, NULL);
```

This example saves every conflict type and every resolution on the node to the `bdr.conflict_history` table, which the conflict report reads, and to the Postgres log of the node. The table holds the full detail of each conflict, including the conflicting rows:

```sql
SELECT conflict_type, conflict_resolution, relname, local_tuple, remote_tuple
  FROM bdr.conflict_history
 ORDER BY local_time DESC LIMIT 1;
```

```output title="Output"
 conflict_type | conflict_resolution | relname |            local_tuple            |           remote_tuple
---------------+---------------------+---------+-----------------------------------+-----------------------------------
 insert_exists | skip                | orders  | {"id":1001,"status":"shipped"}    | {"id":1001,"status":"pending"}
```

The Postgres log on the node gets a one-line summary of each conflict, in the location that the Postgres configuration parameter [`log_destination`](https://www.postgresql.org/docs/current/runtime-config-logging.html#GUC-LOG-DESTINATION) selects. The log entry names the conflict type, table, and resolution:

```
LOG:  CONFLICT: insert_exists on relation "public.orders"; resolution: skip; resolver: update_if_newer.
CONTEXT:  during apply of INSERT from remote relation public.orders in xact with commit-end lsn 3/73101480 xid 2047029 committs 2026-10-05 10:33:41.608238+00 (action #2) (effective sess origin id=4 lsn=3/73101480)
```

To log only some conflicts, replace the two `NULL` values with the conflict types and resolutions to log. See [Conflicts](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/) in the reference for the full list of both.

Query `bdr.node_log_config` on a node to see where it logs conflicts and which conflict types and resolutions it logs.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
