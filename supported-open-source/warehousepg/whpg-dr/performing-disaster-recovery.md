---
title: Choosing and executing a recovery method
description: Choose a recovery scenario — cold DR, point-in-time recovery, warm DR, or read replica — and follow the end-to-end procedure.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/
lastModified: 2026-12-22T09:03:47Z
---

# Choosing and executing a recovery method

Choose the recovery scenario that matches your infrastructure and recovery objectives. For an explanation of RTO, RPO, and other key concepts, see [Concepts](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/overview/concepts/).

<div style="text-align: center; margin-bottom: 1.5rem;"><img src="https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/advocacy_docs/supported-open-source/warehousepg/whpg-dr/images/whpg-dr-flow-phase3.svg" style="max-width: 100%; height: auto;" alt="Setup flow diagram with phase 3 highlighted: Configure and run recovery." /></div>

## Recovery scenarios

- **[Cold DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/cold-dr/)** — The DR cluster doesn't exist until a failure occurs. You restore on demand from a base backup and WAL. Infrastructure cost is lowest, but Recovery Time Objective (RTO) is highest because provisioning and a full restore are required when a failure occurs.

- **[Point-in-time recovery (PITR)](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/pitr/)** — You restore the cluster to a specific named restore point: for example, to roll back data corruption caused by a bad ETL load or an accidental `DROP TABLE`. The DR cluster may or may not be pre-provisioned. PITR requires restore points created in advance on the primary cluster.

- **[Warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/)** — You provision the DR cluster in advance and replay WAL at a regular interval to keep it current. The cluster stays in recovery mode until you promote it. RTO is low because most of the WAL is already applied when a failure occurs.

- **[Read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/)** — You provision the DR cluster in advance and keep it serving read-only queries while it stays in recovery. You move it forward to newer restore points without a restart, and promote it in place without disconnecting clients. RTO is the lowest of the four scenarios. Read replicas require WarehousePG 7.7.0 or later and `whpg-dr` 1.2.0 or later.

* [Cold DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/cold-dr/): Restore a WarehousePG cluster on demand from a base backup and WAL when a failure occurs.
* [Point-in-time recovery](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/pitr/): Restore a WarehousePG cluster to a specific restore point to recover from data corruption or accidental data loss.
* [Warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/): Keep a DR cluster continuously current by scheduling restore-point creation on the primary and delta WAL replay on the DR cluster.
* [Read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/): Keep a DR cluster current and queryable by running it as a read replica, advance it with replica step, and promote it in place without a restart.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
