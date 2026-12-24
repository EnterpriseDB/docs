---
title: Extensions
description: Postgres extensions that connect Postgres to ClickHouse.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/
lastModified: 2026-12-07T17:08:06Z
---

# Extensions

EDB Postgres AI for ClickHouse® includes Postgres extensions that connect your Postgres databases to ClickHouse. You install them on your Postgres hosts, and they work with a ClickHouse server you run separately.

## pg\_stat\_ch

[pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/) captures per-query execution telemetry from Postgres and streams it to ClickHouse in real time, so you can analyze query performance, cache and WAL activity, and errors with ClickHouse queries.

## pg\_clickhouse

[pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/) is a Postgres foreign data wrapper that lets you run analytics queries on ClickHouse from Postgres without rewriting your SQL.

- [pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/): Capture per-query execution telemetry from Postgres and analyze it in ClickHouse using the pg\_stat\_ch extension.
- [pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/): Run analytics queries on ClickHouse from Postgres without rewriting SQL, using the pg\_clickhouse foreign data wrapper.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
