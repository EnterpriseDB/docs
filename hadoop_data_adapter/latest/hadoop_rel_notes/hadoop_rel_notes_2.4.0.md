---
title: Hadoop Foreign Data Wrapper 2.4.0 release notes
product: Hadoop Data Adapter
version: "2"
url: https://www.enterprisedb.com/docs/hadoop_data_adapter/latest/hadoop_rel_notes/hadoop_rel_notes_2.4.0/
lastModified: 2026-12-02T11:55:52+05:30
---

# Hadoop Foreign Data Wrapper 2.4.0 release notes

> **Note: Deprecation**
>
> Removed support for version 13 of EDB Postgres Advanced Server, EDB Postgres Extended Server and PostgreSQL.

Released: 25 Nov 2026

Enhancements, bug fixes, and other changes in Hadoop Foreign Data Wrapper 2.4.0 include:

| Type         | Description                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Security fix | Fixed a HiveQL injection vulnerability by escaping single quotes in string literals. See [CVE-2026-62156](https://www.enterprisedb.com/docs/security/advisories/cve202662156/).                     |
| Enhancement  | Added support for PostgreSQL 19. Support for EDB Postgres Extended Server 19 and EDB Postgres Advanced Server 19 will be added when those releases are available.                                   |
| Bug fix      | The `dbname` and `table_name` options now accept only alphanumeric characters and underscores. You must rename existing objects that use other characters before upgrading.                         |
| Bug fix      | The JDBC client now requires a user name for the default authentication path. It no longer falls back to a dummy credential pair.                                                                   |
| Bug fix      | The `trustStorePassword` value is now masked in connection string logs. The `password` and `trustStorePassword` values are cleared from memory after the connection is established.                 |
| Bug fix      | Fixed a backend crash when `libjvm.so` lacks the `JNI_CreateJavaVM` symbol. The FDW now reports "could not load JVM". Also fixed a memory leak and an invalid `dlclose()` call on JVM load failure. |
| Bug fix      | Fixed `autogen.sh`: it now downloads Thrift 0.9.2 from the Apache archive, passes the `thrift-install-dir` argument through to the configure steps, and disables `wget` redirects.                  |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
