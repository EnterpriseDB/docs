---
title: Automating database cluster operations
description: Learn about automated cluster operations, a framework for automating routine database operations directly from Hybrid Manager.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/
lastModified: 2026-12-18T15:37:45-05:00
---

# Automating database cluster operations

You can automate routine database operations directly from Hybrid Manager (HM). Instead of manually monitoring your HM-managed clusters and reacting to issues, you configure rule-based automated operations that run on a schedule, detect conditions, and take action. It offers built-in controls to keep you in charge.

Automated operations are designed for teams managing production databases at scale. They reduce manual intervention, enforce consistent operations, and provide full visibility through the integrated **Task Manager**. They're available for HM-managed clusters running any supported distribution, including PostgreSQL, EDB Postgres Extended (PGE), and EDB Postgres Advanced Server (EPAS).

You configure automated operations on a per-cluster basis. For clusters with multiple replicas or data groups — such as HA and DHA clusters — configure the automation separately for each one.

## Overview

This feature provides a shared set of capabilities across all automated operations:

- **Scheduled execution** — Define how often an automation runs using a configurable interval (for example, `5m`, `1h`).
- **Cooldown periods** — Set a minimum time between successive executions to prevent rapid, repeated actions. The minimum cooldown period is 5 minutes.
- **Optional maintenance windows** — If required, you can restrict automation execution to a defined time window to align with your operational schedule. Otherwise, the operation runs as soon as conditions are met.
- **Human-in-the-loop approvals** — Optionally require a user to review and approve a task before it runs. Recommended for production environments.
- **Role-based access control** — HM's RBAC system ensures only users with the appropriate permissions in the target database can approve tasks.
- **Notifications integration** — Task events in the **Activity Log** trigger notifications to users or third-party systems. Refer to [Notifications](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/notifications/) to learn how to configure project-level webhooks.
- **Task Manager integration** — All automation activity is tracked in Task Manager, giving you a centralized audit trail of every action taken.
- **Pause and resume** — Temporarily disable any automation without deleting its configuration.

## When to configure automations

Automating cluster operations is a good fit when:

- **You need consistent, repeatable operations.** Automations apply the same logic on every run. This reduces human error and ensures that maintenance tasks execute according to policy, not on an ad hoc basis.

- **You want to maintain control without hands-on execution.** The approval workflow lets you require human sign-off before any action is taken, giving your team visibility and control without requiring them to perform the work manually.

## Available automations

- **[Apply index recommendation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/apply_index_recommendation/)** — Automatically applies the most beneficial pending index recommendation on a cluster. HM determines the best recommendation based on the total query time saved relative to write performance impact.
- **[Automatic image upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/automatic_image_upgrade/)** — Automatically upgrades your distribution of Postgres to the latest available minor image version.
- **[CPU auto-scaling](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/cpu_auto_scaling/)** — Automatically scales CPU when average utilization exceeds a threshold.
- **[Database storage auto-scaling](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/auto_increase_storage/)** — Automatically expand your cluster's storage when utilization exceeds a threshold, preventing disk full outages.
- **[Memory auto-scaling](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/memory_auto_scaling/)** — Automatically scales memory when average utilization exceeds a threshold.

## Configuring an automated operation

You must configure automated operations after a cluster has been created, not during provisioning.

1. Open the target cluster and navigate to the **Settings** tab.

2. If your cluster has multiple replicas or data groups, use the dropdown at the top of the **Automations** section to select the replica or data group you want to configure.

3. Select **Configure** next to the automation you want to set up.

4. Fill in the general automation fields:

   | Field               | Description                                                                                                                                                                                                                                    |
   | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | **Display Name**    | A descriptive name for this automation (for example, `Database storage auto-scaling – Production`).                                                                                                                                            |
   | **Interval**        | How often HM evaluates disk utilization (for example, `5m`, `1h`).                                                                                                                                                                             |
   | **Cooldown Period** | Minimum time to wait after a scaling event before evaluating again. This prevents rapid back-to-back expansions during usage spikes. For AWS deployments, set this to at least `6h` due to a platform restriction on disk expansion frequency. |
   | **Paused**          | Toggle to temporarily disable the automation without deleting its configuration.                                                                                                                                                               |

5. Refer to the [available automations](#available-automations) for additional configuration parameters.

6. Optionally, configure a **Maintenance Window** to restrict when the automated operation can run. See [Create a maintenance window](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/maintenance_windows/) for instructions.

7. Optionally, configure approval settings:

   - **Approval Required** — The automation generates a pending task in **Task Manager** that a user must explicitly approve before the database operation runs. Recommended for production clusters.
     - **Approval Settings > Approval Description** — A message shown to approvers that explains the purpose of the operation request.
     - **Approval Settings > Approval Timeout** — How long to wait for approval before the task expires (for example, `24h`, `72h`).
     - **Require Reason** — When enabled, approvers must provide a written reason when approving or declining.

   - **Approval Not Required** — The task runs automatically without manual review.

   You can combine a maintenance window with approval requirements. In that case, the task must be approved _and_ fall within an open window before it executes.

8. Select **Create Automation** to activate the automation.

## Shared configuration

- [Maintenance windows](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/maintenance_windows/) — Restrict when automation tasks are allowed to run by defining one-time or recurring time windows at the project level.
- [Reviewing and approving tasks](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/task_manager/) — Review pending automation tasks, approve or reject them, and monitor task history in **Task Manager**.
- [Notifications](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/notifications/) — Configure webhooks, email, or Pager Duty to receive automation activity events in your external tools.

## Limitations

- You can only configure automations after the cluster has been provisioned.
- You currently can't delete automation tasks in the HM console after creation.

* [Apply index recommendation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/apply_index_recommendation/): Learn how to configure the apply index recommendation automation to automatically apply the most beneficial pending index recommendation on a cluster.
* [Automatic image upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/automatic_image_upgrade/): Learn how to configure the automatic image upgrade automation to keep your clusters up to date with the latest available minor Postgres image versions.
* [CPU auto-scaling](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/cpu_auto_scaling/): Learn how to configure CPU auto-scaling to automatically increase CPU resources when utilization exceeds a threshold.
* [Database storage auto-scaling](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/auto_increase_storage/): Learn how to configure database storage auto-scaling to automatically expand your cluster's storage and prevent disk full events.
* [Memory auto-scaling](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/memory_auto_scaling/): Learn how to configure memory auto-scaling to automatically increase memory resources when utilization exceeds a threshold.
* [Maintenance windows](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/maintenance_windows/): Learn how to create and manage maintenance windows to control when HM automation tasks are allowed to run.
* [Reviewing and approving tasks](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/task_manager/): Learn how to use Task Manager to review, approve, and monitor automation tasks in Hybrid Manager.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
