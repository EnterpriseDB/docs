---
title: Supported Postgres and EDB Postgres® AI Distributed (PGD) versions
description: Postgres and EDB Postgres® AI Distributed versions supported in Hybrid Manager, by distribution, cluster type, and HM release.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/supported_versions/
lastModified: 2026-12-18T15:31:19-05:00
---

# Supported Postgres and EDB Postgres® AI Distributed (PGD) versions

Postgres and EDB Postgres® AI Distributed (PGD) versions supported in Hybrid Manager (HM), by cluster type and release.

This page covers HM 1.5.0 and the Innovation Releases it consolidates. For earlier LTS releases, see the [1.4 LTS version](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/overview/supported_versions/).

## Postgres versions by cluster type

The versions you can select when you [create a cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/cluster-settings/) depend on the operand images in your HM installation. The HM console shows what's available in your environment.

| Distribution                        | Single node | High availability | Distributed high availability |
| ----------------------------------- | ----------- | ----------------- | ----------------------------- |
| PostgreSQL                          | 16–18       | 16–18             | Not supported                 |
| EDB Postgres Extended Server (PGE)  | 16–18       | 16–18             | 16–18                         |
| EDB Postgres Advanced Server (EPAS) | 16–18       | 16–18             | 16–18                         |

The advanced high availability (AHA) cluster type is deprecated. You can't create new AHA clusters, but existing ones keep running. See [Migrating an AHA cluster to DHA](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/migrating_aha_to_dha/).

## PGD versions by HM release

Distributed high availability (DHA) clusters in HM are built on PGD, so the PGD version applies to DHA clusters.

| HM release                                                                                                                                          | PGD version |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| [1.5.0](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/release_notes/hm_1.5.0_rel_notes/)                                  | 6.5.0       |
| [2026.11.0](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.11.0_rel_notes/) | 6.5.0       |
| [2026.10.1](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.10.1_rel_notes/) | 6.5.0       |
| [2026.9.0](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.9.0_rel_notes/)   | 6.5.0       |
| [2026.8.0](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.8.0_rel_notes/)   | 6.4.0       |
| [2026.7.0](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.7.0_rel_notes/)   | 6.4.0       |

## PGD support scenarios

What HM supports for PGD clusters it provisions and for PGD clusters you run outside HM.

| Scenario                                            | Status                                                                                                                                                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HM-provisioned DHA cluster on PGD 6.x               | Supported                                                                                                                                                                        |
| HM-provisioned DHA cluster on PGD 5.x               | Not supported                                                                                                                                                                    |
| Monitoring an external PGD cluster                  | Supported on PGD 6.x. See [Monitoring external databases](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/). |
| Provisioning an external PGD cluster from HM        | Not supported. HM can only provision HM-managed clusters.                                                                                                                        |
| Upgrading from external PGD 5.9 to HM-managed PGD 6 | Not supported                                                                                                                                                                    |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
