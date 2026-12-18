---
title: Kubernetes operator release notes for EDB Postgres AI for ClickHouse® 26.8.15.10
description: Release notes for the Kubernetes operator in EDB Postgres AI for ClickHouse 26.8.15.10.
product: EDB Postgres AI for ClickHouse® Kubernetes Operator
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/release_notes/rel_notes26_8_15_10/
lastModified: 2026-12-07T17:08:06Z
---

# Kubernetes operator release notes for EDB Postgres AI for ClickHouse® 26.8.15.10

Released: 6 October 2026

The Kubernetes operator updates in EDB Postgres AI for ClickHouse® 26.8.15.10.

| Type           | Description                                                                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Upstream merge | Updated to `0.27.4-2edb1`, tracking upstream [Altinity clickhouse-operator release-0.27.4](https://github.com/Altinity/clickhouse-operator/releases/tag/release-0.27.4), from `0.27.3`. The EDB release adds no upstream changes. Images are tagged `0.27.4-2edb1` and the Helm chart is versioned `0.27.4+2edb1`. |
| Security fix   | Updated `google.golang.org/grpc` to `v1.84.0`, `golang.org/x/text` to `v0.42.0`, and `github.com/go-openapi/swag` to `v0.29.2` to address security vulnerabilities, including GHSA-2v4p-qf9q-27wj, GHSA-hrxh-6v49-42gf, and GHSA-vp52-pcj8-j9qc.                                                                   |
| Bug fix        | The Helm chart and the operator's default images now come from the production repository, `docker.enterprisedb.com/clickhouse`, so a default installation works with a production subscription.                                                                                                                    |
| Bug fix        | The operator's default ClickHouse and Keeper image is now pinned to `edb-clickhouse-server:26.3.22.7-1edb1` instead of `latest`, so the deployed ClickHouse version no longer changes without an operator release.                                                                                                 |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
