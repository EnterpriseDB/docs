---
title: Single-node cluster
description: Single-node clusters are designed for nonproduction use cases where high availability isn't a primary concern.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/database_types/single_node/
lastModified: 2026-12-18T15:37:45-05:00
---

# Single-node cluster

For nonproduction use cases where high availability isn't a primary concern, a cluster deployment without high availability enabled provides one primary with no standby replicas for failover or read-only workloads.

In case of unrecoverable failure of the primary, a restore from a backup is required.

![Single node cluster](https://raw.githubusercontent.com/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/images/single-node.svg)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
