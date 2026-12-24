---
title: Installing Server Builds
description: Install, configure, and upgrade Server Builds using EDB RPM or DEB packages or the EDB container image.
product: EDB Postgres AI for ClickHouse® Server Builds
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/
lastModified: 2026-12-07T17:08:06Z
---

# Installing Server Builds

Plan your deployment and install Server Builds on your infrastructure.

## Deployment options

Your topology determines how data is stored, replicated, and served, as well as how much operational complexity you take on. For a full explanation of sharding, replication, and ClickHouse® Keeper, see [Architecture](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/architecture/).

### Single-node

ClickHouse runs as a standalone instance on a single host. No cluster coordination is needed. Suitable for development, testing, and single-tenant analytical workloads.

### Multi-node cluster

Data is distributed across shards for horizontal scale and replicated for high availability. Replication requires ClickHouse Keeper running on at least three nodes. Keeper can run co-located on server nodes or on separate dedicated nodes.

## Choosing an installation method

EDB provides two ways to install the ClickHouse server:

- [Linux packages](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/rhel_compatible/), for RHEL, Rocky Linux, and Debian
- [Docker](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/docker/)

To run ClickHouse on Kubernetes, use the [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/installing/).

- [Linux packages](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/rhel_compatible/): Install Server Builds on Linux using EDB RPM or DEB packages.
- [Docker](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/docker/): Install Server Builds using EDB container images, either as a single node for development or a multi-node cluster for testing replication.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
