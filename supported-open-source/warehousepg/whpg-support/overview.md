---
title: WarehousePG Support overview
description: Learn how WarehousePG Support collects diagnostic information from a WarehousePG cluster.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/overview/
lastModified: 2026-12-15T14:27:59Z
---

# WarehousePG Support overview

You run `whpg-support` as the cluster's administrative user on the WarehousePG (WHPG) coordinator host. It reads the segment list from the coordinator, connects to each selected host over Secure Shell (SSH), and gathers the items you ask for. It then packs everything into a single compressed bundle in the directory you choose.

## Choosing what to collect

The utility collects items in three groups:

- **Cluster:** Server version, coordinator uptime, the list of databases, the segment list, the history of segment status changes, server settings, and resource queue and resource group configuration.
- **Segment:** Server logs for the time range you choose, `postgresql.conf`, and `pg_hba.conf`.
- **Host:** Logs of the cluster management utilities (`gpAdminLogs`), kernel and operating system details, kernel parameters, resource limits, running processes, disk space, memory use, and kernel messages.

[Reference](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/#collectable-items) lists every item by name. Use the `-exclude` option to leave items out of a run.

By default, the utility collects logs from the coordinator and standby only, for yesterday and today. To collect logs from segments, [select the segments](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/#selecting-hosts-and-segments) you need. To cover a different period, [choose the time range](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/#choosing-the-time-range).

Before writing a bundle, the utility checks the free space in the output directory and stops when less than 10 percent is free. To [change that limit](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/whpg-support/#options), use the `-free-space` option.

- [Supported platforms](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/overview/supported_platforms/): Provides information for determining the platform support for WarehousePG Support.
- [Known limitations](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/overview/known_limitations/): Lists the known limitations of WarehousePG Support.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
