---
title: Hybrid Manager backup and disaster recovery (DR)
description: Learn about planning and best practices for backup and disaster recovery (DR) with Hybrid Manager.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/
lastModified: 2026-12-18T15:30:45-05:00
---

# Hybrid Manager backup and disaster recovery (DR)

Learn about disaster recovery (DR) for your Hybrid Manager (HM) installation and clusters. This section includes the following topics:

- [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/overview/): Provides an overview of the disaster recovery procedure and requirements.
- [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/): Explains how to ensure the backup requirements for DR are met, while considering the recovery time objective (RTO) and recovery point objective (RPO) times.
- [Disaster recovery for a single Hybrid Manager installation](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/): Explains how to recover a single HM installation and its Postgres clusters, either with the HM operator or manually with Velero.
- [Disaster recovery for a multi-DC Hybrid Manager deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/): Explains how to recover a multi-DC deployment, for a lost data-only location and for a lost control plane, either by promoting a standby secondary to primary or by recovering into a new installation, and how to reconnect the surviving locations afterwards.
- [HM operator recovery reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/): Describes what the HM operator recovers, the `spec.recoveryFrom` fields, the recovery stages and the preflight checks.
- [Limitations of disaster recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/): Lists what a recovery doesn't restore and the limitations of operator-driven recovery and of promoting a standby secondary.

* [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/overview/): Learn about disaster recovery in HM, including recovery scenarios, core components and the recovery stages.
* [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/): Learn about backup requirements and understand what RTO and RPO times to expect when restoring your HM instance and Postgres clusters.
* [Single-installation recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/): Choose how to recover a single Hybrid Manager installation and its Postgres clusters after a disaster, with the HM operator or, when you recover into a bucket of your own, manually with Velero.
* [Multi-DC recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/): Choose the disaster recovery procedure for a multi-DC Hybrid Manager deployment, based on whether you lost the control plane location, a data-only location, or both.
* [Operator recovery reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/): Reference for operator-driven Hybrid Manager recovery, covering what the operator recovers, the spec.recoveryFrom fields, the recovery stages, and the preflight checks.
* [Limitations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/): Review what a Hybrid Manager disaster recovery doesn't restore, and the limitations of operator-driven recovery and of promoting a standby secondary.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
