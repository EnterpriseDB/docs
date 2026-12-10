---
title: pg_clickhouse
description: Run analytics queries on ClickHouse from Postgres without rewriting SQL, using the pg_clickhouse foreign data wrapper.
product: pg_clickhouse
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/
lastModified: 2026-12-07T17:08:06Z
---

# pg\_clickhouse

Run analytics queries on ClickHouse® from Postgres without rewriting your SQL, using pg\_clickhouse, EDB's build of the [open-source Postgres extension](https://github.com/ClickHouse/pg_clickhouse) of the same name. pg\_clickhouse is a foreign data wrapper (FDW) that exposes ClickHouse tables as foreign tables in Postgres. It pushes `WHERE` clauses, joins, and aggregate expressions down to ClickHouse, so the analytical work runs there and Postgres receives only the results.

## In this section

- [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/release_notes/)
- [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/compatibility/)
- [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/installing/)
- [Querying ClickHouse® from Postgres](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/querying_from_postgres/)

## Related products

- [Server Builds](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/): Install and use the ClickHouse server.
- [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/): Deploy and manage ClickHouse clusters on Kubernetes.
- [pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/): Stream per-query telemetry from Postgres to ClickHouse.

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/release_notes/): Release notes for the pg\_clickhouse in EDB Postgres AI for ClickHouse.
* [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/compatibility/): Platforms, Postgres versions, and Postgres distributions supported by pg\_clickhouse.
* [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/installing/): Install the pg\_clickhouse extension on your Postgres instance.
* [Querying ClickHouse® from Postgres](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/querying_from_postgres/): Run analytics queries on ClickHouse from Postgres without rewriting SQL, using the pg\_clickhouse foreign data wrapper.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
