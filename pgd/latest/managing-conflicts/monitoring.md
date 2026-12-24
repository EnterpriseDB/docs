---
title: Monitoring conflicts
description: How to report on logged conflicts, check nodes for divergence with LiveCompare, and see how conflicts were resolved.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/monitoring/
lastModified: 2026-12-10T22:04:34Z
---

# Monitoring conflicts

Keep your data consistent across nodes by finding conflict problems early. After you've [prepared your cluster for conflicts](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/), report on conflicts and check nodes for divergence on a schedule, and share the results with the application team.

## Reporting on logged conflicts

Find the tables that conflict repeatedly by summarizing the conflicts that each node logged to [`bdr.conflict_history`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/catalogs-visible/#bdrconflict_history). Each node logs only its own conflicts, so run the report with [`bdr.run_on_all_nodes`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/functions/#bdrrun_on_all_nodes) to get the result from every node in one session. The report needs [conflict logging](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-conflict-logging) enabled on each node. Calling the function needs the `bdr_superuser` role. The function runs the query with the privileges of the user in each node's connection string, and that user needs the [`bdr_read_all_conflicts`](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/security/pgd-predefined-roles/#bdr_read_all_conflicts) role to see conflicts on all tables. Share the results with the application owners, so they can change the application to avoid the conflicts.

PGD doesn't log a conflict that stops replication, such as one whose resolver is `error` or a DDL command that can't apply because it refers to a missing role. The transaction can't commit, so the conflict leaves nothing in `bdr.conflict_history`. Find these errors in the Postgres log of the node that applies the changes. See [Resuming replication that has stopped](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/#resuming-replication-that-has-stopped).

To list every conflict logged in the last day, run the report without a threshold:

```sql
SELECT n->>'node_name'           AS node_name,
       t->>'nspname'             AS nspname,
       t->>'relname'             AS relname,
       t->>'conflict_type'       AS conflict_type,
       t->>'conflict_resolution' AS conflict_resolution,
       (t->>'count')::int        AS count
  FROM jsonb_array_elements(bdr.run_on_all_nodes($$
           SELECT nspname, relname, conflict_type, conflict_resolution, count(*)
             FROM bdr.conflict_history
            WHERE local_time > now() - interval '1 day'
            GROUP BY 1, 2, 3, 4
       $$)::jsonb) AS n,
       jsonb_array_elements(n->'response'->'command_tuples') AS t
 ORDER BY count DESC;
```

```output title="Output"
 node_name | nspname | relname | conflict_type | conflict_resolution | count
-----------+---------+---------+---------------+---------------------+-------
 node1     | public  | orders  | insert_exists | apply_remote        |     1
 node2     | public  | orders  | insert_exists | skip                |     1
 node3     | public  | orders  | insert_exists | apply_remote        |     1
(3 rows)
```

To flag only the conflicts that repeat, list those that each node logged at least a set number of times in the last hour:

```sql
SELECT n->>'node_name'           AS node_name,
       t->>'nspname'             AS nspname,
       t->>'relname'             AS relname,
       t->>'conflict_type'       AS conflict_type,
       t->>'conflict_resolution' AS conflict_resolution,
       (t->>'count')::int        AS count
  FROM jsonb_array_elements(bdr.run_on_all_nodes($$
           SELECT nspname, relname, conflict_type, conflict_resolution, count(*)
             FROM bdr.conflict_history
            WHERE local_time > now() - interval '1 hour'
            GROUP BY 1, 2, 3, 4
           HAVING count(*) >= 100
       $$)::jsonb) AS n,
       jsonb_array_elements(n->'response'->'command_tuples') AS t
 ORDER BY count DESC;
```

```output title="Output"
 node_name | nspname | relname | conflict_type | conflict_resolution | count
-----------+---------+---------+---------------+---------------------+-------
 node1     | public  | orders  | insert_exists | apply_remote        |   214
 node3     | public  | orders  | insert_exists | apply_remote        |   203
 node2     | public  | orders  | insert_exists | skip                |   187
(3 rows)
```

The second example uses a threshold of 100 conflicts in an hour. Choose a window and threshold that fit your workload, by running the report with a low threshold for a few days to see how many conflicts your cluster logs normally. The report lists only nodes that reached the threshold. A node that returns an error, such as one that's down, is also missing from the output, so check node status separately.

If you enabled logging to the Postgres log, each conflict also appears there as a line that starts with `CONFLICT:`. See [Enabling conflict logging](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-conflict-logging) for a sample entry and where Postgres writes it. Search the log, or alert on that text in your log monitoring tool, to find conflicts without querying each node. The log lines don't include the conflicting rows. For those, query `bdr.conflict_history`.

For more ways to monitor conflicts, see [Using the PGD Monitor](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/pgd-monitor/) and [Monitoring through SQL](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/sql/). The PGD Monitor endpoints include conflict metrics, such as the rate of conflicts and apply errors, so you can watch for spikes without querying each node.

## Identifying the nodes behind a conflict

See which subscription delivered a conflicting change and which node wrote the local row by joining the conflict history to the subscription and node views:

```sql
SELECT s.sub_name, s.origin_name, s.target_name,
       c.local_time, c.conflict_type, c.conflict_resolution,
       c.nspname, c.relname,
       c.local_tuple, c.remote_tuple, c.apply_tuple,
       n.node_name AS local_tuple_node, c.local_tuple_commit_time
  FROM bdr.conflict_history c
 INNER JOIN bdr.subscription_summary s ON s.sub_id = c.sub_id
  LEFT JOIN bdr.node_summary n ON n.node_seq_id = c.local_tuple_node_id
 ORDER BY c.local_time;
```

The `origin_name` column is the node that sent the change, and `target_name` is the node that logged the conflict. The `local_tuple_node` and `local_tuple_commit_time` columns are empty if the local row is frozen or isn't set. For a readable view of row conflicts without the joins, query [`bdr.conflict_history_summary`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/catalogs-visible/#bdrconflict_history_summary).

## Checking for divergence with LiveCompare

Check that every node holds the same data by running LiveCompare on a schedule, as some conflicts leave nodes with different data. LiveCompare comes with the PGD stack and can compare any pair of PGD nodes. By default, it compares all replicated tables and reports differences. You can limit checks to a few tables or a section of rows, and it can monitor incoming rows continuously. Differences can be rechecked over time to allow for eventual consistency. See the [LiveCompare](https://www.enterprisedb.com/docs/livecompare/latest/) documentation for setup.

## Checking how conflicts were resolved

See which change PGD kept for a conflict by reading the conflict history for the table. The history shows the conflict type, how PGD resolved it, and the rows involved. Run it on each node, because every node logs only its own conflicts:

```sql
SELECT local_time, conflict_type, conflict_resolution,
       local_tuple, remote_tuple, apply_tuple
  FROM bdr.conflict_history
 WHERE relname = 'orders'
 ORDER BY local_time DESC
 LIMIT 10;
```

```output title="Output"
          local_time           |    conflict_type     | conflict_resolution |    local_tuple    |   remote_tuple    |    apply_tuple
-------------------------------+----------------------+---------------------+-------------------+-------------------+-------------------
 2026-10-05 14:11:59.654221+00 | update_pkey_exists   | skip                | {"pk":3,"val":10} | {"pk":3,"val":20} | {"pk":3,"val":20}
 2026-10-05 14:11:55.215074+00 | update_origin_change | apply_remote        | {"pk":2,"val":20} | {"pk":3,"val":20} | {"pk":3,"val":20}
 2026-10-05 14:08:46.441119+00 | update_pkey_exists   | skip                | {"pk":6,"val":8}  | {"pk":6,"val":9}  | {"pk":6,"val":9}
 2026-10-05 14:08:46.440777+00 | update_missing       | apply_remote        |                   | {"pk":6,"val":9}  | {"pk":6,"val":9}
(4 rows)
```

The `local_tuple` column is the row that was on the node, and `remote_tuple` is the incoming row.

If a table uses [column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#column-level-conflict-detection), PGD resolves concurrent changes to a row column by column, and the conflict history doesn't record these resolutions. To see when each column last changed, and so which change won, read the table's timestamp column:

```sql
SELECT id, cts::text FROM orders WHERE id = 1001;
```

```output title="Output"
  id  |                                                                                    cts
------+-------------------------------------------------------------------------------------------------------------------------------------------------------------------------
 1001 | {source: current, default: 2026-10-05 14:51:58.739339+00, map: [1 : 2026-10-05 14:51:58.739339+00, 2 : 2026-10-05 14:52:29.162533+00, 3 : 2026-10-05 14:52:27.194697+00]}
(1 row)
```

Each entry in `map` is a column number, in table order, followed by the time that column last changed. Here, column 1 (`id`) last changed when the row was inserted, and columns 2 (`customer`) and 3 (`status`) changed later, each on a different node. The timestamp shows when a column changed, not the value that lost.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
