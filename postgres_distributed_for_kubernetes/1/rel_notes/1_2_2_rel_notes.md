---
title: EDB Postgres® AI for CloudNativePG™ Global Cluster 1.2.2 release notes
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 1.2.3
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/1/rel_notes/1_2_2_rel_notes/
lastModified: 2026-12-10T22:26:47Z
---

# EDB Postgres® AI for CloudNativePG™ Global Cluster 1.2.2 release notes

Released: 16 September 2026

## Highlights

- With the fix of [CVE-2026-55769](https://github.com/cloudnative-pg/cloudnative-pg/security/advisories/GHSA-x8c2-3p4r-v9r6) in CloudNativePG `1.28.4` or later, `search_path` is now pinned to `pg_catalog, public, pg_temp` on every operator-issued connection. The PGD4K operator's mutation reconciler now scopes `search_path` to `public` for the duration of each `PGDGroup` mutation transaction, so unqualified `CREATE` statements in user-authored mutations continue to land in the intended schema instead of failing with a permission error.

## Supported versions

- Kubernetes: 1.34, 1.35, 1.36
- PostgreSQL: 17, 16, 15, and 14
- The tested PG4K version is v1.28.4
- Update the default image to PostgreSQL 17.11 and EDB Postgres® AI Distributed (PGD) 5.9.5 expanded (image `postgresql-pgd:17.11-pgd595-ubi9`)
- Update the default PGD proxy image to PGD proxy 5.9.5 (image `edb-pgd-proxy:5.9.5-ubi9`)

This release of EDB Postgres® AI for CloudNativePG™ Global Cluster includes the following:

## Features

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>The operator log level can now be set from the operator's ConfigMap or Secret with the <code>OPERATOR_LOG_LEVEL</code> key, which overrides the log level configured in the operator deployment. Accepted values are <code>trace</code>, <code>debug</code>, <code>info</code>, <code>warn</code>, and <code>error</code>.</td></tr>
<tr><td>The physical join job now retries transient failures on its own, with a <code>BackoffLimit</code> of <code>3</code>, and is reported as <code>Failed</code> only once those retries are exhausted. See <a href="https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/1/trouble_shooting/#physical-join">Physical join</a> for what to do with a job that has failed.</td></tr>
<tr><td>The labels and annotations of a <code>PGDGroup</code> are now inherited by the physical join job it creates, so the job is selected by the same label-based tooling — network policies, cost allocation, monitoring — as the rest of the group.</td></tr>
</tbody></table>

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Bump the go version to v1.27.1.</td></tr>
<tr><td>Bump grpc go module version to v1.83.2.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>The <code>manager group</code> subcommands — barman restore, join, remote join and group bootstrap — now emit logs and honor <code>--log-level</code> and <code>--log-destination</code>.</td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
