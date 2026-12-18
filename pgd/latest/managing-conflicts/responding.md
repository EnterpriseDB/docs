---
title: Responding to conflict problems
description: How to respond when conflicts repeat, replication stops, or nodes hold different data.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/
lastModified: 2026-12-10T22:04:34Z
---

# Responding to conflict problems

Keep your data consistent when conflicts repeat, replication stops, or nodes hold different data.

## Handling a table that keeps producing conflicts

The report in [Reporting on logged conflicts](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/monitoring/#reporting-on-logged-conflicts) lists the same table and conflict type again and again. A persistent high conflict rate on one table points to an access pattern, not a configuration problem, so fix the cause with one of these responses.

- Share the table and conflict type with the application team. They can change the access pattern, as described in [Preparing your application for PGD](https://www.enterprisedb.com/docs/pgd/latest/developing-applications/planning/#planning-your-write-strategy).
- If keeping the most recent change gives the wrong outcome for your workload and the access pattern can't change, [configure a different resolver](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-resolvers).
- If two nodes commonly change different columns of the same row, enable [column-level conflict resolution](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#column-level-conflict-detection).

## Resuming replication that has stopped

A subscription has the status `down`, and the Postgres log of the node that applies the changes shows an error. Resume replication by finding the cause and removing it. Most conflicts don't stop replication, because PGD resolves them automatically and carries on. Replication stops when the node that applies a change can't apply that transaction, and the node then stops replicating from the sending node. Common causes are a DDL command that refers to a role missing on that node, a constraint violation on a merged row, and a conflict whose resolver is `error`.

### Finding the stopped subscription

Find which replication stopped by checking the subscriptions on every node. A subscription with the status `down` shows the sending node and the node that stopped applying its changes:

```sql
SELECT n->>'node_name'           AS node_name,
       t->>'sub_name'            AS sub_name,
       t->>'origin_name'         AS origin_name,
       t->>'subscription_status' AS subscription_status
  FROM jsonb_array_elements(bdr.run_on_all_nodes($$
           SELECT sub_name, origin_name, subscription_status
             FROM bdr.subscription_summary
       $$)::jsonb) AS n,
       jsonb_array_elements(n->'response'->'command_tuples') AS t
 ORDER BY node_name, sub_name;
```

```output title="Output"
 node_name |            sub_name             | origin_name | subscription_status
-----------+---------------------------------+-------------+---------------------
 node-1    | bdr_pgddb_group_1_node_2_node_1 | node-2      | replicating
 node-1    | bdr_pgddb_group_1_node_3_node_1 | node-3      | replicating
 node-2    | bdr_pgddb_group_1_node_1_node_2 | node-1      | down
 node-2    | bdr_pgddb_group_1_node_3_node_2 | node-3      | replicating
 node-3    | bdr_pgddb_group_1_node_1_node_3 | node-1      | replicating
 node-3    | bdr_pgddb_group_1_node_2_node_3 | node-2      | replicating
(6 rows)
```

Here, replication from `node-1` to `node-2` stopped. Run the rest of the steps on `node-2`, the node that applies the changes.

### Finding the cause

Find the conflict that ended in an error by searching the Postgres log of the node that applies the changes. The apply process logs an error that names the conflict type, followed by a line that names the table and the transaction it was applying. For example, on a node that writes its log to a file:

```shell
grep -A 1 "ERROR:.*CONFLICT:" /var/log/postgresql/postgresql.log
```

```output title="Output"
2026-10-05 14:04:12 UTC [postgres@/pgd writer 16384:3038291389:1/pgddb:2373]: [3] ERROR:  CONFLICT: multiple_unique_conflicts is configured to report an error
2026-10-05 14:04:12 UTC [postgres@/pgd writer 16384:3038291389:1/pgddb:2373]: [4] CONTEXT:  during apply of INSERT from remote relation public.orders in xact with commit-end lsn 3/6F5E8E68 xid 1789191 committs 2026-10-05 14:02:21.857626+00 (action #2) (effective sess origin id=2 lsn=3/6F5E8E68)
--
2026-10-05 14:04:17 UTC [postgres@/pgd writer 16384:3038291389:1/pgddb:2376]: [1] ERROR:  CONFLICT: multiple_unique_conflicts is configured to report an error
2026-10-05 14:04:17 UTC [postgres@/pgd writer 16384:3038291389:1/pgddb:2376]: [2] CONTEXT:  during apply of INSERT from remote relation public.orders in xact with commit-end lsn 3/6F5E8E68 xid 1789191 committs 2026-10-05 14:02:21.857626+00 (action #2) (effective sess origin id=2 lsn=3/6F5E8E68)
```

PGD restarts the apply processes and repeats the error every few seconds, so the output repeats the pair of lines, separated by `--`. Look at the first pair. A message that says a conflict type is configured to report an error, such as the one above, means that the [resolver](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/#list-of-conflict-resolvers) for that conflict type is `error`, or `insert_or_error` when PGD can't build the row. See [Recovering from a resolver set to error](#recovering-from-a-resolver-set-to-error).

A constraint violation appears as a plain Postgres error, such as `violates check constraint`, without the `CONFLICT:` prefix. The `CONTEXT` line still names the table and the transaction. See [Recovering from a constraint violation](#recovering-from-a-constraint-violation).

A DDL command that refers to a role missing on the node also appears as a plain Postgres error, such as `role "fred" does not exist`, and the `CONTEXT` line shows the queued SQL statement. This happens when a role is created where PGD doesn't replicate it, for example by management software that connects to a database PGD doesn't manage, and a replicated command then uses the role. See [Recovering from a missing role](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/ddl/ddl-role-manipulation/#recovering-from-a-missing-role).

If the log doesn't show the cause, or you need to review and skip a failed transaction, see [Handling replication apply errors](https://www.enterprisedb.com/docs/pgd/latest/recovering-from-failures/apply-error-policy/).

### Recovering from a resolver set to error

Resume replication by deciding the outcome of the conflict that stopped it. The `error` resolver stops a node whenever it meets that conflict type, so that you decide the outcome instead of PGD resolving the conflict automatically. It's a setting you choose deliberately, and the node doesn't receive changes from the sending node until you decide.

Review the conflict by comparing the conflicting rows on the stopped node and on the sending node. The `CONTEXT` line in the log names the table and the transaction. Then choose one of these outcomes.

- Discard the transaction on the stopped node. See [Skipping the transaction that stopped replication](#skipping-the-transaction-that-stopped-replication).
- Pair the conflict type with a resolver that picks a winner. PGD retries the stuck transaction with the new resolver and carries on. See [Configuring resolvers](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-resolvers) for the steps.

Use the same resolver on every node, because nodes that resolve the same conflict differently end up with different data. For a [`multiple_unique_conflicts`](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/#insertinsert-conflicts-on-multiple-constraints) conflict, a resolver that applies the incoming row, such as `update_if_newer`, deletes the existing rows on the stopped node that conflict with it. If you need those rows, copy them out first.

### Recovering from a constraint violation

Resume replication by changing the row on the stopped node so that the incoming change satisfies the constraint. With [column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#constraint-violations), PGD merges concurrent changes to different columns of a row into a row that no node ever held. If the merged row violates a constraint, such as a `CHECK` constraint, the node can't apply the change and stops replicating from the sending node.

The log of the stopped node shows the constraint and the failing row. The node retries and fails again every few seconds:

```shell
grep -B 1 -A 2 "violates check constraint" /var/log/postgresql/postgresql.log
```

```output title="Output"
2026-10-06 15:53:01 UTC [postgres@/pgd writer 16384:994291187:1/pgddb:4050]: [7] ERROR:  new row for relation "products" violates check constraint "products_check"
2026-10-06 15:53:01 UTC [postgres@/pgd writer 16384:994291187:1/pgddb:4050]: [8] DETAIL:  Failing row contains (1, 100, 500, s 1 844616840748072 0 3 1 844616840748072 2 844617099619557 3 84...).
2026-10-06 15:53:01 UTC [postgres@/pgd writer 16384:994291187:1/pgddb:4050]: [9] CONTEXT:  during apply of UPDATE from remote relation public.products in xact with commit-end lsn 3/852C93F8 xid 2070261 committs 2026-10-06 15:51:45.831049+00 (action #2) (effective sess origin id=4 lsn=3/852C93F8)
```

In this example, the table `products` has the constraint `CHECK (price > cost)`. Node 1 changed `price` to `100`, and node 2 changed `cost` to `500` at the same time. Each change is valid on its own node, but the merged row `(100, 500)` isn't.

1. Find the stopped subscriptions on every node, as described in [Finding the stopped subscription](#finding-the-stopped-subscription). Each node that received one of the concurrent changes stops.

2. On a stopped node, update the row so that the incoming change merges into a valid row. Choose a value for a column that the incoming change doesn't set. For example, node 1 stopped on node 2's change to `cost`, so raise `price`:

   ```sql
   UPDATE public.products SET price = 1000 WHERE id = 1;
   ```

   The update replicates to the other nodes, so choose values that are valid on every node.

3. Wait for the apply process to retry, which takes a few seconds, and check that the status is `replicating`. An update on one node can also resume replication on other nodes. In the example, node 3 resumed after the update on node 1.

4. If a subscription is still `down`, repeat the previous steps on that node. In the example, node 2 stopped on node 1's change to `price`, so lower `cost`:

   ```sql
   UPDATE public.products SET cost = 50 WHERE id = 1;
   ```

5. Compare the row on every node to check that they hold the same data. In the example, all three nodes end with `(1000, 50)`. See [Repairing nodes that hold different data](#repairing-nodes-that-hold-different-data) if they differ.

To discard the failing transaction instead, see [Skipping the transaction that stopped replication](#skipping-the-transaction-that-stopped-replication). Skipping leaves the stopped node without that change, so the nodes hold different data.

### Skipping the transaction that stopped replication

Resume replication without changing the resolver by skipping the transaction that PGD can't apply. The resolver stays at `error`, so the next conflict of that type still stops replication. Skipping discards the whole transaction on the stopped node, and the other nodes keep it, so the nodes hold different data until you apply the transaction's effects by hand or decide to leave the difference.

> **Warning**
>
> Skipping discards every change in the transaction on the stopped node, not only the change that conflicted, and leaves that node with different data from the other nodes. Fix the problem on the stopped node where you can, and skip only when no other fix works.

If you need to apply the transaction's effects by hand, save a copy of the transaction before you skip it. See [`bdr.alter_subscription_skip_changes_upto`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/functions/#bdralter_subscription_skip_changes_upto) for how to peek at the transaction and for the warnings that apply.

1. Find the subscription and the commit LSN. The subscription is the one with the status `down` in [Finding the stopped subscription](#finding-the-stopped-subscription). The LSN is the `commit-end lsn` value in the `CONTEXT` line of the error, such as `3/6E7F3CE0` in the sample.

2. On the stopped node, disable the subscription, so that the apply process stops retrying:

   ```sql
   SELECT bdr.alter_subscription_disable('bdr_pgddb_group_1_node_1_node_2');
   ```

3. Skip the transaction up to and including the commit LSN:

   ```sql
   SELECT bdr.alter_subscription_skip_changes_upto(
       'bdr_pgddb_group_1_node_1_node_2', '3/6E7F3CE0'
   );
   ```

4. Enable the subscription:

   ```sql
   SELECT bdr.alter_subscription_enable('bdr_pgddb_group_1_node_1_node_2');
   ```

5. Check that the status is `replicating`, and compare the data on the nodes. The stopped node keeps its own rows and lacks the skipped transaction, so the nodes differ. See [Repairing divergence](#repairing-nodes-that-hold-different-data) to bring them back to identical data.

## Repairing nodes that hold different data

LiveCompare reports rows that differ between nodes, or the same query returns different results on different nodes. Bring nodes back to identical data by comparing them with [LiveCompare](https://www.enterprisedb.com/docs/livecompare/latest/) and applying the fixes that you choose. PGD can't resolve some differences automatically, such as the data left behind when you skip a transaction on one node. LiveCompare reports the differing rows and generates scripts that you can review and apply. See the LiveCompare documentation for how to run a comparison and apply the scripts.

Decide which node holds the correct data before you apply a fix. After you skip a transaction on one node, for example, the other nodes hold the transaction's changes, so you either apply those changes on the stopped node or remove them from the other nodes.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
