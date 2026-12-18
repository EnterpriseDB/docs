---
title: Enterprise Manager known issues
description: Known limitations of Enterprise Manager for ClickHouse (CHEM).
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/overview/known_issues/
lastModified: 2026-12-16T11:16:45Z
---

# Enterprise Manager known issues

This release of Enterprise Manager for ClickHouse® (CHEM) includes the following known limitations:

- Host CPU and memory usage are available only when ClickHouse runs on a virtual machine or bare metal host with `systemd`. The host agent doesn't run in containers, so you can't collect host metrics from ClickHouse deployments that run there. All other features, which read live data from the monitored cluster, work as usual.
- If you serve the web console over plain HTTP without setting `CHEM_SECURE_COOKIES=0`, sign-in fails without an error message. See [Serving the console over HTTPS](https://www.enterprisedb.com/docs/chem/installing/chem/#serving-the-console-over-https).
- CHEM assigns host agents to nodes by node number. If you change the cluster that CHEM monitors, an approved agent from the previous cluster keeps its old cluster, shard, and task queue in **Management** > **Host Agents**. If the new cluster reuses the same cluster name, shard, and replica positions on different hosts, tasks for those nodes can reach the old agent. To clear it, revoke the host agents of the old cluster.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
