---
title: pg_stat_ch
description: Capture per-query execution telemetry from Postgres and analyze it in ClickHouse using the pg_stat_ch extension.
product: pg_stat_ch
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/
lastModified: 2026-12-07T17:08:06Z
---

# pg\_stat\_ch

Capture per-query execution telemetry from Postgres and stream it to ClickHouse® in real time using pg\_stat\_ch, EDB's build of the [open-source Postgres extension](https://github.com/ClickHouse/pg_stat_ch) of the same name. pg\_stat\_ch instruments Postgres query execution and error reporting through a background worker, capturing every statement, including `SELECT`, `INSERT`, `UPDATE`, `DELETE`, and utility statements such as `COPY` and `VACUUM`, with no changes to application code, buffering events in shared memory and flushing them to ClickHouse over the native protocol, either on a fixed interval or on demand.

Keeping enough per-query telemetry, at enough detail, for long enough to debug a problem gets expensive fast inside Postgres itself. Instead of aggregating statistics inside Postgres, pg\_stat\_ch exports raw events and lets ClickHouse handle the analytical workload through materialized views, opening up investigations that are impractical with aggregated statistics alone:

- **Root-causing slow queries fast**, down to the exact SQL, application, and parameters responsible, without needing to reproduce the issue.
- **Diagnosing buffer cache and disk-spill pressure**, spotting queries whose working set no longer fits in memory or that spill sorts and hashes to disk.
- **Tracking WAL footprint before it becomes replication lag**, at the individual query level rather than after the fact.
- **Telling whether JIT compilation is helping or hurting** a given query, rather than assuming.
- **Attributing load by application, user, and database**, useful for chargeback and spotting a noisy neighbor.
- **Catching errors outside normal query paths**, including failed `DDL`, `COPY`, and `VACUUM` statements, not just DML.
- **Spotting parallel query starvation**, when queries plan for parallelism but don't get the workers.

## In this section

- [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/release_notes/)
- [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/compatibility/)
- [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/installing/)
- [Monitoring Postgres with pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/monitoring_postgres/)

## Related products

- [Server Builds](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/): Install and use the ClickHouse server.
- [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/): Deploy and manage ClickHouse clusters on Kubernetes.
- [pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/): Query ClickHouse tables from Postgres.

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/release_notes/): Release notes for the pg\_stat\_ch in EDB Postgres AI for ClickHouse.
* [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/compatibility/): Platforms, Postgres versions, and Postgres distributions supported by pg\_stat\_ch.
* [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/installing/): Configure ClickHouse, then install and configure the pg\_stat\_ch extension on your Postgres installation.
* [Monitoring Postgres with pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/monitoring_postgres/): Capture per-query execution telemetry from Postgres and analyze it in ClickHouse using the pg\_stat\_ch extension.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
