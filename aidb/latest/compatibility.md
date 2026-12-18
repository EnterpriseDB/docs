---
title: Compatibility
description: Supported platforms and PostgreSQL versions for the AIDB and PGFS extensions.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/compatibility/
lastModified: 2026-12-08T08:50:43+05:30
---

# Compatibility

## AIDB

### Supported platforms

| Platform             | x86/64 | ARM64 | ppc64le              |
| -------------------- | ------ | ----- | -------------------- |
| Ubuntu 22.04 LTS     | ✓      | —     | —                    |
| Ubuntu 24.04 LTS     | ✓      | —     | —                    |
| Debian 12 (Bookworm) | ✓      | ✓     | —                    |
| Debian 13 (Trixie)   | ✓      | ✓     | —                    |
| RHEL 8               | ✓      | —     | —                    |
| RHEL 9               | ✓      | ✓     | ✓ (Postgres 18 only) |
| RHEL 10              | ✓      | ✓     | ✓ (Postgres 18 only) |

The Debian 13 and RHEL 10 packages aren't FIPS builds.

SLES, earlier Debian versions, and non-Linux platforms are not currently supported.

### Supported Postgres versions

AIDB supports Postgres versions 14–18, including EDB Postgres Advanced Server, EDB Postgres Extended, and community PostgreSQL. On Debian 13 and RHEL 10, AIDB supports Postgres versions 15–18.

The AIDB extension must match the minor version of the database server. AIDB 7.10.0 and later are compatible only with the following Postgres versions, or later minor versions of the same major version. Starting in AIDB 7.10.1, the packages refuse to install on an earlier minor version.

Earlier AIDB 7 versions were released before this requirement and work with server versions released before 12 Nov 2026.

| AIDB 7           | PostgreSQL, EDB Postgres Extended, EDB Postgres Advanced Server |
| ---------------- | --------------------------------------------------------------- |
| 7.10.0 and later | 18.7+                                                           |
| 7.10.0 and later | 17.12+                                                          |
| 7.10.0 and later | 16.16+                                                          |
| 7.10.0 and later | 15.20+                                                          |
| 7.10.0 and later | 14.25+                                                          |

> **Important**
>
> AIDB and PGFS releases on or after 12 Nov 2026 are compatible only with server versions released on or after that date. See the [EDB Postgres Extended Server 18.7.0 release notes](https://www.enterprisedb.com/docs/pge/latest/release_notes/rel_notes18.7.0/).

### Supported WarehousePG versions

AIDB supports WarehousePG 7 on RHEL 8 and RHEL 9, x86/64 only. WarehousePG 6 isn't supported.

Some AIDB features aren't supported or work differently on WarehousePG. See [AIDB on WarehousePG](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/aidb/).

## PGFS

AIDB pipelines that read from cloud storage (S3, GCS, Azure) require the PGFS extension. For platform and Postgres version compatibility, see [PGFS compatibility](https://www.enterprisedb.com/docs/pg_extensions/pgfs/compatibility/). PGFS has the same requirement to match the minor version of the database server.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
