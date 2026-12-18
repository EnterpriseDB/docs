---
title: WarehousePG Support
description: Covers the usage of WarehousePG Support to collect logs, configuration files, and system information from a WarehousePG cluster for EDB Support.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/
lastModified: 2026-12-15T14:27:59Z
---

# WarehousePG Support

Use WarehousePG Support, or `whpg-support`, to gather the diagnostic information EDB Support needs to troubleshoot a WarehousePG (WHPG) cluster. With one command, you collect server logs, configuration files, selected catalog output, and system information from every host you choose into a single compressed bundle. Attach the bundle to your support case, so EDB Support doesn't need to ask you for more information one piece at a time.

## Key capabilities

- Collects the coordinator and standby logs by default, and adds [segment logs only for the segments you name](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/#selecting-hosts-and-segments).
- [Previews what a run collects](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/#previewing-a-collection), and how much space it needs, before collecting anything.
- Masks passwords always, and [masks IP addresses, personal data, statement values, and object names](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/) when you ask. You can add your own [masking rules](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#writing-masking-rules).
- Keeps collecting from the remaining hosts when one host fails, and [records the failure in the bundle](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/#manifest-file).

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/release_notes/): Release notes provide information on what is new in each release of WarehousePG Support.
* [Overview](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/overview/): Learn how WarehousePG Support collects diagnostic information from a WarehousePG cluster.
* [Installing](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/installing/): Learn how to install WarehousePG Support on your WarehousePG cluster.
* [Collecting diagnostics](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/): Learn how to preview a collection, collect a diagnostic bundle, and choose the hosts, segments, time range, and items to collect.
* [Masking sensitive data](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/): Learn how to mask passwords, IP addresses, personal data, statement values, and object names in a WarehousePG Support bundle, and how to write your own masking rules.
* [Advanced scenarios](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/advanced_scenarios/): Learn how to collect diagnostics when the coordinator is stopped and from the standby host.
* [Reference](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/): Reference documentation for the whpg-support command, its options, the items it collects, and the bundle it writes.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
