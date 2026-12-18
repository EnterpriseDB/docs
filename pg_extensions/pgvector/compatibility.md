---
title: Compatibility
description: Supported pgvector versions for EDB Postgres Advanced Server, EDB Postgres Extended Server, and PostgreSQL, including compatibility with EDB Postgres® AI Distributed and WarehousePG.
product: pgvector
url: https://www.enterprisedb.com/docs/pg_extensions/pgvector/compatibility/
lastModified: 2026-12-10T22:26:47Z
---

# Compatibility

`pgvector` is supported by EDB on EDB Postgres Advanced Server (EPAS), EDB Postgres Extended Server (PGE), and community PostgreSQL. Supported versions, platform requirements, and differences from community PostgreSQL are detailed in the sections below.

## Supported database versions

This table lists supported pgvector versions and their corresponding EDB Postgres Advanced Server (EPAS), EDB Postgres Extended Server (PGE), and PostgreSQL (PG) versions.

| pgvector | EPAS, PGE and PG 18 | EPAS, PGE and PG 17 | EPAS, PGE and PG 16 | EPAS, PGE and PG 15 | EPAS, PGE and PG 14 | EPAS, PGE and PG 13 |
| -------- | ------------------- | ------------------- | ------------------- | ------------------- | ------------------- | ------------------- |
| 0.8.5    | Y                   | Y                   | Y                   | Y                   | Y                   | Y                   |
| 0.8.4    | Y                   | Y                   | Y                   | Y                   | Y                   | Y                   |
| 0.8.3    | Y                   | Y                   | Y                   | Y                   | Y                   | Y                   |
| 0.8.2    | Y                   | Y                   | Y                   | Y                   | Y                   | Y                   |
| 0.8.1    | Y                   | Y                   | Y                   | Y                   | Y                   | Y                   |
| 0.8.0    | N                   | Y                   | Y                   | Y                   | Y                   | Y                   |

For the full list of supported operating systems and CPU architectures, see:

- [PostgreSQL product compatibility](https://www.enterprisedb.com/resources/platform-compatibility#pg)
- [EDB Postgres Advanced Server product compatibility](https://www.enterprisedb.com/resources/platform-compatibility#epas)
- [EDB Postgres Extended Server product compatibility](https://www.enterprisedb.com/resources/platform-compatibility#epas_extended)

## Compatibility with EDB Postgres® AI Distributed

`pgvector` is compatible with [PG AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD). Vector data stored in `vector` columns replicates normally through PGD's logical replication. However, there are important operational differences to be aware of — see [Operations](https://www.enterprisedb.com/docs/pg_extensions/pgvector/operations/) for details on index management and backup in PGD environments.

## Compatibility with WarehousePG

`pgvector` is also supported on [EDB Postgres AI for WarehousePG](https://www.enterprisedb.com/docs/warehousepg/latest/), a petabyte-scale MPP database. Because WarehousePG uses a distributed architecture, `pgvector` behavior differs from single-node Postgres deployments — for example, indexes must be managed per segment. For installation, configuration, and usage guidance specific to WarehousePG, see [pgvector in WarehousePG](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/pgvector/).

## Differences from community PostgreSQL

EDB-packaged `pgvector` is functionally identical to the upstream open-source extension. The following table summarizes feature availability across distributions and any pgvector-specific behavior.

| Feature                  | PostgreSQL         | PGE                      | EPAS                     | Notes                                                                                             |
| ------------------------ | ------------------ | ------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------- |
| Package installation     | Community packages | EDB repository (RPM/DEB) | EDB repository (RPM/DEB) | EDB packages are tested against each supported Postgres version                                   |
| Enterprise support       | –                  | ✓                        | ✓                        | EDB support covers pgvector when used with PGE or EPAS                                            |
| Row-level security (RLS) | ✓                  | ✓                        | ✓                        | Standard PostgreSQL RLS policies apply to tables with `vector` columns                            |
| SSL/TLS                  | ✓                  | ✓                        | ✓                        | All existing SSL/TLS configuration applies to vector queries without additional setup             |
| Auditing                 | via pgaudit        | via pgaudit              | via edb\_audit           | Vector query activity is logged alongside all other SQL operations                                |
| Encryption at rest (TDE) | –                  | ✓                        | ✓                        | Vector data in tables and indexes is encrypted at rest under TDE; no application changes required |
| Oracle-compatible SQL    | –                  | –                        | ✓                        | pgvector works alongside EPAS Oracle-compatible features without conflicts                        |

For known limitations, see [Known limitations](https://www.enterprisedb.com/docs/pg_extensions/pgvector/known_limitations/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
