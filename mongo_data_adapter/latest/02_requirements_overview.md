---
title: Supported platforms
product: Mongo Foreign Data Wrapper
version: "5"
url: https://www.enterprisedb.com/docs/mongo_data_adapter/latest/02_requirements_overview/
lastModified: 2026-12-02T11:55:52+05:30
---

# Supported platforms

MongoDB Foreign Data Wrapper is supported on the same platforms as EDB Postgres Advanced Server. To determine the platform support for the MongoDB Foreign Data Wrapper, see the [Platform Compatibility page](https://www.enterprisedb.com/platform-compatibility#epas) on the EDB website or [Installing MongoDB Foreign Data Wrapper](https://www.enterprisedb.com/docs/mongo_data_adapter/latest/installing/).

## Supported database versions

This table lists the latest MongoDB Foreign Data Wrapper versions and their supported corresponding EDB Postgres Advanced Server (EPAS), EDB Postgres Extended Server (PGE) and PostgreSQL (PG) versions.

| MongoDB Foreign Data Wrapper | PG 19 | EPAS, PGE, PG 18 | EPAS, PGE and PG 17 | EPAS, PGE and PG 16 | EPAS, PGE and PG 15 | EPAS, PGE and PG 14 |
| ---------------------------- | ----- | ---------------- | ------------------- | ------------------- | ------------------- | ------------------- |
| 5.6.0                        | Y     | Y                | Y                   | Y                   | Y                   | Y                   |
| 5.5.3                        | N     | Y                | Y                   | Y                   | Y                   | Y                   |
| 5.5.2                        | N     | N                | Y                   | Y                   | Y                   | Y                   |
| 5.5.1                        | N     | N                | N                   | Y                   | Y                   | Y                   |
| 5.5.0                        | N     | N                | N                   | N                   | Y                   | Y                   |
| 5.4.0                        | N     | N                | N                   | N                   | Y                   | Y                   |
| 5.3.0                        | N     | N                | N                   | N                   | N                   | Y                   |
| 5.2.10                       | N     | N                | N                   | N                   | N                   | N                   |
| 5.2.9                        | N     | N                | N                   | N                   | N                   | N                   |
| 5.2.8                        | N     | N                | N                   | N                   | N                   | N                   |
| 5.2.7                        | N     | N                | N                   | N                   | N                   | N                   |

> **Note**
>
> While the source code for EDB's MongoDB Foreign Data Wrapper could be used with EDB Postgres Extended Server instances, official support and dedicated packages (for easier installation and management) became available starting with version 5.5.2 and continues for later versions.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
