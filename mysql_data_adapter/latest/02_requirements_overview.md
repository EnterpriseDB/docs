---
title: Supported platforms
product: MySQL Foreign Data Wrapper
version: "2"
url: https://www.enterprisedb.com/docs/mysql_data_adapter/latest/02_requirements_overview/
lastModified: 2026-12-02T11:55:52+05:30
---

# Supported platforms

The MySQL Foreign Data Wrapper is supported on the same Linux platforms as EDB Postgres Advanced Server. To determine the platform support for the MySQL Foreign Data Wrapper, you can either refer to the platform support for EDB Postgres Advanced Server on the [Platform Compatibility page](https://www.enterprisedb.com/platform-compatibility#epas) on the EDB website or refer to [Installing MySQL Foreign Data Wrapper](https://www.enterprisedb.com/docs/mysql_data_adapter/latest/installing/).

## Supported database versions

This table lists the latest MySQL Foreign Data Wrapper versions and their supported corresponding EDB Postgres Advanced Server (EPAS), EDB Postgres Extended Server (PGE), and PostgreSQL (PG) versions.

| MySQL Foreign Data Wrapper | PG 19 | EPAS, PGE and PG 18 | EPAS, PGE and PG 17 | EPAS, PGE and PG 16 | EPAS, PGE and PG 15 | EPAS, PGE and PG 14 |
| -------------------------- | ----- | ------------------- | ------------------- | ------------------- | ------------------- | ------------------- |
| 2.10.0                     | Y     | Y                   | Y                   | Y                   | Y                   | Y                   |
| 2.9.3                      | N     | Y                   | Y                   | Y                   | Y                   | Y                   |
| 2.9.2                      | N     | N                   | Y                   | Y                   | Y                   | Y                   |
| 2.9.1                      | N     | N                   | N                   | Y                   | Y                   | Y                   |
| 2.9.0                      | N     | N                   | N                   | N                   | Y                   | Y                   |
| 2.8.0                      | N     | N                   | N                   | N                   | Y                   | Y                   |
| 2.7.0                      | N     | N                   | N                   | N                   | N                   | Y                   |
| 2.6.1                      | N     | N                   | N                   | N                   | N                   | Y                   |
| 2.6.0                      | N     | N                   | N                   | N                   | N                   | N                   |
| 2.5.5                      | N     | N                   | N                   | N                   | N                   | N                   |
| 2.5.4                      | N     | N                   | N                   | N                   | N                   | N                   |

> **Note**
>
> While the source code for EDB’s MySQL Foreign Data Wrapper could be used with EDB Postgres Extended Server instances, official support and dedicated packages (for easier installation and management) became available starting with version 2.9.2 and later.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
