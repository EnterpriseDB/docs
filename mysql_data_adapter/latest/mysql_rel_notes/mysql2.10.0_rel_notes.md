---
title: MySQL Foreign Data Wrapper 2.10.0 release notes
product: MySQL Foreign Data Wrapper
version: "2"
url: https://www.enterprisedb.com/docs/mysql_data_adapter/latest/mysql_rel_notes/mysql2.10.0_rel_notes/
lastModified: 2026-12-02T11:55:52+05:30
---

# MySQL Foreign Data Wrapper 2.10.0 release notes

> **Note: Deprecation**
>
> Removed support for version 13 of EDB Postgres Advanced Server, EDB Postgres Extended Server and PostgreSQL.

Released: 25 Nov 2026

Enhancements, bug fixes, and other changes in MySQL Foreign Data Wrapper 2.10.0 include:

| Type         | Description                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Security fix | Fixed SQL injection into the remote MySQL server on multibyte character sets. See [CVE-2026-62151](https://www.enterprisedb.com/docs/security/advisories/cve202662151/).                                                                                                                                         |
| Security fix | The `init_command`, `mysql_default_file`, and SSL-related options can now be set only by superusers. See [CVE-2026-62152](https://www.enterprisedb.com/docs/security/advisories/cve202662152/).                                                                                                                  |
| Security fix | Fixed SQL injection into the remote MySQL server through unescaped names in `ANALYZE` and `IMPORT FOREIGN SCHEMA`, and through the `sql_mode` option. See [CVE-2026-62153](https://www.enterprisedb.com/docs/security/advisories/cve202662153/).                                                                 |
| Security fix | Fixed SQL injection into the local PostgreSQL cluster during `IMPORT FOREIGN SCHEMA`. See [CVE-2026-62154](https://www.enterprisedb.com/docs/security/advisories/cve202662154/).                                                                                                                                 |
| Enhancement  | Added support for PostgreSQL 19. Support for EDB Postgres Extended Server 19 and EDB Postgres Advanced Server 19 will be added when those releases are available.                                                                                                                                                |
| Enhancement  | `ORDER BY` pushdown no longer adds the `IS NULL` prefix for columns declared `NOT NULL`, so MySQL can make better use of indexes. If a column is `NOT NULL` in PostgreSQL but nullable in MySQL, the ordering of `NULL` values can differ. ([GitHub #321](https://github.com/EnterpriseDB/mysql_fdw/issues/321)) |
| Bug fix      | Fixed a crash or error on foreign joins with an empty target list, such as those produced by `EXISTS()`. ([GitHub #334](https://github.com/EnterpriseDB/mysql_fdw/issues/334))                                                                                                                                   |
| Bug fix      | `UPDATE` and `DELETE` on foreign tables whose first column is part of a composite key are now rejected. Previously, they could silently modify or delete every row that shared that column's value. ([GitHub #136](https://github.com/EnterpriseDB/mysql_fdw/issues/136))                                        |
| Bug fix      | Fixed wrong results when the same parameter is used more than once in a pushed-down query, such as `c1 >= $1 AND c1 <= $1`. ([GitHub #330](https://github.com/EnterpriseDB/mysql_fdw/pull/330))                                                                                                                  |
| Bug fix      | Fixed `INSERT` into tables with generated or dropped columns, which could store values in the wrong column or write past the end of a buffer. ([GitHub #330](https://github.com/EnterpriseDB/mysql_fdw/pull/330))                                                                                                |
| Bug fix      | Fixed `BIT` overflow and truncation. `BIT(64)` now round-trips, and strings longer than 64 bits are rejected.                                                                                                                                                                                                    |
| Bug fix      | `BYTEA` and `TEXT` reads are now limited to the buffer size, which removes a latent heap over-read.                                                                                                                                                                                                              |
| Bug fix      | Quoted the row ID column in `UPDATE` and `DELETE`, and replaced `sprintf` with `snprintf` for the timeout commands.                                                                                                                                                                                              |

## Upgrade notes

- `IMPORT FOREIGN SCHEMA` now imports column defaults as string literals. You must set expression defaults, such as `CURRENT_TIMESTAMP`, again on the foreign table after the import.
- Foreign servers that use the restricted options and were created by non-superusers are rejected when altered. A superuser must re-create or alter them.
- `NO_BACKSLASH_ESCAPES` is now always added to the `sql_mode` of the remote session.
- Applications that run `UPDATE` or `DELETE` on tables with composite keys now get an error. Previously, these statements ran but could affect extra rows.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
