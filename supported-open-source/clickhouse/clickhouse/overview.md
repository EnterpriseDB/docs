---
title: Overview
description: How Server Builds are built and distributed, and what's covered in this documentation.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/
lastModified: 2026-12-07T17:08:06Z
---

# Overview

Understand how EDB provides ClickHouse® software, what's covered in this documentation, and what falls outside its scope.

## How EDB provides ClickHouse®

Server Builds are based on the open-source ClickHouse project. EDB provides the ClickHouse server as `altinity-clickhouse-server`, built from [Altinity Stable Builds](https://docs.altinity.com/altinitystablebuilds/), and distributes it as RPM and DEB packages and a container image through EDB repositories. EDB also provides a Kubernetes operator and related tools, each documented in its own section. EDB supports all of them.

EDB's contribution is:

- Building and distributing the ClickHouse server from Altinity Stable Builds, with upstream changes and security fixes backported
- Packaging the server as RPM and DEB packages and a container image, distributed through the EDB package repository
- Integrating ClickHouse into the EDB Postgres AI Analytics pillar alongside WarehousePG and the EDB Postgres Lakehouse
- Providing EDB support

For the changes in each build, see the [release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/). For details of the underlying project, see the [upstream open-source release](https://github.com/ClickHouse/ClickHouse).

## What's included

The following capabilities of open-source ClickHouse are available in the EDB distribution.

| Area                                                                                          | What's covered                                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Table engines](https://clickhouse.com/docs/engines/table-engines)                            | MergeTree family, integration engines (`PostgreSQL`, `S3`, `Kafka`, `IcebergS3`, `DeltaLake`, `MongoDB`, `Redis`, and more), and special engines (`Distributed`, `MaterializedView`, `Dictionary`, and more)                                               |
| [Database engines](https://clickhouse.com/docs/engines/database-engines)                      | `Atomic`, `Replicated`, `PostgreSQL`, `MySQL`, `SQLite`, `DataLakeCatalog`                                                                                                                                                                                 |
| [SQL and query capabilities](https://clickhouse.com/docs/sql-reference)                       | Aggregations, window functions, CTEs, subqueries, materialized views, all major data formats (Parquet, JSON, CSV, Avro, ORC, Arrow), dictionaries, projections, and RBAC                                                                                   |
| [Data lake integration](https://clickhouse.com/docs/engines/database-engines/datalakecatalog) | Read access to Apache Iceberg® tables via `DataLakeCatalog` (REST, AWS Glue, Databricks Unity Catalog, Hive, OneLake) and directly via `IcebergS3`, `IcebergAzureBlobStorage`, and related engines; Delta Lake and Apache Hudi via dedicated table engines |
| [Operations](https://clickhouse.com/docs/guides/manage-and-deploy-index)                      | ClickHouse Keeper, `clickhouse-client`, `clickhouse-local`, and Named Collections                                                                                                                                                                          |

## What's not covered

The following features are exclusive to ClickHouse® Cloud, a separate commercial service from the upstream ClickHouse project. They're not part of the open-source binary and aren't covered in this documentation.

| Feature                        | Description                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| **ClickPipes**                 | Managed ingestion pipelines for Kafka, S3, Postgres CDC, MySQL, MongoDB, and others |
| **SharedMergeTree**            | Proprietary table engine for ClickHouse® Cloud's shared-storage architecture        |
| **SQL Console**                | Web-based query editor with dashboards, visualizations, and GenAI SQL assistance    |
| **Query Insights**             | Managed query log analytics built into the Cloud console                            |
| **Managed Postgres**           | Fully managed Postgres service collocated with ClickHouse                           |
| **Compute-compute separation** | Architecture for scaling compute independently of storage                           |
| **Auto-scaling**               | Automatic vertical and horizontal scaling                                           |
| **Managed backups**            | Automated, configurable backups with external export                                |
| **BYOC**                       | Bring Your Own Cloud, a managed service deployed in your AWS account                |
| **Compliance certifications**  | HIPAA, SOC2, PCI DSS, ISO 27001 (managed by the Cloud service)                      |
| **SSO / CMEK**                 | Single sign-on and customer-managed encryption keys via Cloud console               |

- [Architecture](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/architecture/): How ClickHouse distributes data across nodes using sharding and replication, and how ClickHouse Keeper coordinates replicas.
- [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/compatibility/): Platform, storage, and integration compatibility for Server Builds 26.8.
- [Known issues](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/known_issues/): Known limitations and workarounds for Server Builds.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
