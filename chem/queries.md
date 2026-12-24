---
title: Working with queries and database objects
description: Monitor running queries, run SQL, and browse database objects with Enterprise Manager for ClickHouse (CHEM).
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/queries/
lastModified: 2026-12-16T11:16:45Z
---

# Working with queries and database objects

Find the queries that slow down your ClickHouse® cluster, stop the ones that run too long, and test the changes that fix them. Use **Query Monitoring** to watch the workload, **Query Editor** to write and tune SQL, and **Database Objects** to inspect the tables behind a slow query.

> **Note**
>
> **Query Monitoring** and **Query Editor** work with the ClickHouse server in `CLICKHOUSE_URL`, so they show and act on the queries of that server. If you monitor a cluster, queries that run on the other nodes of the cluster don't appear. **Database Objects** reads every replica when you select a cluster in the header.

## Monitoring queries

Monitor the queries that are running on your server, and review past queries, with the **Query Monitoring** page on the left sidebar.

### Finding and stopping resource-heavy queries

Catch a statement that holds up the server with the **Active Queries** tab:

- Review each running query's **Query ID**, **User**, client **Address**, **Elapsed** time, and the **Query** text. The list is sorted so that the longest-running queries come first.
- Narrow the list by entering text in **Filter queries**. Select **Refresh** to update the list, and use the column selector to show or hide columns.
- Select **Kill** in the row of a query to stop it. CHEM waits until the server stops the query and then shows the result next to the button. Stop a query when it blocks others or has run much longer than you expect.

### Reviewing past queries

Investigate a slowdown or failure after the fact with the **Historical Queries** tab. The tab reads the `system.query_log` table of the server, so the query log needs to be enabled on the server:

- Choose a period from the list, from the last 15 minutes up to the last 30 days, or choose a custom start and end time with the date picker. The last 24 hours is the default.
- Select **Search** to list the queries that finished or failed in that period, newest first. Each row shows the **Event time**, **Query ID**, **User**, **Kind**, **Type**, **Duration (ms)**, and the **Query**.
- Filter the table by **User**, **Kind**, or **Type** to isolate a subset. Use **Type** to separate finished queries from queries that failed before or during execution.
- Select a **Query ID** to read the full statement and its details.
- Select the code icon in a row to load that statement into the editor and run it again or tune it.

## Running queries

Write, run, and tune SQL against your server with the **Query Editor** page on the left sidebar.

> **Important**
>
> Statements that you run in the editor run with the privileges of the ClickHouse user in `CLICKHOUSE_URL`, and they aren't limited to reading data. Use a ClickHouse user with only the privileges that your team needs.

### Running a statement

Run a query and inspect the result from the **Editor** tab:

- Choose the database that the statements run against from the **Database** list. The list shows the server default until you choose one, and CHEM remembers your choice. The editor suggests table and column names while you type.
- Select the run icon, or press Ctrl+Enter or Cmd+Enter, to run the text in the editor. Select **Cancel** to stop a statement that's running. Enter several statements, separated by semicolons, to run them in order.
- Select the paint roller icon to clean up the text for readability, and **Clear** to empty the editor.
- Review the result in **Data Output**. When you run several statements, each one that returns rows gets its own **Query** tab. Select the code icon, next to the copy and download icons, to see the statement behind a tab.
- Check the `#` column, which numbers the rows of the result. Double-click a cell to open the full value of a long entry.
- Select the copy icon to copy the current page to the clipboard, or the download icon to save it. Move through large results with the paging controls, and choose how many rows to show on a page, from 10 to 1,000.
- Review the **Messages** tab when a statement fails or returns no rows, because it shows the output and the error of each statement.

The editor keeps one ClickHouse session for as long as you stay on the page, so `SET`, `USE`, and temporary tables apply to the statements that follow.

CHEM applies server-side limits to the statements that you run in the editor. By default, a statement stops after 25 seconds. To change the limits, set `CHEM_QUERY_EDITOR_MAX_EXECUTION_TIME` and `CHEM_QUERY_EDITOR_MAX_MEMORY_USAGE` in `chem.conf`. See [Configuration parameters](https://www.enterprisedb.com/docs/chem/reference/#query-editor-and-alerting).

> **Note**
>
> Sessions expire after 30 minutes of inactivity. Save the SQL that you're working on in the editor regularly.

### Analyzing how a query runs

Find out why a statement is slow before you run it again by using the plan view:

- Select the **Explain** icon to see the execution plan of the statement without running it. To choose another kind of explanation, open the **Explain Options** list with the arrow next to the icon and select one of the following:
  - **Plan:** The steps of the execution plan, which CHEM shows by default.
  - **Pipeline:** The processors of the execution pipeline that runs the statement.
  - **AST:** The abstract syntax tree that ClickHouse parses from the statement.
  - **Syntax:** The statement after ClickHouse applies its syntax optimizations.
  - **Estimate:** The estimated number of rows, marks, and parts that the statement reads from each table.
- Read a plan in the **Graphical** tab as a graph of its steps, or in the **Raw** tab as text. If CHEM finds problems in the plan, a **Warnings** tab lists each one with its severity, node type, and category. Review the warnings first, because they point to the likely cause of a slow statement.
- Select the copy icon or the download icon to copy the plan or save it as a file.

### Reusing earlier statements

Find a statement that you ran before with the **History** tab. CHEM keeps the 200 most recent statements of each user:

1. Search by query text or database, and filter by **Success**, **Failed**, or **Cancelled**.
2. Review each entry's **Executed At** time, **Database**, **Query**, **Execution Time**, **Rows**, and **Status**. Hover over a **Failed** status to read the error message.
3. In the **Actions** column, select the **View Query** icon to read a statement in full, the **Copy to Editor** icon to load it into the **Editor** tab, or the **Delete** icon to remove the entry from your history.

## Browsing database objects

Explore the structure and size of your data, and find tables that need attention, with the **Database Objects** page on the left sidebar:

- Choose a database from the **Database** list. Each entry shows the size of the database, and system databases aren't listed. Select **Refresh** to reload the page.
- Check the cards at the top for the number of **Tables**, **Distributed** tables, **Materialized Views**, **Integrations** by engine, and **Dictionaries**, and the compressed **Size** of the database with its compression ratio.
- Select a cluster in the header to see data from every replica. Without a cluster, the page shows only the server that CHEM connects to.

### Reviewing tables

Use the **Tables** tab to review every table in the database:

- Review each table's **Engine**, **Sorting key**, **Partition key**, **TTL**, **Rows**, **Size**, compression **Ratio**, and number of **Parts**. A large part count points to a table that merges can't keep up with.
- Filter by table name, engine, or minimum size. Switch **Scope** between **Per shard**, which shows the row count of each shard, and **Per node**, which lists every replica separately.
- Select a table to open its details. The **Columns** tab shows each column's type, compressed size, and compression ratio, so you find the columns that cost the most space. The **Parts** tab lists the data parts with their partition, rows, size on disk, and ratio.

Use the **Distributed** tab to check how distributed tables map to your cluster. Each row shows the table, its cluster, the local table that it reads from, its sharding key, and its size on each shard.

### Checking materialized views and integrations

Find views that fail or slow down inserts with the **Materialized Views** tab:

- Review each view's **Source** tables, **Target** table, number of **Runs**, **Failures**, average run time, and **Last error**.
- Select **With failures only** to list only the views that fail. If the page reports that run statistics are unavailable, enable `system.query_views_log` on the server.

Check the tables that read from external systems with the **Integrations** tab:

- Review the **Integration tables**, which list each table with its engine and definition.
- Review the **Kafka consumers** for each consumer's topics, offsets, messages read, last poll and commit, and exceptions with the last error. Investigate consumers that report exceptions or show an old last poll.
- Review the **Distributed send queue** for the pending and broken files of each distributed table. Investigate tables with broken files.

### Reviewing partitions and detached parts

Find tables whose layout hurts performance with the **Partitions** tab. Review the partitions of each table by node, with their **Parts**, **Rows**, **Size**, and **Last write**. Sort by parts to find the partitions that have too many. The list shows the partitions with the most parts, and it tells you when it leaves some out.

Review **Detached parts** for parts that ClickHouse removed from service, with the node, table, reason, and count. Investigate them before you reattach them.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
