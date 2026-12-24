---
title: Kubernetes Operator
description: Deploy and manage ClickHouse clusters on Kubernetes with the Kubernetes operator.
product: EDB Postgres AI for ClickHouse® Kubernetes Operator
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/
lastModified: 2026-12-07T17:08:06Z
---

# Kubernetes Operator

The Kubernetes operator manages ClickHouse® deployments on Kubernetes, handling cluster provisioning, configuration, upgrades, and scaling.

The operator is EDB's distribution of the [Altinity Kubernetes Operator](https://docs.altinity.com/altinitykubernetesoperator/). It runs the `altinity-clickhouse-server` image, which EDB builds from [Altinity Stable Builds](https://docs.altinity.com/altinitystablebuilds/). For server configuration, SQL, and operational guidance, see the [ClickHouse server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/) documentation.

When installed via the Helm chart, it creates:

- Four CustomResourceDefinitions (CRDs):
  - `clickhouseinstallations` (abbreviated `chi`)
  - `clickhouseinstallationtemplates`
  - `clickhouseoperatorconfigurations`
  - `clickhousekeeperinstallations` (abbreviated `chk`)
- A Deployment running the operator and metrics-exporter sidecar (`2/2 Ready`).
- A ServiceAccount, Role, ClusterRole, and bindings the operator needs to manage ClickHouse resources cluster-wide.

## In this section

- [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/release_notes/)
- [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/installing/)
- [Creating a cluster](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/)

## Related products

- [Server Builds](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/): Install and use the ClickHouse server.
- [MCP Server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/): Let AI agents query ClickHouse using natural language.
- [pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/): Stream per-query telemetry from Postgres to ClickHouse.
- [pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/): Query ClickHouse tables from Postgres.

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/release_notes/): Release notes for the Kubernetes operator in EDB Postgres AI for ClickHouse.
* [Installing and upgrading](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/installing/): Install, upgrade, and uninstall the Kubernetes operator.
* [Creating a cluster](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/): Create a ClickHouse cluster with the Kubernetes operator and connect to it.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
