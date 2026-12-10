---
title: AIDB 7.10.1 release notes
description: Release notes for AIDB 7.10.1, which adds a minimum Postgres minor version to the AIDB packages.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/release-notes/7/aidb_7.10.1_rel_notes/
lastModified: 2026-12-08T08:50:43+05:30
---

# AIDB 7.10.1 release notes

Released: 07 Dec 2026

AIDB 7.10.1 is a packaging release. The extension is the same as in AIDB 7.10.0.

AIDB 7.10.1 includes the following bug fix:

| Type    | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bug fix | Minimum server version: The AIDB packages for PostgreSQL, EDB Postgres Extended, and EDB Postgres Advanced Server now require a minimum Postgres minor version: 18.7, 17.12, 16.16, 15.20, or 14.25. On an earlier minor version, `apt` and `dnf` refuse to install the package. The 7.10.0 packages installed on an earlier minor version, but the extension failed to load. The WarehousePG packages are unchanged. See [Supported Postgres versions](https://www.enterprisedb.com/docs/aidb/latest/compatibility/#supported-postgres-versions). |

## Upgrading from 7.10.0

Upgrade the Postgres server to the minimum minor version or later before you install the AIDB 7.10.1 package. `ALTER EXTENSION aidb UPDATE` sets the extension version to 7.10.1 and changes no database objects.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
