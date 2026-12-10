---
title: MongoDB Foreign Data Wrapper 5.6.0 release notes
product: Mongo Foreign Data Wrapper
version: "5"
url: https://www.enterprisedb.com/docs/mongo_data_adapter/latest/mongo_rel_notes/mongo5.6.0_rel_notes/
lastModified: 2026-12-02T12:18:17+05:30
---

# MongoDB Foreign Data Wrapper 5.6.0 release notes

> **Note: Deprecation**
>
> Removed support for version 13 of EDB Postgres Advanced Server, EDB Postgres Extended Server and PostgreSQL.

Released: 25 Nov 2026

Enhancements, bug fixes, and other changes in MongoDB Foreign Data Wrapper 5.6.0 include:

| Type         | Description                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Security fix | Fixed connection URI injection through unencoded option values. See [CVE-2026-62155](https://www.enterprisedb.com/docs/security/advisories/cve202662155/).                                                  |
| Security fix | Fixed an out-of-bounds read when building an ObjectId from short `_id` values. See [CVE-2026-62157](https://www.enterprisedb.com/docs/security/advisories/cve202662157/).                                   |
| Enhancement  | Added support for PostgreSQL 19. Support for EDB Postgres Extended Server 19 and EDB Postgres Advanced Server 19 will be added when those releases are available.                                           |
| Bug fix      | Option strings now use consistent memory management, and credentials are cleared from memory before being freed.                                                                                            |
| Bug fix      | MongoDB cursor errors are now reported as errors. Previously, a failed query could silently return no rows.                                                                                                 |
| Bug fix      | Fixed pushdown of `LIMIT 0`. MongoDB rejected `{$limit: 0}`, and the error was hidden by the cursor error bug described above. `LIMIT 0` now returns no rows.                                               |
| Bug fix      | Converting a BSON double to `smallint`, `integer`, or `bigint` now rounds to the nearest integer, as PostgreSQL does, instead of truncating. For example, 0.9 now yields 1.                                 |
| Bug fix      | Fixed `NaN`/`Infinity` handling in double-to-integer conversion. These values and out-of-range values now raise an error. Previously, a `smallint` could silently wrap (for example, 2147483646 became -2). |
| Bug fix      | Cursor creation errors now use the same `Mongo driver error: %s` hint as other cursor errors, without extra quotes.                                                                                         |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
