---
title: Overview of Lasso
description: What Lasso is, what it collects, and where it runs.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/overview/
lastModified: 2026-12-17T13:19:36+01:00
---

# Overview of Lasso

Lasso is EDB's diagnostic data collector. It connects to your Postgres databases and related tools,
collects their configuration, state, and health metrics, and sends them to
[Systems Insights](https://systems-insights.enterprisedb.com) for analysis, or saves them to a file. EDB
Support uses this data as a centralized, standardized source of information about your system,
which improves resolution times.

Lasso also runs in Kubernetes. See the [release notes](https://www.enterprisedb.com/docs/lasso/latest/release-notes/) for the full list of changes.

## What Lasso collects

Lasso gathers data through collectors. Each collector targets one service or platform, such as
the host operating system, PostgreSQL, EDB Postgres Distributed and PGD Proxy, Barman, PgBouncer,
repmgr, etcd, Patroni, Postgres Enterprise Manager, EDB Replication Server, EDB Failover Manager,
HARP, and Kubernetes. See [Supported platforms](https://www.enterprisedb.com/docs/lasso/latest/supported-platforms/).

Lasso collects at one of three depths, which control how much each collector gathers:

- Telemetry gathers lightweight time-series metrics only.
- Shallow gathers all telemetry plus basic scans.
- Deep gathers all telemetry plus all scans, including the most detailed ones.

See [Data collection depths](https://www.enterprisedb.com/docs/lasso/latest/data-collection/). Every collection is a single JSON document, checked
against a strict schema before it's sent or saved. See [Collection payload](https://www.enterprisedb.com/docs/lasso/latest/reference/payload/).

Lasso doesn't collect data from the rows of your Postgres user tables.

## Where Lasso runs

You can run Lasso in two places:

- **On hosts:** Linux servers, virtual machines, and cloud instances, installed from the
  `edb-lasso5` package. See [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/).
- **In Kubernetes:** A read-only pod for database clusters managed by CloudNativePG, EDB Postgres
  AI for CloudNativePG Cluster (PG4K), or EDB Postgres AI for CloudNativePG Global Cluster (PGD4K),
  including on Hybrid Manager (HM).
  See [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/), which also has a diagram of
  [how it works](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#how-it-works).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
