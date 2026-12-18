---
title: EDB Postgres® AI for CloudNativePG™ Global Cluster 1.2.3 release notes
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 1.2.3
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/1/rel_notes/1_2_3_rel_notes/
lastModified: 2026-12-17T15:37:58Z
---

# EDB Postgres® AI for CloudNativePG™ Global Cluster 1.2.3 release notes

Released: 16 December 2026

## Supported versions

- Kubernetes: 1.34, 1.35, 1.36, and 1.37
- PostgreSQL: 17, 16, 15, and 14
- The tested PG4K version is v1.28.7
- Update the default image to PostgreSQL 17.12 and EDB Postgres® AI Distributed (PGD) 5.10.0 (image `postgresql-pgd:17.12-pgd5100-ubi9`)
- Update the default PGD proxy image to PGD proxy 5.10.0 (image `edb-pgd-proxy:5.10.0-ubi9`)

This release of EDB Postgres® AI for CloudNativePG™ Global Cluster includes the following:

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Bump the go version to v1.27.5.</td></tr>
<tr><td>Bump golang.org/x/net to v0.64.0.</td></tr>
<tr><td>Bump golang.org/x/mod to v0.42.0.</td></tr>
<tr><td>Bump grpc go module version to v1.85.1.</td></tr>
<tr><td>Update the operator base image to ubi-micro 9.9.</td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
