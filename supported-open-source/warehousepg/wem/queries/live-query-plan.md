---
title: Viewing query plans
description: Watch the execution plan, processes, and disk I/O of a running query in WarehousePG Enterprise Manager, find skew and stuck processes while the query runs, and review the saved plans of past queries.
product: WarehousePG Enterprise Manager
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/live-query-plan/
lastModified: 2026-12-16T12:03:17Z
---

# Viewing query plans

Watch a running query execute to follow its progress through the plan, see how many rows each step has processed, and check whether work is spread evenly across the segments, without waiting for the query to finish or stopping it to run `EXPLAIN ANALYZE`. You open the live plan from **Active Queries**.

## Prerequisites

- The [`whpg_live_query_plan` extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/live-query-plan/) is installed on your WarehousePG cluster. Historical query plans and the details of each step need version 1.1.0 or later.
- Sign in to WEM with a role that can see the queries you want to watch. With the **Viewer** role, you can open the plans of your own queries only. See [Defining role-based access control](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/system-access/management/#defining-role-based-access-control).

## Watching a running query

Go to **Query Monitoring** > **Active Queries** and select the plan icon (**View live plan**) in the row of a running query to open its live plan. The icon is disabled for queries that aren't running.

The dialog refreshes every two seconds until the query ends, then keeps showing its last state. When the backend goes idle or the query ends, the dialog says so and stops refreshing.

A query has a plan once it starts running. While it's planning, queued, or waiting on a lock, the dialog waits and shows the plan when the query starts.

Some queries never get a plan, and the dialog keeps waiting for them:

- Utility commands, such as `CREATE TABLE`, `CREATE TABLE ... AS`, `CREATE INDEX`, `COPY`, and `VACUUM`.
- Statements that run inside a function. Only the outer statement has a plan.
- Queries that start while the plan registry is full. To add slots, raise [`whpg_live_query_plan.max_slots`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/).

## Reading the plan

The **Plan** tab draws the plan as a graph of boxes. Each box is a step of the plan.

Each step is colored by its slice. A step stays white until a process reports it. A white step can also belong to a slice that has already finished and no longer reports counters. The header of each slice shows a pulse while its steps run and a check mark once they have all finished. The corner of a running step shows the longest elapsed time of a step in its slice. A finished step shows the time it took.

**Actual rows** is the number of rows processed so far, summed over all segments. Counters are approximate and update as each step processes rows, so a running step can appear to pause. While a step runs, **Estimated completion** compares the actual rows with the planner's estimate for the whole step, scaled by the number of segments. It disappears when the step finishes, because stale statistics can make a finished step differ from 100 percent.

### Reading step details

Select a step to expand it. The step lists its details, such as its sort key, group key, join condition, and filter. WEM reads them from the plan that the query is running, through the extension, so it doesn't run `EXPLAIN` again. **Planner** in the **General Information** card shows the planner that ran the statement.

Step details need version 1.1.0 or later of the [`whpg_live_query_plan` extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/live-query-plan/). With an older version, the live plan still shows, but its steps have no details and **Planner** reads **Not available**. See [Upgrading the live query plan extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/upgrading/#upgrading-the-live-query-plan-extension).

### Spotting problem values

The live and historical plans color a value yellow when it's worth checking and red when it points to a serious problem:

| Value                                                   | Yellow                                          | Red                               |
| ------------------------------------------------------- | ----------------------------------------------- | --------------------------------- |
| Status                                                  | Waiting, or idle in a transaction               | Aborted                           |
| Spill and temporary blocks                              | Any                                             | 1 GiB or more (a block is 32 KiB) |
| I/O wait                                                | Any                                             | —                                 |
| Stragglers                                              | A slice has fewer active segments than its peak | —                                 |
| Skew in CPU, memory, disk, and rows                     | The busiest segment is 1.5 times the average    | 2 times the average or more       |
| Share of the work of a slice, with three or more slices | 50%                                             | 80%                               |

### Using the controls and cards

Use **Expand all** and **Collapse all** to open or close every step at once. Use **Full canvas** to enlarge the plan, and **Fill the browser window** or **Restore size** to resize the dialog.

To the right of the plan, three cards show details of the query:

| Card                    | Shows                                                                          |
| ----------------------- | ------------------------------------------------------------------------------ |
| **General Information** | Status, user, database, workload, coordinator PID, and planner.                |
| **Timing**              | Run time, queued time, submission time, and CPU time.                          |
| **Resources**           | Memory, spill, and disk read and write, with a rate once two refreshes are in. |

When the query waits on a lock or blocks others, a **Locks and Blocks** section lists them.

Use the **Tables** tab to see the tables the plan reads, the **Query** tab to copy the whole statement, and the **I/O** tab to see disk read and write and block counters per segment, including shared and temporary blocks.

## Checking for skew

Skew means a few segments process much more data than the others, so the query waits for them to finish. Follow these steps to check a running query for skew.

1. Check the **Row skew** at the bottom of a step. It's yellow above 33 percent and red from 50 percent.
2. Select the step, one of the boxes in the plan graph, to expand it. If **Top segments by rows** shows one segment with far more rows than the others, the data isn't evenly distributed across the segments.
3. Compare it with **Slowest segments by time**. A segment that's slow but isn't among the segments with the most rows is slow for another reason. Find its process on the **Processes** tab in the live plan dialog. See [Finding stuck and straggling processes](#finding-stuck-and-straggling-processes).

> **Note**
>
> **Top segments by rows** and **Slowest segments by time** list up to 5 segments each by default, set by [`whpg_live_query_plan.summary_max_segments`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/). On a large cluster, the lists don't include every segment, but the totals, the skew, and the number of segments that spilled still cover all of them.

## Finding stuck and straggling processes

Use the **Processes** tab in the live plan dialog to find out why a query is slow. It lists the operating system processes behind the query, with their host, segment, slice, state, CPU, I/O wait, memory, and disk I/O.

- The tab ranks the **Top 5 slices** by CPU time, memory, or disk I/O. Use the option list to change the ranking.
- The slice table shows the highest value of a slice in **CPU max**, **Memory max**, and **Disk max**. **CPU skew**, **Memory skew**, and **Disk skew** divide that value by the slice average. A value of 1.00x means an even load. A high value means one process does most of the work.
- A slice with fewer active segments than the cluster indicates [data skew](#checking-for-skew): most segments have finished and a few stragglers remain.
- A process is marked **No CPU progress** when it isn't running and has used no CPU for several refreshes in a row. Idle processes in the upper slices wait for the slices below them, which is normal. Look at the idle processes in the slice furthest down the plan.

CPU and I/O are measured from the start of the statement, not from the start of the backend process, so a reused backend doesn't show its earlier history.

## Review historical query plans

Review the saved plans of past queries on the **Historical Query Plan** tab of **Query Monitoring**. Make sure ClickHouse is [installed](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/observability-stack/), configured, and reachable. WEM saves each plan in the `query_plan_history` table of its ClickHouse database for 30 days. It collects the plans of statements from every database in the cluster.

> **Note**
>
> Plan history needs the gateway collector that WEM manages. It doesn't collect plans when you set an external gateway with [`OTEL_GATEWAY_ENDPOINT`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#otel-collector).

Plan history is off by default. To collect plans:

1. As an admin, go to **Management** > **Settings** > **Runtime Settings**, and turn on **Plan History** under **Historical Query Plan**.
2. To choose which plans are saved, set a minimum run time on the WarehousePG cluster. WEM saves the plan of a statement only if it runs at least that long. As `gpadmin` on the coordinator:

   1. Check the current values:

      ```shell
      gpconfig -s whpg_live_query_plan.export_min_duration
      gpconfig -s whpg_live_query_plan.otlp_endpoint
      ```

   2. Set them:

      ```shell
      gpconfig -c whpg_live_query_plan.export_min_duration -v 1000
      gpconfig -c whpg_live_query_plan.otlp_endpoint -v 'http://127.0.0.1:4319'
      ```

      - `export_min_duration`: the minimum run time, in milliseconds. Faster statements are skipped. For example, `1000` saves the plans of statements that run for a second or longer.
      - `otlp_endpoint`: where the extension exports the plans. Use the address of the collector's plan receiver on the coordinator, `http://127.0.0.1:4319` by default. The receiver listens on the coordinator only, so the address must be local to it.

   3. Restart the cluster, so the extension starts exporting:

      ```shell
      gpstop -raf
      ```

   See [Live query plan extension reference](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/#extension-parameters).

Once plans are collected, open the **Historical Query Plan** tab and select the plan icon (**View plan**) in a row to open the plan of that query. Filter the list by user and database, and by time range. For how to read a plan, see [Reading the plan](#reading-the-plan). Row counts in a saved plan can be lower than the final result, because they stop at the last sample taken while the query ran. Viewers see only the plans of their own queries.

## Monitoring disk activity and sessions

The live query plan extension also helps you find problems outside the live plan dialog:

- To find the queries that read or write the most data, compare **Disk Read** and **Disk Write** across the queries on **Active Queries**. WEM reads the disk activity of at most 25 queries per refresh, and only while a disk column is visible.
- To find sessions blocked on a lock, a disk, or the network, including sessions that never reach the executor, check **OS State**, **Wait Event**, and **CPU Time** on the **Sessions** tab. WEM marks a session **No CPU progress** when it's active but none of its processes is running and none used CPU since the last refresh.

For the other **Active Queries** and **Sessions** features, see [Monitoring and evaluating queries](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/query-monitor/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
