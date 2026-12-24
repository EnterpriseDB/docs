---
title: Database storage auto-scaling
description: Learn how to configure database storage auto-scaling to automatically expand your cluster's storage and prevent disk full events.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/auto_increase_storage/
lastModified: 2026-12-18T15:37:45-05:00
---

# Database storage auto-scaling

Database storage auto-scaling monitors the storage utilization of your HM-managed cluster's data volumes. When usage exceeds a configured threshold, HM automatically expands the underlying `PersistentVolumeClaim` (PVC) — keeping your databases online and preventing outages caused by disk full events.

You configure the trigger threshold, the scaling method (fixed amount or percentage), and a maximum disk size to prevent runaway growth. Expansion is performed as an online operation (if your storage driver supports it), so your Postgres database remains accessible throughout.

> **Note**
>
> Database storage auto-scaling applies to the primary data volume only. If your cluster uses separate WAL volumes, the WAL volume is not in scope. Backup storage is also not affected.

You configure automations per replica or data group using the dropdown in the **Automations** section. HM monitors and scales each node's data volume within the selected replica or data group. Automations aren't coordinated across replicas or data groups — configure each one separately if you need the same behavior elsewhere.

## Database storage auto-scaling parameters

When you [configure an automated operation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/#configuring-an-automated-operation), there are specific parameters for the database storage auto-scaling automation in addition to the general automation fields:

| Field                  | Description                                                                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Disk Threshold**     | The disk utilization percentage that triggers a scaling event (for example, `80`).                                                                                                                                     |
| **Scaling Method**     | Choose how to increase the disk size: **Scale by Quantity** adds a fixed size each time (for example, `10Gi`, `50Gi`); **Scale by Percentage** increases by a percentage of the current capacity (for example, `20%`). |
| **Maximum Disk Size**  | The upper limit for scaling. The automation stops expanding once this size is reached, preventing runaway growth.                                                                                                      |
| **Maintenance Window** | If your storage driver supports online expansion — meaning the operation causes no downtime — you can leave the maintenance window field empty and the task will execute as soon as the threshold is crossed.          |
| **Approval**           | Select **Approval Required** to create a pending task in **Task Manager** that a user must approve before it runs, or **Approval Not Required** to run tasks automatically without manual review.                      |

Once active, HM evaluates disk utilization at each interval. When the threshold is crossed, a task is created in **Task Manager**. You can monitor task status — pending, completed, or rejected — from either the cluster-level **Task Manager** tab or the project-level **Task Manager** in the left navigation.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
