---
title: Lasso
description: Lasso is the EDB diagnostic data collector for Postgres and related tools, on hosts and in Kubernetes.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/
lastModified: 2026-12-17T13:19:36+01:00
---

# Lasso

Lasso is EDB's diagnostic data collector. It connects to your Postgres databases and related tools
such as EDB Postgres Distributed, Barman, and PgBouncer, collects their configuration, state, and
health metrics, and sends them to [Systems Insights](https://systems-insights.enterprisedb.com) for
analysis. EDB Support uses this data as a centralized, standardized source of information about
your system, which improves resolution times.

To learn what Lasso collects and where it runs, see the [overview](https://www.enterprisedb.com/docs/lasso/latest/overview/). To get started, see
[Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/) or [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/).

- [Release notes](https://www.enterprisedb.com/docs/lasso/latest/release-notes/): Release notes for Lasso 5.
- [Overview](https://www.enterprisedb.com/docs/lasso/latest/overview/): What Lasso is, what it collects, and where it runs.
- [Supported platforms](https://www.enterprisedb.com/docs/lasso/latest/supported-platforms/): What Lasso runs on and collects from, and the data each collector gathers.
- [Data collection depths](https://www.enterprisedb.com/docs/lasso/latest/data-collection/): How the telemetry, shallow, and deep collection depths differ.
- [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/): Install Lasso from the edb-lasso5 package on a Linux host, set it up as a service, and run it ad hoc.
- [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/): Install Lasso in a Kubernetes cluster with the edb-lasso Helm chart, enroll database clusters, and request scans.
- [Reference](https://www.enterprisedb.com/docs/lasso/latest/reference/): Reference for the Lasso configuration file, command line, Helm chart values, and collection payload.
  - [Configuration](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/)
  - [Command line](https://www.enterprisedb.com/docs/lasso/latest/reference/command-line/)
  - [Helm chart values](https://www.enterprisedb.com/docs/lasso/latest/reference/helm-chart-values/)
  - [Collection payload](https://www.enterprisedb.com/docs/lasso/latest/reference/payload/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
