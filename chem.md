---
title: Enterprise Manager for ClickHouse®
description: Monitor, administer, and alert on ClickHouse clusters from one web console with Enterprise Manager for ClickHouse (CHEM).
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/
lastModified: 2026-12-16T11:16:45Z
---

# Enterprise Manager for ClickHouse®

Enterprise Manager for ClickHouse® (CHEM) is a web console for monitoring and administering ClickHouse clusters. It gives you one place to audit cluster health, watch and stop running queries, manage users and roles, and get alerted before problems grow.

CHEM is a standalone service that connects to your existing ClickHouse deployment over the native protocol, so you don't change your cluster to start using it.

Running ClickHouse across many shards, replicas, and Keeper nodes means checking many places for the state of one cluster. CHEM replaces those separate checks with the following:

- **Consolidated visibility:** View cluster topology, replication, running queries, and server CPU and memory in one place, and optionally host CPU and memory usage.
- **Proactive health:** Define alert rules that CHEM evaluates against your cluster, and route notifications to your own channels.
- **Controlled access:** Manage ClickHouse users, roles, and grants, and review an audit log of sign-ins, CHEM user changes, and queries.

## Key capabilities

- **Observability and health**
  - [Dashboard and cluster overview](https://www.enterprisedb.com/docs/chem/cluster-health/#checking-the-overall-status-of-your-cluster) shows cluster-wide health, trends, recent errors, replication, disk, and parts.
  - [Cluster topology](https://www.enterprisedb.com/docs/chem/cluster-health/#confirming-node-replica-and-keeper-health) shows shards, replicas, the Keeper ensemble, and Keeper connection history.
  - [Host metrics](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics) charts host CPU and memory usage, if you install the optional host agent on your ClickHouse hosts.
  - [Alerting](https://www.enterprisedb.com/docs/chem/alerts/) evaluates alert rules against ClickHouse, with silences and notifications.
- **Queries and data**
  - [Query monitoring](https://www.enterprisedb.com/docs/chem/queries/#monitoring-queries) lists running and past queries, and stops queries that run too long.
  - [Query editor](https://www.enterprisedb.com/docs/chem/queries/#running-queries) runs SQL against your server, with history, query plans, and limits on execution time and memory.
  - [Database objects](https://www.enterprisedb.com/docs/chem/queries/#browsing-database-objects) browses databases, tables, materialized views, integrations, and partitions.
- **Administration**
  - [Access management](https://www.enterprisedb.com/docs/chem/system-access/#managing-clickhouse-access) manages ClickHouse users, roles, grants, role memberships, and quotas.
  - [CHEM users and audit log](https://www.enterprisedb.com/docs/chem/system-access/#managing-chem-users-host-agents-and-the-audit-log) manages who signs in to CHEM, with the Admin, Operator, and Viewer profiles, and records sign-ins, CHEM user changes, host agent approvals, and queries that run in the query editor.

## Related products

- [Server Builds](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/) install and run the ClickHouse server.
- [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/) deploys and manages ClickHouse clusters on Kubernetes.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
