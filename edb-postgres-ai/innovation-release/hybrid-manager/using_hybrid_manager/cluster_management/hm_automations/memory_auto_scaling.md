---
title: Memory auto-scaling
description: Learn how to configure memory auto-scaling to automatically increase memory resources when utilization exceeds a threshold.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/memory_auto_scaling/
lastModified: 2026-12-18T15:37:45-05:00
---

# Memory auto-scaling

Memory auto-scaling monitors the average memory utilization of your HM-managed cluster and automatically scales up memory resources when utilization exceeds a configured threshold. This automation prevents performance degradation as your database resource consumption grows, without requiring manual intervention.

> **Warning**
>
> Memory scaling triggers a database restart. Configure a [maintenance window](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/maintenance_windows/) to control when the restart occurs and avoid unexpected downtime on production clusters.

You configure automations per replica or data group using the dropdown in the **Automations** section. Scaling applies to all nodes within the selected replica or data group. It isn't coordinated across replicas or data groups — configure each one separately if you need the same behavior elsewhere.

## Memory auto-scaling parameters

When you [configure an automated operation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/#configuring-an-automated-operation), there are specific parameters for the memory auto-scaling automation in addition to the general automation fields:

| Field                         | Description                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Memory Threshold**          | The average memory utilization percentage that triggers a scaling event (for example, `80`). Min: `1`, Max: `99`.                                                                                                                                                                                                                                                                                                |
| **Lookback Window (minutes)** | The number of minutes over which HM averages memory utilization before comparing it to the threshold (for example, `5`). This smooths out short-lived spikes. Min: `1`, Max: `60`.                                                                                                                                                                                                                               |
| **Scaling Method**            | Choose how to increase memory resources: **Scale by Quantity** adds a fixed amount each time, expressed in [Kubernetes memory units](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/#meaning-of-memory), **Scale by Percentage** increases by a percentage of the current value.                                                                                                  |
| **Maximum Memory**            | The upper limit for memory scaling (for example, `32Gi`). The automation never scales beyond this value — if a full increment would exceed it, it scales to the maximum instead. Once reached, no further scaling occurs.                                                                                                                                                                                        |
| **Maintenance Window**        | The maintenance window during which the scaling operation and required database restart are allowed to run. Because memory scaling requires a restart, leaving this empty isn't recommended for production clusters. See [Maintenance windows](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/maintenance_windows/). |
| **Approval**                  | Select **Approval Required** to create a pending task in **Task Manager** that a user must approve before it runs, or **Approval Not Required** to run tasks automatically without manual review.                                                                                                                                                                                                                |

Once active, HM evaluates average memory utilization at each interval using the configured lookback window. When the threshold is crossed, a task is created in **Task Manager**. You can monitor task status — pending, completed, or rejected — from either the cluster-level **Task Manager** tab or the project-level **Task Manager** in the left navigation.

> **Note**
>
> After a memory scaling event, review your Postgres configuration to ensure it's optimized for the new resource allocation. Parameters such as `shared_buffers`, `effective_cache_size`, and `work_mem` may need adjustment to take full advantage of additional memory.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
