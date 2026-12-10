---
title: Hybrid Manager 1.4.6 release notes
description: Release notes for version 1.4.6 of Hybrid Manager.
product: EDB Postgres AI
version: 1.4.6 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.6_rel_notes/
lastModified: 2026-12-10T12:10:19-05:00
---

# Hybrid Manager 1.4.6 release notes

**Release date:** December 10, 2026

Hybrid Manager (HM) 1.4.6 is a maintenance release that includes bug fixes and improvements.

> **Warning: Upcoming Postgres cluster restart in 1.5.0**
>
> The upcoming LTS 1.5.0 release is expected to include a Barman Cloud Plugin update that restarts every Postgres cluster in your estate as part of applying the upgrade. Watch the 1.5.0 release notes for confirmation and details, and plan ahead if you manage a large estate with independent upgrade windows for the platform and your Postgres instances.

## Component versions

| Component name                                                                                                                                                                      | Package name                | Compatible version            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------------------- |
| [HM Operator](https://www.enterprisedb.com/docs/hm-operator/latest/)                                                                                                                | `edb-hcp-operator`          | 2.3.0                         |
| [HM operand images](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/using_hybrid_manager/image-management/custom-operand-images/)                              | `operandSet`                | 1.1.15 (timestamp 2612040246) |
| [EDB Postgres AI agent](https://www.enterprisedb.com/docs/tools/agent/)                                                                                                             | `beacon-agent`              | 1.392.128                     |
| [EDB Postgres AI agent - Helm chart](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/monitoring_ext_k8s_clusters/) | `beacon-agent` (Helm chart) | 1.367.6                       |
| [DMS agent](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/using_hybrid_manager/migration/cdcagent_compatibility/)                                            | `cdcagent`                  | 2.3.6                         |
| [HM CLI](https://www.enterprisedb.com/docs/edbctl/latest/)                                                                                                                          | `edbctl`                    | 1.11.0                        |
| [AIDB](https://www.enterprisedb.com/docs/aidb/latest/)                                                                                                                              | AIDB                        | 7.4.0                         |
| [Postgres Analytics Accelerator](https://www.enterprisedb.com/docs/pgaa/1.9/)                                                                                                       | PGAA                        | 1.9.1                         |
| [Postgres File System](https://www.enterprisedb.com/docs/pg_extensions/pgfs/)                                                                                                       | PGFS                        | 3.2.0                         |
| [Distributed High Availability](https://www.enterprisedb.com/docs/pgd/6/)                                                                                                           | PGD                         | 6.5.0                         |
| [EDB Postgres AI for CloudNativePG Cluster](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/) (formerly EDB Postgres for Kubernetes)                               | PG4K                        | 1.30.2                        |

> **Note: Postgres refers to all distributions supported by EDB**
>
> - PostgreSQL
> - EDB Enterprise Postgres - formerly, EDB Postgres Extended Server (PGE)
> - EDB Enterprise Postgres (Oracle Compatible) - formerly, EDB Postgres Advanced Server (EPAS)

## HM platform

- Fixed an issue whereby, on Hybrid Manager installs using an Azure storage account with hierarchical namespaces (Data Lake Gen2) enabled, the Loki backend pod could crash-loop with an "is a directory" error. Previously, only AKS installs used the Loki image variant that supports Data Lake Gen2 storage; this image is now used on all appliance flavors.
- Fixed an issue whereby setting a non-default `ssl_groups` value on a Distributed High Availability (DHA, built on EDB Postgres Distributed, PGD) cluster's data groups wasn't applied to that cluster's witness group node. All groups in a DHA cluster must now use the same `ssl_groups` value, so the witness group's value is kept in sync with its data groups automatically.
- Fixed an issue whereby the `edb_wait_states` collector background worker could crash with an assertion failure on `edb_wait_states` extension version 1.5, causing the Postgres cluster to restart. The extension included in new operand images has been updated to version 1.7.0 to resolve this issue. If you're updating a cluster from an older image, run `ALTER EXTENSION edb_wait_states UPDATE;` on each database where the extension is installed after the image update completes.

## HM console

- Fixed an issue whereby HM's OIDC sign-in always requested the `groups` scope, which caused sign-in to fail for identity providers that don't support it, such as GitLab. The OIDC identity provider form now includes a **Request Groups Scope** toggle that you can turn off for such providers, while still mapping roles from the Groups Key claim. Existing GitLab identity providers need to be reconfigured and saved again.
- Fixed an issue whereby the Organization Administrator role, despite being presented as read-only, could still update and delete tags and update billing information. This role has been renamed to Organization Auditor and is now strictly read-only.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
