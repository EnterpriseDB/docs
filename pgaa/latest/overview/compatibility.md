---
title: Analytics Accelerator compatibility
description: Compatibility of Analytics Accelerator.
product: EDB Postgres AI Analytics Accelerator
version: "1.12"
url: https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/
lastModified: 2026-12-23T14:04:12Z
---

# Analytics Accelerator compatibility

### Postgres compatibility

| Postgres distribution                                                                       | Postgres version                              |
| :------------------------------------------------------------------------------------------ | :-------------------------------------------- |
| **[PostgresSQL (PG)](https://www.enterprisedb.com/docs/supported-open-source/postgresql/)** | 16.16 or later, 17.12 or later, 18.7 or later |
| **[EDB Postgres Extended Server (PGE)](https://www.enterprisedb.com/docs/pge/latest/)**     | 16.16 or later, 17.12 or later, 18.7 or later |
| **[EDB Postgres Advanced Server (EPAS)](https://www.enterprisedb.com/docs/epas/latest/)**   | 16.16 or later, 17.12 or later, 18.7 or later |

> **Important**
>
> PGAA 1.12.0 requires these minimum minor versions. On earlier minor versions, `CREATE EXTENSION pgaa` fails with an `undefined symbol: heap_datum_check` error because PGAA can't load its shared library.

### Platform compatibility

| Operating system    | amd64 | arm64 | ppc64le |
| :------------------ | :---- | :---- | :------ |
| Debian 12           | Yes   | Yes   | No      |
| Debian 13           | Yes   | Yes   | No      |
| Ubuntu 22.04, 24.04 | Yes   | No    | No      |
| RHEL 8              | Yes   | No    | Yes     |
| RHEL 9              | Yes   | Yes   | Yes     |
| RHEL 10             | Yes   | Yes   | Yes     |

"Yes" means Postgres 16, 17, and 18 are available.

### Container image compatibility

PGAA container images are built on EL 8 and EL 9 base images, for the following architectures:

| Base image | amd64 | arm64 | ppc64le |
| :--------- | :---- | :---- | :------ |
| EL 8       | Yes   | No    | Yes     |
| EL 9       | Yes   | Yes   | Yes     |

| Postgres distribution                   | Image       | Postgres version                              |
| :-------------------------------------- | :---------- | :-------------------------------------------- |
| **PostgreSQL (PG)**                     | `pgaa-pg`   | 18.7 or later                                 |
| **EDB Postgres Extended Server (PGE)**  | `pgaa-pge`  | 16.16 or later, 17.12 or later, 18.7 or later |
| **EDB Postgres Advanced Server (EPAS)** | `pgaa-epas` | 16.16 or later, 17.12 or later, 18.7 or later |

### Spark

- Apache Spark version 3.5.4 or later.
- Iceberg Spark Library version 1.9.2 or later

### EDB Postgres® AI Distributed (PGD)

[PGD version 6.1](https://www.enterprisedb.com/docs/pgd/latest/) or later.

### WarehousePG

- WarehousePG 7.4 or later.
- whpg-backup version 1.33 or later.

### Supported storage formats and providers

| Data Format | Operation                      | Object storage                                | Engine support                               | WarehousePG                    |
| ----------- | ------------------------------ | --------------------------------------------- | -------------------------------------------- | ------------------------------ |
| Iceberg     | Read                           | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | Yes                            |
| Iceberg     | Read                           | Iceberg REST catalog                          | Seafowl  <br /> Spark                        | Yes                            |
| Delta Lake  | Read                           | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | Yes                            |
| Parquet     | Read                           | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | Yes                            |
| Parquet     | Read                           | Local, S3 (via storage locations)             | Seafowl <br />  Spark <br />  Spark + RAPIDS | Seafowl, Spark, Spark + RAPIDS |
| Iceberg     | Write (via `CTAS` or `INSERT`) | Local, S3, GCP, Azure (via storage locations) | Postgres                                     | Yes                            |
| Iceberg     | Write (via `CTAS` or `INSERT`) | Iceberg REST catalog                          | Postgres                                     | Yes                            |
| Delta Lake  | Write (via `CTAS` or `INSERT`) | Local, S3, GCP, Azure (via storage locations) | Postgres                                     | Yes                            |
| Iceberg     | Write (via native replication) | Local, S3, GCP, Azure (via storage locations) | Postgres                                     | No                             |
| Iceberg     | Write (via native replication) | Iceberg REST catalog                          | Postgres                                     | No                             |
| Delta Lake  | Write (via native replication) | Local, S3, GCP, Azure (via storage locations) | Postgres                                     | No                             |
| Iceberg     | Write (using PGD)              | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | No                             |
| Delta Lake  | Write (using PGD)              | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | No                             |
| Iceberg     | Write (using PGD)              | Iceberg REST catalog                          | Postgres engine via CompatScan               | No                             |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
