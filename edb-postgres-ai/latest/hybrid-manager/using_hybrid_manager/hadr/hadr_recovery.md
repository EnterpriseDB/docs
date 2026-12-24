---
title: Disaster recovery for a single Hybrid Manager installation
description: Choose how to recover a single Hybrid Manager installation and its Postgres clusters after a disaster, with the HM operator or, when you recover into a bucket of your own, manually with Velero.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/
lastModified: 2026-12-18T15:28:20-05:00
---

# Disaster recovery for a single Hybrid Manager installation

A single Hybrid Manager (HM) installation keeps the control plane and the Postgres clusters in one Kubernetes cluster. When that cluster is lost, everything is lost: you recover the control plane first, then restore your Postgres clusters from their backups.

If your HM is deployed across multiple data centers, including when the location that hosts the control plane is lost, see [Disaster recovery for a multi-DC Hybrid Manager deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/).

## Choose a method

| Method          | Use it when                                                                                                                                                                                                | Recovery procedure                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operator-driven | The new installation runs HM 2026.11 or later, including 1.5, with HM operator 2.4.0 or later, and uses the same object storage bucket as the old one. The HM operator restores the control plane for you. | [Operator-driven](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/operator_driven/) |
| Manual          | You recover into a bucket of your own, for example from the replica of a bucket that was lost with its region. The operator can't do this yet, so you restore the control plane step by step manually.     | [Manual](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/)                   |

- [Operator-driven](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/operator_driven/): Recover a single Hybrid Manager installation by installing a new one with spec.recoveryFrom, so the HM operator restores the control plane from the old object storage.
- [Manual](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/): Provides a step-by-step guide to manually recover a single Hybrid Manager installation and its Postgres clusters using Velero.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
