---
title: Supported databases and operating systems
description: Verify that your Oracle or Postgres database version is compatible with EDB Data Migration Service.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/supported_versions/
lastModified: 2026-12-18T15:37:45-05:00
---

# Supported databases and operating systems

<div id="supported_versions" class="registered_link"></div>

The EDB Data Migration Service (EDB DMS) is available only as part of Hybrid Manager (HM).

## Supported source databases

The following database versions are supported.

| Database version                             | Supported source |
| -------------------------------------------- | ---------------- |
| PostgreSQL 12 - 18                           | Y                |
| EDB Postgres Advanced Server 12 - 18         | Y                |
| EDB Postgres Extended Server 12 - 18         | Y                |
| Oracle 19c                                   | Y                |
| Oracle 21c (\*)                              | Y                |
| Oracle 23ai (\*\*)                           | Y                |
| AWS RDS PostgreSQL 13-17                     | Y                |
| AWS RDS Aurora (PostgreSQL compatible) 13-17 | Y                |

The supported Postgres source databases include only externally managed (self-managed) databases.

> **Note**
>
> (\*) The DMS agent supports migrating Oracle 21c databases. Starting in HM 2026.8, Migration Portal's schema assessment also recognizes several Oracle 21c syntax elements — multivalue indexes, `ANY_VALUE`, and `WINDOW` clause syntax. It flags blockchain tables as an unsupported object type and `SQL_MACRO` as an incompatible construct. Blockchain and immutable tables are both excluded from extraction, so they don't appear in the assessment.
>
> (\*\*) The DMS agent supports migrating Oracle 23ai databases. However, Migration Portal doesn't. This means that to migrate 23ai databases, you must manually perform the schema migration.

### Oracle

The EDB DMS stack requires the Oracle database to have archive log mode enabled and supplemental logging data enabled at the table and database level. For details, see [Preparing Oracle source databases](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/preparing_oracle_source/).

Container databases (CDB/PDB) and non-CDB sources are supported.

### Postgres

When migrating from Postgres toward Postgres, cross-version and cross-distribution migrations are supported. You can migrate data from one version of PostgreSQL to another, such as from PostgreSQL 16 to PostgreSQL 17 or from PostgreSQL 17 to EDB Postgres Advanced Server 17. The exception is that you can't migrate from EDB Postgres Advanced Server as a source to a different distribution, for example, to PostgreSQL or EDB Postgres Extended Server.

Source Postgres instances can be self-managed instances on bare metal machines, on virtual machines, run on Kubernetes, or hosted by a cloud service provider like AWS (RDS or Aurora databases) or EDB Postgres AI Cloud Service (formerly BigAnimal).

In general, a Postgres source is supported as long as you have a connection string for it and have prepared it as described in [Preparing Postgres source databases](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/preparing_source_pg/). AWS RDS and Aurora have some source-specific peculiarities, so they're covered by their own [dedicated migration guide](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/aws_rds_pg_to_hm_managed/); other source types follow the generic self-managed Postgres path.

Postgres sources require a database role or user that can manage replications. For details, see [Preparing Postgres source databases](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/preparing_source_pg/).

## Supported destination databases

DMS supports migrating to both HM-managed databases (on clusters created with HM) and self-managed databases running Postgres.

| Database version                          | Supported destination |
| ----------------------------------------- | --------------------- |
| PostgreSQL 11 - 18 (\*)                   | Y                     |
| EDB Postgres Advanced Server 11 - 18 (\*) | Y                     |
| EDB Postgres Extended Server 11 - 18 (\*) | Y                     |

> **Note**
>
> (\*) For HM-managed database clusters, support is only for versions 16 and 17.
>
> DMS supports migrating to all databases listed in the table. However, Migration Portal supports schema migrations only for EDB Postgres Advanced Server versions 16 and 17. For version 15 and earlier, you must perform schema migration manually.

### Oracle

EDB DMS doesn't yet support migrations to Oracle destinations.

### Postgres

When migrating from Postgres toward Postgres, cross-version and cross-distribution migrations are supported, for example from PostgreSQL 16 to 17 or from PostgreSQL 17 to EDB Postgres Advanced Server 17.

Postgres destinations require a database role or user that can manage replications. For details, see [Preparing your self-managed destination database](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_self_managed_pg/creating_destination_db/).

## Supported operating systems

The DMS agent runs on Linux. For details, see [Installing EDB DMS agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/installing_agent/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
