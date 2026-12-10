---
title: EDB Postgres AI for ClickHouse® 26.8.15.10 release notes
description: Release notes for the ClickHouse server in EDB Postgres AI for ClickHouse 26.8.15.10, the first release of the 26.8 LTS.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/rel_notes26_8_15_10/
lastModified: 2026-12-07T17:08:06Z
---

# EDB Postgres AI for ClickHouse® 26.8.15.10 release notes

Released: 6 October 2026

> **Note: Deprecated packages**
>
> The `edb-clickhouse-server` packages, including this release, are deprecated and no longer available. EDB now provides the ClickHouse® server as `altinity-clickhouse-server`. See the [26.8.11.10003-2edb4 release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/rel_notes26_8_11_10003_2edb4/).

EDB Postgres AI for ClickHouse® 26.8.15.10 is the first release of the 26.8 LTS. It updates the ClickHouse server from 26.3.22.7.

| Type           | Description                                                                                                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upstream merge | Updated to the open-source [ClickHouse 26.8.15.10](https://github.com/ClickHouse/ClickHouse/releases/tag/v26.8.15.10-lts) LTS release, from [26.3.22.7](https://github.com/ClickHouse/ClickHouse/releases/tag/v26.3.22.7-lts).                |
| Feature        | Added Debian 13 (trixie) `.deb` packages for `amd64`, `arm64`, and `ppc64el`, published alongside the RPM packages.                                                                                                                           |
| Bug fix        | Disabled sending crash reports and `LOGICAL_ERROR` exceptions to an external endpoint. The `send_crash_reports` configuration section is still accepted for compatibility with existing configuration files, but it no longer has any effect. |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
