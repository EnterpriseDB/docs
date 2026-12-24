---
title: MCP Server
description: Install and configure the EDB MCP Server so AI agents and LLM-based tools can query your ClickHouse server using natural language.
product: EDB Postgres AI for ClickHouse® MCP Server
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/
lastModified: 2026-12-07T17:08:06Z
---

# MCP Server

Connect an AI agent to your ClickHouse® server with `edb-clickhouse-mcp` to list databases, describe schemas, and run queries in response to plain-language questions instead of requiring hand-written SQL.

`edb-clickhouse-mcp` is EDB's packaging of the open-source [ClickHouse MCP server](https://github.com/ClickHouse/mcp-clickhouse) for [Model Context Protocol (MCP)](https://www.anthropic.com/news/model-context-protocol), an open standard that lets AI agents call external tools over a common interface. EDB provides RPM, DEB, and container packaging, and a set of opt-in diagnostic tools covered in [Understanding the available tools](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/connecting_ai_agents/#understanding-the-available-tools).

## In this section

- [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/release_notes/)
- [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/)
- [Connecting AI agents with MCP](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/connecting_ai_agents/)

## Related products

- [Server Builds](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/): Install and use the ClickHouse server.
- [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/): Deploy and manage ClickHouse clusters on Kubernetes.

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/release_notes/): Release notes for the MCP Server in EDB Postgres AI for ClickHouse.
* [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/): Install and configure edb-clickhouse-mcp as an RPM package, a DEB package, or a container image.
* [Connecting AI agents with MCP](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/connecting_ai_agents/): Connect AI clients such as Claude Desktop, Claude Code, and Cursor to the EDB MCP Server, and query ClickHouse in natural language.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
