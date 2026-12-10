---
title: pg_clickhouse compatibility
description: Platforms, Postgres versions, and Postgres distributions supported by pg_clickhouse.
product: pg_clickhouse
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/compatibility/
lastModified: 2026-12-07T17:08:06Z
---

# pg\_clickhouse compatibility

These are the operating systems of the Postgres host, independent of the platform requirements for ClickHouse® itself.

| Platform             | Package format | Architectures | Postgres distributions                                                         | Postgres versions |
| -------------------- | -------------- | ------------- | ------------------------------------------------------------------------------ | ----------------- |
| Rocky Linux 9        | RPM            | x86-64, arm64 | Community Postgres, EDB Postgres Extended Server, EDB Postgres Advanced Server | 16, 17, 18        |
| Debian 12 (bookworm) | DEB            | amd64, arm64  | Community Postgres, EDB Postgres Extended Server, EDB Postgres Advanced Server | 16, 17, 18        |
| Debian 13 (trixie)   | DEB            | amd64, arm64  | Community Postgres                                                             | 16, 17, 18        |

EDB Postgres Advanced Server and EDB Postgres Extended Server packages aren't available for Debian 13. See [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/installing/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
