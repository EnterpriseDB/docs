---
title: whpg_live_query_plan release notes
description: Release notes for the whpg_live_query_plan extension for WarehousePG.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/whpg-live-query-plan/release_notes/
lastModified: 2026-12-16T12:03:17Z
---

# whpg\_live\_query\_plan release notes

These release notes cover what's new in each release of the `whpg_live_query_plan` extension.

## 1.1.0

Release date: December 16, 2026

### Features

- **Slow-query history export:** The coordinator can export a record of each slow statement, with its timing, I/O, CPU, memory, plan nodes, and query text, to a local OpenTelemetry collector. Export is off by default. Set `whpg_live_query_plan.export_min_duration` and `whpg_live_query_plan.otlp_endpoint` to turn it on, and use `whpg_export_stats()` to see how many records were sent or dropped.
- **Plan node details:** The live plan functions and `whpg_live_query_plan_view` have a new `node_details` column with what `EXPLAIN` prints for each node, such as `Filter` and `Sort Key`. WarehousePG Enterprise Manager (WEM) 1.7 and later read it to show step details. Set `whpg_live_query_plan.node_details` to `off` to leave it out.
- **New settings:** `whpg_live_query_plan.node_details`, `export_min_duration`, `otlp_endpoint`, `export_detail`, `export_final_wait`, `sample_interval`, and `sample_database`. See the [settings reference](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/) for the defaults.

### Improvements

- `whpg_live_query_plan_summary()` and the exported records now give the same per-node spread, such as `row_skew` and `time_skew`.
- Segments now keep the final counters of finished nodes and processes, so they stay in the totals while other segments still work.

### Bug fixes

- Fixed the progress estimate for Redistribute and Broadcast Motion nodes, which read about the number of segments times too high.
- Fixed statements run inside another statement flooding the finished-segment ring with copies of the outer plan's nodes.
- Fixed crashes when a transaction abort closes a cursor, and on a missing resource group.
- Fixed a race that could leave a torn row in the finished-segment ring.
- Fixed missing live counters on WarehousePG 7.4 when the extension was built against 7.7. One build now works on every minor release of its major version.
- Fixed the sampler and export workers so they survive a segment failure, don't send duplicate records, and treat permanent HTTP errors as final.
- Fixed a `COMMIT` that closes many cursors so it waits for at most one final reading.
- Fixed several crashes on WarehousePG 6.

### Security

- Statements that can hold credentials aren't exported with their text or plan. These are statements that manage roles, user mappings, servers, or subscriptions, `COPY ... PROGRAM`, `ALTER SYSTEM`, and any statement whose text has a keyword such as `password`, `secret`, or `token`. The check doesn't catch every possible credential, and exported query text can contain personal data, so review what a record holds before you turn on export.
- `otlp_endpoint` must be on the coordinator host, because records are sent as plain HTTP.

### Upgrade considerations

- Restart the cluster after you install the new library, and then update the extension in each database. See [Upgrading the live query plan extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/upgrading/#upgrading-the-live-query-plan-extension).
- The update drops and recreates the live plan functions and `whpg_live_query_plan_view`, and restores their privileges. If an object of your own depends on them, the update fails. Drop those objects before the update and re-create them afterward.

## 1.0.0

Release date: November 24, 2026

- First release of `whpg_live_query_plan`. It adds the functions `whpg_live_query_plan`, `whpg_live_query_info`, `whpg_live_query_plan_summary`, `whpg_live_query_io`, `whpg_live_query_procs`, `whpg_live_query_proc_skew`, and `whpg_backend_procs`. Together they provide the live plan, process, and disk I/O data of a running query, including the per-node totals and skew. WarehousePG Enterprise Manager (WEM) 1.6 and later use this data to show live query plans.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
