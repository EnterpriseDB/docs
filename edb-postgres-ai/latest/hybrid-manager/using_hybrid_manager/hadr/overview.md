---
title: Disaster recovery overview
description: Learn about disaster recovery in HM, including recovery scenarios, core components and the recovery stages.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/overview/
lastModified: 2026-12-18T15:30:45-05:00
---

# Disaster recovery overview

A disaster can make all or part of a Hybrid Manager (HM) deployment unusable. For example, the underlying Cloud Service Provider (CSP) region can become unavailable, or an outage in a data center can make hardware unusable.

A disaster recovery (DR) option allows you to restore your databases to a point-in-time from your available backups. It involves recovering the **Control plane** (the HM console and HM components) and **Data plane** (your HM-managed Postgres clusters) after a catastrophic failure.

Unlike High Availability (HA), which provides Postgres database real-time failover, DR is a recovery process that you start when all or part of the HM environment is lost and can't be brought back.

## Recovery scenarios

The recovery procedure depends on how HM is deployed and on what you lost:

| Deployment          | What was lost                                                                      | Recovery procedure                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Single installation | Everything: the control plane and the Postgres clusters                            | [Single-installation recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/)                           |
| Multi-DC            | The control plane (primary) location, and possibly data-only (secondary) locations | [Multi-DC recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/)                             |
| Multi-DC            | The control plane (primary) location. However, a standby secondary survives        | [Promote a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/) |
| Multi-DC            | One or more data-only (secondary) locations                                        | [Lost data-only location](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/data_location/)         |

You can restore HM to the original location or to an alternative location. For example, if HM runs in DC1 and DC1 is down for an unexpected period of time, you can restore HM from object storage to DC2. The alternative location must have access to the same (or replicated) object storage used by the original one.

## Core components

DR relies on these components:

1. [**Velero**](https://velero.io/): An open-source tool included with your HM installation that backs up Kubernetes resources (Definitions, Secrets, and ConfigMaps). It captures the configuration and state of your HM installation, as well as the definition for Postgres database clusters created with it.
2. **Object storage**: A bucket on Amazon S3 or an S3-compatible service, Azure Blob Storage, or Google Cloud Storage that holds the Velero backups for the HM installation and its Postgres database clusters.
3. **HM console**: Use it to re-provision Postgres database clusters and bring back their data.
4. **HM operator**: From HM 2026.11, including 1.5, it can restore the control plane for you, so you don't restore it step by step with Velero. The recovery procedures say when this applies.

## Scope: the two-layer restore strategy

To understand DR, you must distinguish between the two layers of data being recovered:

| Layer             | Content                                                                                     | Recovery method                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Control plane** | HM console and its applications, general settings, user accounts, and database definitions. | HM operator recovery, or a manual Velero restore that reinstalls Kubernetes definitions into the new HM installation |
| **Data plane**    | Actual Postgres tables, rows, and indexes from database clusters created with HM.           | HM console restore, leverages Point-in-Time Recovery (PITR) to roll data forward.                                    |

The backups for both layers are stored in object storage: Amazon S3 or an S3-compatible service, Azure Blob Storage, or Google Cloud Storage. You define the location and frequency of the control plane backups during the initial HM configuration and installation, and the backup settings of each Postgres cluster when you provision it.

In a multi-DC deployment, Postgres clusters in locations that survive keep running. You recover the control plane, if it was lost, and the clusters that ran in the lost locations.

### Data recovery considerations

- **Query diagnostics and recommendations:** Data displayed in the HM console > **Query Diagnostics** and **Recommendations** tabs of a cluster's view is not recoverable after a disaster. This data is intentionally excluded from backups as it is transient. After HM is restored, it will automatically begin generating new data that reflects the current state of your Postgres clusters.

- **Monitoring and telemetry:** Historical metrics and logs stored in ClickHouse aren't recovered after a disaster. HM starts collecting new telemetry after the restore. If you need log data for auditability or compliance, send a copy to a secondary log sink.

## Workflow: from outage to recovery

The stages of a recovery depend on what you lost, and some don't apply to every scenario. Each recovery procedure gives the exact steps and their order.

| Stage                              | What happens                                                                                                                                                                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Assess                             | Identify what was lost: the whole installation, the control plane location, or one or more data-only locations.                                                                                                                            |
| Prepare replacement infrastructure | Deploy a fresh Kubernetes cluster in a healthy region or data center for the new HM installation, or for the replacement location.                                                                                                         |
| Recover the control plane          | Restore the HM console and its components from your backups, with the HM operator. When you recover a single installation into a bucket of your own, restore it manually with Velero. You skip this stage when the control plane survived. |
| Clean up what was lost             | Remove the Postgres clusters, replicas and groups that ran in the lost locations, so that you can restore them. In a multi-DC deployment, you first stop the control plane from streaming to the lost locations.                           |
| Rebuild the Postgres clusters      | Restore each cluster from its backups in the HM console, or recreate its lost replicas and groups in a surviving location.                                                                                                                 |
| Verify                             | Confirm that the recovered clusters are healthy, and that clusters in locations that were never lost are unaffected.                                                                                                                       |

> **Note: Data freshness**
>
> While the control plane state is restored from its last Velero backup, the Postgres clusters are restored with Postgres WAL (Write Ahead Logs) to perform a Point-in-Time Recovery. Point-in-Time Recovery restores data much more recent than both the last control plane backup and each cluster's last Postgres backup. For how often the control plane is backed up, see [RTO and RPO](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/#rto-and-rpo).

## Critical requirements for DR success

For this architecture to work, the following must be true **before** a disaster:

- **Offsite backups:** Your object storage bucket must be replicated to a different region or physical site. If the bucket dies with the data center, DR is impossible. See [object storage](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/#7-object-storage) for more information.
- **Consistent credentials:** The new HM installation must have the same IAM permissions or secret access to the original object storage bucket to read the old backups.

> **Note: Recovery vs. Resilience**
>
> Remember that DR doesn't provide "zero downtime." Your RTO (how long you are offline) is largely determined by the time it takes to provision new infrastructure and the speed of your network when pulling database logs.

> **Tip: DR drills**
>
> If you're performing a recovery as part of a DR drill, internally document the total time to restore (TTR) to help refine your RTO. Also check whether the installation holds [records the operator doesn't recover](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/#records-the-operator-doesnt-recover).

## Next topic

[Configure backups to support your RTO and RPO times](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
