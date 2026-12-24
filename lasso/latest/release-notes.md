---
title: Release notes
description: Release notes for Lasso 5.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/release-notes/
lastModified: 2026-12-17T13:19:36+01:00
---

# Release notes

The Lasso documentation describes the latest version. Release notes list the highlights of each
release in reverse chronological order.

## Lasso - Version 5.0.3

Released: 17 Dec 2026

Lasso 5.0.3 is a major release. Lasso is rewritten in Go and now runs in Kubernetes as well as on
hosts.

> **Note**
>
> You can't upgrade to Lasso 5 from Lasso 4. A new install is needed. See
> [Installing the package](https://www.enterprisedb.com/docs/lasso/latest/hosts/#installing-the-package).

- Lasso can now run inside a Kubernetes cluster, installed with the `edb-lasso` Helm chart from
  EDB's repository. It supports CloudNativePG, EDB Postgres AI for CloudNativePG Cluster
  (PG4K), and EDB Postgres AI for CloudNativePG Global Cluster (PGD4K), including on Hybrid
  Manager (HM). You request scans on demand, with
  optional scheduled collection. Results are uploaded or, in air-gapped clusters, kept for
  download. See [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/) and
  [Supported platforms](https://www.enterprisedb.com/docs/lasso/latest/supported-platforms/#kubernetes-and-operators).

- The `edb-lasso5` package installs a systemd service on Linux that collects on a schedule. See
  [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-as-an-agent).

- You can write a collection to a file with `--output-mode file` and upload it later to Systems
  Insights, for hosts that can't reach it. See
  [Collecting to a file and uploading it](https://www.enterprisedb.com/docs/lasso/latest/hosts/#collecting-to-a-file-and-uploading-it).

- You can check a configuration before you collect. `--dry-run` reports whether each configured
  service is up, and `--describe` lists everything Lasso can collect.

- Independent scans and service instances are collected at the same time, by a bounded number of
  workers. You can configure the degree of parallelism. See
  [Configuration](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#concurrency).

- You can set `LASSO_COMPANY_ID` in the environment to keep the company ID out of the
  configuration file.

- A collection run now produces a single JSON payload in which every field is validated against a
  strict, typed schema before the payload is written or uploaded. This validation guarantees that
  downstream consumers receive a well-formed, predictable document.

- Lasso is rewritten in Go and distributed as a single, statically linked binary, `lasso5`, with
  no external runtime dependencies. The previous Python implementation and its dependencies are no
  longer required.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
