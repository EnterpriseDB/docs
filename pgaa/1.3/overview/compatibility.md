---
title: Analytics Accelerator compatibility
description: Compatibility of Analytics Accelerator.
product: EDB Postgres AI Analytics Accelerator
version: "1.3"
url: https://www.enterprisedb.com/docs/pgaa/1.3/overview/compatibility/
lastModified: 2026-12-23T14:04:12Z
---

# Analytics Accelerator compatibility

### Postgres compatibility

| Postgres distribution                                                                      | Postgres version |
| :----------------------------------------------------------------------------------------- | :--------------- |
| **[PostgreSQL (PG)](https://www.enterprisedb.com/docs/supported-open-source/postgresql/)** | 16, 17           |
| **[EDB Postgres Extended Server (PGE)](https://www.enterprisedb.com/docs/pge/latest/)**    | 16, 17           |
| **[EDB Postgres Advanced Server (EPAS)](https://www.enterprisedb.com/docs/epas/latest/)**  | 16, 17           |

### Platform compatibility

Debian 11/12 or Ubuntu 22/24 on amd64 architectures, and RHEL 8/9 on both amd64 and arm64.

### Spark

Apache Spark: Version 3.4 or later.

### EDB Postgres® AI Distributed (PGD)

[PGD version 6.1](https://www.enterprisedb.com/docs/pgd/latest/) or later.

### Hybrid Manager

PGAA version 1.3.1 is included with Hybrid Manager 1.3.

### Supported storage formats and providers

| Data Format | Operation          | Object storage                                | Engine support                 |
| ----------- | ------------------ | --------------------------------------------- | ------------------------------ |
| Iceberg     | Read               | Local, S3, GCP, Azure (via storage locations) | Seafowl                        |
| Iceberg     | Read               | Iceberg REST catalog                          | Seafowl  <br /> Spark          |
| Delta Lake  | Read               | Local, S3, GCP, Azure (via storage locations) | Seafowl                        |
| Iceberg     | Write (via `CTAS`) | Local, S3, GCP, Azure (via storage locations) | Postgres engine via CompatScan |
| Iceberg     | Write (via `CTAS`) | Iceberg REST catalog                          | Postgres engine via CompatScan |
| Delta Lake  | Write (via `CTAS`) | Local, S3, GCP, Azure (via storage locations) | Postgres engine via CompatScan |
| Iceberg     | Write (using PGD)  | Local, S3, GCP, Azure (via storage locations) | Seafowl                        |
| Delta Lake  | Write (using PGD)  | Local, S3, GCP, Azure (via storage locations) | Seafowl                        |
| Iceberg     | Write (using PGD)  | Iceberg REST catalog                          | Postgres engine via CompatScan |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
