---
title: MCP Server release notes for EDB Postgres AI for ClickHouse® 26.8.15.10
description: Release notes for the MCP Server in EDB Postgres AI for ClickHouse 26.8.15.10.
product: EDB Postgres AI for ClickHouse® MCP Server
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/release_notes/rel_notes26_8_15_10/
lastModified: 2026-12-07T17:08:06Z
---

# MCP Server release notes for EDB Postgres AI for ClickHouse® 26.8.15.10

Released: 6 October 2026

The MCP Server updates in EDB Postgres AI for ClickHouse® 26.8.15.10.

| Type           | Description                                                                                                                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Upstream merge | Synced to upstream [v0.7.0](https://github.com/ClickHouse/mcp-clickhouse/releases/tag/v0.7.0), from `v0.4.1`. Highlights include connection caching, query cancellation, `Host` and `Origin` validation for HTTP and SSE, and named query parameters on `run_query`. Requires clickhouse-connect 1.x. See the upstream release notes for the full list of changes. |
| Feature        | Added Debian 13 `.deb` packages for `amd64` and `arm64`, published alongside the RPM packages.                                                                                                                                                                                                                                                                     |
| Change         | `CLICKHOUSE_SECURE` now accepts only `true` or `false`, and `CLICKHOUSE_VERIFY` accepts only `true`, `false`, or `proxy`. Other values fail at startup.                                                                                                                                                                                                            |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
