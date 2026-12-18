---
title: Server Builds
description: Install, connect to, and integrate Server Builds, built from Altinity Stable Builds.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/
lastModified: 2026-12-07T17:08:06Z
---

# Server Builds

Server Builds are the core of EDB Postgres AI for ClickHouse®, providing the ClickHouse® server. EDB builds it from [Altinity Stable Builds](https://docs.altinity.com/altinitystablebuilds/) and delivers it as RPM and DEB packages and a container image, supported by EDB.

For a full breakdown of what's covered and what requires a separate commercial offering, see the [overview](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/) page.

## What ClickHouse® is for

ClickHouse is optimized for workloads where speed beats everything else:

- High-volume analytics where data arrives seconds or minutes ago and must be queryable immediately
- IoT monitoring, ad-tech bidding, fraud detection, and similar time-critical workloads
- User-facing dashboards with thousands of concurrent users on live data
- Sub-second rollups on events, logs, and telemetry
- [Postgres observability](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/), storing and querying metrics from Postgres databases at scale

## Using the ClickHouse® server

- [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/): install the server on Linux or with Docker, as a single node or a multi-node cluster.
- [Getting started](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/getting_started/): connect to ClickHouse after installation and find resources for going further.
- [Connecting to WarehousePG](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/connecting_warehousepg/): read from and write to WarehousePG tables.
- [Integrating with Iceberg catalogs](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/reading_iceberg/): query Apache Iceberg® tables stored in object storage.

## Related products

- [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/): Deploy and manage ClickHouse clusters on Kubernetes.
- [MCP Server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/): Let AI agents query ClickHouse using natural language.
- [pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/): Stream per-query telemetry from Postgres to ClickHouse.
- [pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/): Query ClickHouse tables from Postgres.

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/): Release notes for the ClickHouse® server in EDB Postgres AI for ClickHouse.
* [Overview](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/): How Server Builds are built and distributed, and what's covered in this documentation.
* [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/): Install, configure, and upgrade Server Builds using EDB RPM or DEB packages or the EDB container image.
* [Getting started](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/getting_started/): Connect to ClickHouse after installation and find resources for working with Server Builds.
* [Connecting to WarehousePG](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/connecting_warehousepg/): Read from and write to WarehousePG tables from ClickHouse using the PostgreSQL table function, table engine, or database engine, and read ClickHouse data from WarehousePG using PXF.
* [Integrating with Iceberg catalogs](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/reading_iceberg/): How to connect ClickHouse to an external Iceberg catalog and query data.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
