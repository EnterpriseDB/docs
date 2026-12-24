---
title: Compatibility
description: Supported platforms and PostgreSQL versions for the PGFS extension.
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/compatibility/
lastModified: 2026-12-22T00:02:45+05:30
---

# Compatibility

## Supported platforms

- Ubuntu 22.04 LTS and 24.04 LTS on x86/64
- Debian 12 (Bookworm) on x86/64 and ARM64
- Red Hat / RHEL 9 and 8 on x86/64
- Red Hat / RHEL 9 on ARM64

## Not currently supported

- SLES
- Debian versions earlier than 12
- Non-Linux platforms

## Supported PostgreSQL versions

- EDB Postgres Advanced Server 14, 15, 16, 17, and 18
- EDB Postgres Extended 14, 15, 16, 17, and 18
- PostgreSQL 14, 15, 16, 17, 18, and 19

PostgreSQL 19 packages aren't available for RHEL 8 or Ubuntu 22.04.

The PGFS extension must match the minor version of the database server. PGFS 3.2.2 and later are compatible only with the following Postgres versions, or later minor versions of the same major version. On an earlier minor version, `apt` and `dnf` refuse to install the package. Earlier PGFS versions were released before this requirement and work with server versions released before 12 Nov 2026:

| PGFS            | PostgreSQL, EDB Postgres Extended, EDB Postgres Advanced Server |
| --------------- | --------------------------------------------------------------- |
| 4.0.0 and later | 19.0+ (PostgreSQL only)                                         |
| 3.2.2 and later | 18.7+                                                           |
| 3.2.2 and later | 17.12+                                                          |
| 3.2.2 and later | 16.16+                                                          |
| 3.2.2 and later | 15.20+                                                          |
| 3.2.2 and later | 14.25+                                                          |

> **Important**
>
> Extensions released on or after 12 Nov 2026 are compatible only with server versions released on or after that date. See the [EDB Postgres Extended Server 18.7.0 release notes](https://www.enterprisedb.com/docs/pge/latest/release_notes/rel_notes18.7.0/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
