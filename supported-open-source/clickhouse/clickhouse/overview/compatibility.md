---
title: Server Builds compatibility
description: Platform, storage, and integration compatibility for Server Builds 26.8.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/compatibility/
lastModified: 2026-12-07T17:08:06Z
---

# Server Builds compatibility

### Platform compatibility

- RHEL 8, 9, and 10, and Rocky Linux 9 and 10, on x86\_64, aarch64, and ppc64le.
- Debian 13 (trixie) on amd64, arm64, and ppc64el.

### Container image

The EDB container image is based on Red Hat Universal Base Image (UBI) 10 minimal and is available for x86\_64, aarch64, and ppc64le.

### System requirements

Minimum recommended hardware per node:

|         | Single-node             | Cluster node            |
| ------- | ----------------------- | ----------------------- |
| CPU     | 16 cores                | 16 cores                |
| RAM     | 128 GB (8 GB per core)  | 128 GB (8 GB per core)  |
| Storage | 100 GB (NVMe preferred) | 100 GB (NVMe preferred) |

For production sizing guidance, see the [ClickHouse® sizing and hardware recommendations](https://clickhouse.com/docs/guides/sizing-and-hardware-recommendations).

### WarehousePG

- WarehousePG 6.x or later.

### Apache Iceberg®

| Iceberg format version | Read | Write |
| ---------------------- | ---- | ----- |
| v1                     | Yes  | No    |
| v2 (position deletes)  | Yes  | No    |
| v2 (equality deletes)  | Yes  | No    |
| v3 (deletion vectors)  | No   | No    |

Write support for Iceberg isn't yet available. See [Known issues](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/known_issues/).

### Object storage

| Provider           | Table engines                                 |
| ------------------ | --------------------------------------------- |
| Amazon S3          | `IcebergS3`, `DeltaLake`, `S3`                |
| Azure Blob Storage | `IcebergAzureBlobStorage`, `AzureBlobStorage` |
| HDFS               | `IcebergHDFS`, `HDFS`                         |
| Local filesystem   | `IcebergLocal`, `File`                        |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
