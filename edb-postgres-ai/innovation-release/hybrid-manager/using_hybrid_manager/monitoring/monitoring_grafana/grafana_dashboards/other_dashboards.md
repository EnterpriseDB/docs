---
title: Other dashboards
description: Learn how to use other dashboards to monitor power usage, certificates, Velero, and more with Hybrid Manager.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/monitoring_grafana/grafana_dashboards/other_dashboards/
lastModified: 2026-12-18T15:37:45-05:00
---

# Other dashboards

## Power Consumption: Power Usage & Carbon Footprint

![Power usage and carbon footprint dashboard](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/images/power_emission_dashboard.png)

**Description:** Monitors the energy consumption and estimated carbon footprint of the Hybrid Manager (HM) infrastructure. Use this for tracking and potentially optimizing environmental impact.

This dashboard was designed by EDB following a similar procedure as re:cinq's [Cloud CPU Energy Consumption](https://re-cinq.com/blog/cloud-cpu-energy-consumption) calculation methodology and uses the freely available power measurements from [TEADS dataset](https://docs.google.com/spreadsheets/d/1DqYgQnEDLQVQm5acMAhLgHLD8xXCG9BIrk-_Nv6jF3k/edit?gid=504755275#gid=504755275) as source data.

**Metrics:** Power consumption (in watts or kilowatts), estimated carbon footprint, and estimated power cost, broken down into graphs for the last hour, 24 hours, or 30 days.

**Usage:** Allows you to visualize the environmental impact of the HM infrastructure, track trends in energy usage, and potentially identify areas for optimization to reduce costs and environmental impact.

## Infrastructure: cert-manager

![Cert-manager dashboard](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/images/cert-manager_dashboard.png)

**Description:** Monitors the health and performance of [cert-manager](https://cert-manager.io/docs/), a Kubernetes add-on to automate managing and issuing TLS certificates. Use this to ensure the proper functioning of certificate management in HM.

**Metrics:** Number of issued certificates, certificate request status (pending, ready, failed), expiry times of certificates, and more.

**Usage:** Helps ensure that TLS certificates in HM are being managed correctly and that applications relying on them have valid and up-to-date certificates. Identify potential issues with certificate issuance or renewal before they cause outages.

## Infrastructure: Velero Stats

![Velero dashboard](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/images/velero_dashboard.png)

**Description:** Monitors the health and performance of [Velero](https://velero.io/docs/v1.7/), a backup and restore tool for Kubernetes resources and persistent volumes. Use this to track the status and success of your backups in HM.

**Metrics:** Number of backups created, number of restores performed, status of backup and restore operations (completed, failed, in progress), backup size, restore duration, errors encountered during backups or restores, schedule status.

**Usage:** Provides visibility into the backup and restore operations in HM. Allows you to verify the success of backups, monitor restore processes, and identify any issues with your disaster recovery strategy.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
