---
title: Monitoring and evaluating queries
description: Monitor active workloads, execute SQL, and leverage AI-driven optimization tools.
product: WarehousePG Enterprise Manager
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/query-monitor/
lastModified: 2026-12-16T12:03:17Z
---

# Monitoring and evaluating queries

Perform real-time workload monitoring of your WarehousePG (WHPG) queries, identify resource-heavy statements, and manage database sessions with the **Query Monitoring** panel from the left sidebar. To author and tune SQL statements, use the **Query Editor** panel.

> **Note**
>
> Access to **Query Monitoring** and **Query Editor** is governed by user roles.
>
> - Admin/Operator: full visibility, plus the ability to cancel queries and terminate sessions.
> - Viewer: read-only access to **Query Monitoring**. No access to the **Query Editor**, or to cancel queries and terminate sessions.
>
> Refer to the [Role permissions matrix](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/#role-permissions-matrix) for details.

### Identifying and resolving workload bottlenecks

Track real-time execution progress and prevent resource-heavy statements from impacting system stability by using the **Active Queries** tab.

- The header cards show a live breakdown of connection states: **Active**, **Idle**, **Idle in Tx**, **Tx (Abort)**, **Fastpath**, **Disabled**, **Waiting**, and **Blocked**. Focus on **Idle in Tx** and **Waiting**, as they typically indicate application-level leaks or locking contention.
- Identify memory spill activity by reviewing the **Spill Activity** section. The **Queries Spilling**, **Total Spill Size**, and **Total Temp Files** cards indicate queries that are exceeding their memory quotas and writing intermediate data to disk.
- Identify the queries and volume of data reading from and writing to disk by reviewing the **Disk Activity** section, which shows **Disk Read**, **Disk Write**, and **Queries Using Disk**. Show the **Disk Read** and **Disk Write** columns to see the physical disk I/O of each query. These require the `whpg_live_query_plan` extension. See [Viewing query plans](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/live-query-plan/).
- Watch a running query execute by selecting the plan icon (**View live plan**) in its row. The live plan shows each step's progress, row skew across segments, the processes behind the query, and its disk I/O. See [Viewing query plans](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/live-query-plan/).
- Filter the query list by database, user, or resource group using the dropdowns above the table.
- If you have Admin or Operator privileges, use the **Cancel Query** action to gracefully stop a statement consuming excessive resources. The cancel action is disabled for queries in an idle state. You can provide an optional reason when canceling, which is recorded in the WEM audit log.

**Understanding query statuses**

Monitor the real-time state of database connections to identify performance bottlenecks and resource contention.

| Status                      | Description                                                                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Active                      | Queries currently being processed by the CPU.                                                                                                              |
| Idle                        | Established connections waiting for the next command.                                                                                                      |
| Idle in Transaction         | Open transactions waiting for input. Monitor these as they prevent vacuuming and cause table bloat.                                                        |
| Idle in Transaction (abort) | Transactions that have encountered an error and are currently in an aborted state. You must roll back or terminate these sessions to release system locks. |
| Fastpath                    | Sessions executing internal fast-path function calls.                                                                                                      |
| Disabled                    | Connections that have been administratively disabled or are currently restricted from executing new database operations.                                   |
| Waiting                     | Queries blocked while waiting for locks or system resources.                                                                                               |

### Identifying the longest-running queries

Review a ranked list of the slowest queries across the cluster using the **Longest Queries** tab. Use this tab to identify persistent slow queries that require index tuning or query rewriting.

- The tab includes a chart showing the top 50 longest-running queries over time. Use the chart to spot queries that recur with high duration or to correlate performance degradation with cluster events. Queries that appear consistently near the top of the chart are strong candidates for optimization.
- Select the download icon (**Download CSV**) to export the table to a CSV file with the **#**, **Query**, **Username**, **Database**, **Executions**, and average, maximum, minimum, and total time columns. The icon is disabled when the table is empty.

### Reviewing historical queries

Review past query activity with the **Historical Queries** tab.

- Use the **Total Queries**, **Successful**, **Cancelled**, and **Errors** cards to see the cumulative counts for the selected time range.
- Filter the list by status (**Success**, **Error**, or **Cancelled**), user, database, and time range. Each filter accepts several values.
- Select the download icon (**Download CSV**) to export every query that matches the current filters and time range, not only the page you're viewing. The file includes the query, database, user, time, duration in milliseconds, status, and error message for each query.

To review the saved plans of past queries, see [Review historical query plans](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/live-query-plan/#review-historical-query-plans).

### Resolving connection leaks and session bloat

Identify connection leaks and manage dormant processes that consume system slots by accessing the **Sessions** tab.

- Filter sessions by database, user, resource group, or **Active** status using the dropdowns above the table. The **Active** column shows **Yes** or **No** to indicate whether a session is currently executing a command.
- Review the **State** column to see each session's current connection state.
- With the `whpg_live_query_plan` extension, review each session's **OS State**, **Wait Event**, **Processes**, and **CPU Time** to find sessions blocked on a lock, a disk, or the network, including sessions that never reach the executor. WEM marks a session **No CPU progress** when it's active but none of its processes is running and none used CPU since the last refresh. See [Finding stuck and straggling processes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/live-query-plan/#finding-stuck-and-straggling-processes).
- Review the **Application** column to identify which tools (such as `psql`, `pgadmin`, or ETL drivers) are initiating connections and investigate sources of connection spikes.
- If a session is unresponsive or holding critical locks, use the **Terminate Session** action to forcefully close the connection and release all associated system resources. You can provide an optional reason when terminating, which is recorded in the WEM audit log.

### Monitoring background processes

Use the **Background Processes** tab to view internal WHPG background workers and maintenance processes currently running on the cluster.

## Using the Query Editor

The **Query Editor** is a standalone page accessible from the left sidebar. Explore data and analyze execution plans in a read-only environment.

> **Note**
>
> Access to the **Query Editor** is governed by user roles. Admin and Operator roles have full access. Viewer roles have no access to the **Query Editor**.

- Generate execution plans with the **Explain** and **Analyze** buttons. The result appears in two tabs: **Graphical**, which renders a visual graph of the execution steps, and **Raw**, which shows the full text output. The plan view also surfaces key statistics alongside any warnings detected in the plan.
- Identify performance bottlenecks by reviewing the warnings provided in the execution plan. Focus on sequential scans on large tables or missing statistics, which are common causes of slow performance.
- Use the **Format SQL** button to clean up raw SQL for better readability.
- Once a query successfully executes, you can download the entire result set as a CSV file, allowing data portability into spreadsheets or external reporting tools.

> **Important**
>
> To ensure system safety, all queries executed through the **Query Editor** run in read-only mode. Use dedicated database tools for write operations if needed.

### Optimizing queries with the AI Assistant

Use the integrated AI Assistant to accelerate SQL authoring and simplify the debugging of complex performance issues.

> **Note**
>
> The AI Assistant is an optional feature. An administrator must set the **Anthropic API Key** field, under **AI Assistant** in **Runtime Settings**, in the WEM console's **Settings** tab for the assistant to be active. The interface shows **AI Enabled** when it's configured. See [Configuring WEM](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/configuring/#modifying-runtime-settings-using-the-wem-console) for details.

- Bring up the AI Assistant by pressing `Ctrl + K` and ask it to write a query in plain English. The assistant is schema-aware and references your actual table and column names accurately.
- Optimize slow-running statements by providing a slow query statement into the assistant and asking for optimization suggestions. The assistant analyzes join efficiency, index usage, and cluster resource utilization to recommend a more efficient version of your code.
- When a query fails, provide the Postgres error message to the assistant. It explains the failure in plain language and suggests the specific corrections needed to resolve the error.

### Managing query history and results

Manage your recent query activity and retrieve data without re-executing heavy statements with the **Results** subtab within the **Query Editor**.

- View results from recent queries, including execution time, row count, and status.
- Use the **Copy to Editor** action to reload a previous query into the editor for further tuning, or **View Results** to inspect its output directly.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
