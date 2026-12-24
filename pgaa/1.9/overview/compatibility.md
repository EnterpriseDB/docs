---
title: Analytics Accelerator compatibility
description: Compatibility of Analytics Accelerator.
product: EDB Postgres AI Analytics Accelerator
version: "1.9"
url: https://www.enterprisedb.com/docs/pgaa/1.9/overview/compatibility/
lastModified: 2026-12-23T14:04:12Z
---

# Analytics Accelerator compatibility

### Postgres compatibility

| Postgres distribution                                                                      | Postgres version |
| :----------------------------------------------------------------------------------------- | :--------------- |
| **[PostgreSQL (PG)](https://www.enterprisedb.com/docs/supported-open-source/postgresql/)** | 16, 17, 18       |
| **[EDB Postgres Extended Server (PGE)](https://www.enterprisedb.com/docs/pge/latest/)**    | 16, 17, 18       |
| **[EDB Postgres Advanced Server (EPAS)](https://www.enterprisedb.com/docs/epas/latest/)**  | 16, 17, 18       |

### Platform compatibility

| Operating system    | amd64  | arm64 |
| :------------------ | :----- | :---- |
| Debian 11           | 16, 17 | No    |
| Debian 12           | Yes    | Yes   |
| Ubuntu 22.04, 24.04 | Yes    | No    |
| RHEL 8              | Yes    | No    |
| RHEL 9              | Yes    | Yes   |

"Yes" means Postgres 16, 17, and 18 are available. Where a cell lists versions, only those Postgres versions are available.

### Spark

- Apache Spark version 3.5.4 or later.
- Iceberg Spark Library version 1.9.2 or later

### EDB Postgres® AI Distributed (PGD)

[PGD version 6.1](https://www.enterprisedb.com/docs/pgd/latest/) or later.

### WarehousePG

- WarehousePG 7.4 or later.
- whpg-backup version 1.33 or later.

### Hybrid Manager

PGAA version 1.9 is included with Hybrid Manager Innovation Release 2026.5.

### Supported storage formats and providers

| Data Format | Operation          | Object storage                                | Engine support                               | WarehousePG                      |
| ----------- | ------------------ | --------------------------------------------- | -------------------------------------------- | -------------------------------- |
| Iceberg     | Read               | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | Yes                              |
| Iceberg     | Read               | Iceberg REST catalog                          | Seafowl  <br /> Spark                        | Yes (manual catalog import only) |
| Delta Lake  | Read               | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | Yes                              |
| Parquet     | Read               | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | Yes                              |
| Parquet     | Read               | Local, S3 (via storage locations)             | Seafowl <br />  Spark <br />  Spark + RAPIDS | Seafowl, Spark, Spark + RAPIDS   |
| Iceberg     | Write (via `CTAS`) | Local, S3, GCP, Azure (via storage locations) | Postgres engine via CompatScan               | No                               |
| Iceberg     | Write (via `CTAS`) | Iceberg REST catalog                          | Postgres engine via CompatScan               | No                               |
| Delta Lake  | Write (via `CTAS`) | Local, S3, GCP, Azure (via storage locations) | Postgres engine via CompatScan               | No                               |
| Iceberg     | Write (using PGD)  | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | No                               |
| Delta Lake  | Write (using PGD)  | Local, S3, GCP, Azure (via storage locations) | Seafowl                                      | No                               |
| Iceberg     | Write (using PGD)  | Iceberg REST catalog                          | Postgres engine via CompatScan               | No                               |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
