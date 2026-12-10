---
title: EDB Postgres AI for ClickHouse® 26.8.33.10 release notes
description: Release notes for the ClickHouse server in EDB Postgres AI for ClickHouse 26.8.33.10.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/rel_notes26_8_33_10/
lastModified: 2026-12-07T17:08:06Z
---

# EDB Postgres AI for ClickHouse® 26.8.33.10 release notes

Released: 2 November 2026

> **Note: Deprecated packages**
>
> The `edb-clickhouse-server` packages, including this release, are deprecated and no longer available. EDB now provides the ClickHouse® server as `altinity-clickhouse-server`. See the [26.8.11.10003-2edb4 release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/rel_notes26_8_11_10003_2edb4/).

EDB Postgres AI for ClickHouse® 26.8.33.10 updates the ClickHouse server.

| Type           | Description                                                                                                                                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upstream merge | Updated to the open-source [ClickHouse 26.8.33.10](https://github.com/ClickHouse/ClickHouse/releases/tag/v26.8.33.10-lts) LTS release, from [26.8.15.10](https://github.com/ClickHouse/ClickHouse/releases/tag/v26.8.15.10-lts). |
| Change         | The `default` user is passwordless again, and the image uses the upstream entrypoint, which reads the `CLICKHOUSE_*` environment variables.                                                                                      |
| Change         | Removed the ClickHouse Cloud (a service offered by ClickHouse, Inc.) password-reset hint, and its `clickhouse.cloud` link, from the authentication failure message for the `default` user.                                       |
| Bug fix        | Fixed pods crash-looping with `Couldn't create necessary directory` when a disk is added to the ClickHouse configuration before its volume is mounted.                                                                           |
| Bug fix        | Fixed Debian dependency pins and keeper and server package metadata so EDB packages install correctly with `apt`.                                                                                                                |
| Bug fix        | Fixed a startup failure on ppc64le under emulation, caused by the bundled libunwind corrupting callee-saved vector registers.                                                                                                    |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
