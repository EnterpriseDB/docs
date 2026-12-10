---
title: pg_stat_ch release notes for EDB Postgres AI for ClickHouse® 26.8.15.10
description: Release notes for the pg_stat_ch in EDB Postgres AI for ClickHouse 26.8.15.10.
product: pg_stat_ch
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/release_notes/rel_notes26_8_15_10/
lastModified: 2026-12-07T17:08:06Z
---

# pg\_stat\_ch release notes for EDB Postgres AI for ClickHouse® 26.8.15.10

Released: 6 October 2026

The pg\_stat\_ch updates in EDB Postgres AI for ClickHouse® 26.8.15.10.

| Type    | Description                                                                                                                                                                                                                                                                                                                |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feature | Added Debian 12 (bookworm) and Debian 13 (trixie) `.deb` packages alongside the RPM packages. Debian 13 packages cover community PostgreSQL only. See [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/compatibility/).                                            |
| Change  | Repackaged as `0.4.0-1edb2`. The upstream version remains [pg\_stat\_ch 0.4.0](https://github.com/ClickHouse/pg_stat_ch/releases/tag/v0.4.0).                                                                                                                                                                              |
| Bug fix | The background worker no longer registers or connects to `postgres` when the postmaster is started by `pg_upgrade` in `-b` mode. Previously, that open connection blocked the `DROP DATABASE "postgres"` step in `pg_restore` and caused every binary upgrade to fail when `pg_stat_ch` was in `shared_preload_libraries`. |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
