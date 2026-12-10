---
title: Getting started with ClickHouse®
description: Connect to ClickHouse after installation and find resources for working with Server Builds.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/getting_started/
lastModified: 2026-12-07T17:08:06Z
---

# Getting started with ClickHouse®

Connect to your ClickHouse® instance, explore EDB-specific capabilities, and find resources for going further.

## Connecting to ClickHouse®

Once ClickHouse is installed and running, connect using `clickhouse-client`:

```bash
clickhouse-client
```

Check the ClickHouse server version:

```sql
SELECT version();
```

## Integrations

- [Connecting to WarehousePG](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/connecting_warehousepg/): read from and write to WarehousePG tables using the `PostgreSQL` table engine
- [Reading Apache Iceberg® tables](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/reading_iceberg/): query Iceberg tables stored in Amazon S3 or Azure Blob Storage
- [Connecting AI agents with MCP](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/connecting_ai_agents/): let AI agents and LLM-based tools query ClickHouse using the MCP server
- [Monitoring Postgres with pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/monitoring_postgres/): capture per-query execution telemetry from Postgres and analyze it in ClickHouse
- [Querying ClickHouse from Postgres with pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/querying_from_postgres/): run analytics queries on ClickHouse from Postgres without rewriting SQL

## Next steps

- [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/): run ClickHouse clusters on Kubernetes.
- [MCP Server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/): let AI agents query ClickHouse.
- [pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/) and [pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/): connect Postgres to ClickHouse.

## See also

For SQL reference, configuration, and operational guidance beyond what's covered here, refer to the upstream ClickHouse documentation:

- [Creating tables](https://clickhouse.com/docs/guides/creating-tables)
- [Inserting data](https://clickhouse.com/docs/guides/inserting-data)
- [Writing queries](https://clickhouse.com/docs/guides/writing-queries)
- [SQL reference](https://clickhouse.com/docs/sql-reference)
- [Table engines](https://clickhouse.com/docs/engines/table-engines)
- [Server configuration](https://clickhouse.com/docs/operations/server-configuration-parameters/settings)
- [Best practices](https://clickhouse.com/docs/best-practices)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
