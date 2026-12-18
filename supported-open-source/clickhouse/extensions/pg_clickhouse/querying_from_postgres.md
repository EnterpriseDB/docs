---
title: Querying ClickHouse® from Postgres with pg_clickhouse
description: Run analytics queries on ClickHouse from Postgres without rewriting SQL, using the pg_clickhouse foreign data wrapper.
product: pg_clickhouse
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/querying_from_postgres/
lastModified: 2026-12-07T17:08:06Z
---

# Querying ClickHouse® from Postgres with pg\_clickhouse

Run analytics queries on ClickHouse® from Postgres without rewriting your SQL. pg\_clickhouse is a foreign data wrapper, so you connect Postgres to ClickHouse, import the tables you want to query, and query them like local tables. Before you start, [install pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/installing/) on your Postgres instance.

## Connecting to ClickHouse®

After installing the extension, connect it to your ClickHouse server by creating a foreign server that uses the `clickhouse_fdw` foreign data wrapper, mapping your Postgres user to a ClickHouse user, and importing the ClickHouse tables you want to query with `IMPORT FOREIGN SCHEMA`. The foreign server supports the `binary` driver, which uses the ClickHouse native protocol, and the `http` driver, which uses the HTTP interface.

The [upstream tutorial](https://github.com/ClickHouse/pg_clickhouse/blob/main/doc/tutorial.md) walks through each step with a complete example, from importing tables to running aggregate queries and joins. The [upstream reference](https://github.com/ClickHouse/pg_clickhouse/blob/main/doc/pg_clickhouse.md) lists the foreign server, user mapping, and foreign table options.

## Checking that queries are pushed down

Use `EXPLAIN` to see where a query runs. A `Foreign Scan` at the root of the plan means pg\_clickhouse pushed the entire query down to ClickHouse. Queries that aren't fully pushed down run partly in Postgres, which can be slower on large tables. See the [upstream README](https://github.com/ClickHouse/pg_clickhouse) for the current pushdown coverage.

## Next steps

- [ClickHouse server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/): configure and operate the ClickHouse side.
- [pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/): stream Postgres query telemetry to ClickHouse.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
