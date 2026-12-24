---
title: Live query plan extension reference
description: Reference for the settings, functions, and view of the whpg_live_query_plan extension that WEM uses to show the live plan of a running query.
product: WarehousePG Enterprise Manager
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/
lastModified: 2026-12-16T12:03:17Z
---

# Live query plan extension reference

Set these parameters on the WarehousePG cluster, not in WEM, to tune the `whpg_live_query_plan` extension behind the live plan. The defaults work for most clusters. The page also lists the [functions and view](#functions-and-view) that the extension adds. See [Viewing query plans](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/queries/live-query-plan/).

## Setting the extension's parameters

All of the extension's parameters use the `whpg_live_query_plan.` prefix. Set them with `gpconfig` as `gpadmin` on the coordinator. A parameter marked **Restart** in the [extension](#extension-parameters) and [WarehousePG](#warehousepg-parameters-the-live-plan-depends-on) parameter tables takes effect after you run `gpstop -raf`. A parameter marked **Reload** takes effect after you run `gpstop -u`.

For example:

```bash
gpconfig -c whpg_live_query_plan.max_slots -v 400
gpstop -raf
```

To check the current value, run `SHOW whpg_live_query_plan.max_slots;`.

## Extension parameters

| Parameter                                   | Default            | Range                                 | Applies                              | Description                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------- | ------------------ | ------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `whpg_live_query_plan.max_slots`            | `0`                | 0–262143                              | Restart                              | Number of statements the extension can track at once. `0` uses the value of `max_connections`. A statement that starts when all slots are in use has no live plan. Each slot uses `whpg_live_query_plan.slot_bytes` of shared memory on the coordinator.                                                                                        |
| `whpg_live_query_plan.slot_bytes`           | `131072` (128 KiB) | 4096–268435456                        | Restart                              | Shared memory for the plan of each tracked statement, in bytes. The default holds about 454 steps. Raise it for statements with deep partition trees. A plan that doesn't fit is cut off, and `plan_truncated` is true in the output of `whpg_live_query_plan`.                                                                                 |
| `whpg_live_query_plan.timing`               | `on`               | `on`, `off`                           | Reload                               | Record the time each step takes, as `EXPLAIN ANALYZE` does. This adds a small CPU cost to every tracked statement. With `off`, step times stay at zero and the other counters aren't affected.                                                                                                                                                  |
| `whpg_live_query_plan.summary_max_segments` | `5`                | 0–64                                  | Reload or session                    | Number of segments in each of the **Top segments by rows** and **Slowest segments by time** lists of a step. `0` leaves both lists empty. To change it for one SQL session, use `SET whpg_live_query_plan.summary_max_segments = 10;`.                                                                                                          |
| `whpg_live_query_plan.finished_rows`        | `16384`            | 0–4194304                             | Restart                              | Number of entries that keep the final counters of segments that have finished a step, so they stay in the totals and the skew while other segments still work. `0` turns this off.                                                                                                                                                              |
| `whpg_live_query_plan.node_details`         | `on`               |                                       | Reload                               | Record the details of each plan step, such as its sort key, group key, join condition, and filter. WEM 1.7 reads them to show step details in the live plan. With `off`, the live plan shows without step details. A plan with about 400 steps or more at the default `slot_bytes` has no step details. Needs extension version 1.1.0 or later. |
| `whpg_live_query_plan.export_min_duration`  | `-1` (off)         | -1–2147483647                         | Superuser                            | Export a record for each statement that runs at least this long, in milliseconds. WEM saves a historical query plan only for statements that ran at least this long. `0` saves every statement, including WEM's own monitoring queries, so use it only for testing.                                                                             |
| `whpg_live_query_plan.otlp_endpoint`        | Empty (off)        |                                       | Restart to turn on, reload to change | Where the coordinator sends exported records over OTLP/HTTP. It must be a plain `http://host:port` URL on the coordinator host (`localhost`, `127.x.x.x`, or `[::1]`). The extension adds `/v1/logs` and `/v1/traces` to any path, so don't include them.                                                                                       |
| `whpg_live_query_plan.export_detail`        | `verbose`          | `off`, `basic`, `standard`, `verbose` | Superuser                            | How much each exported record holds.                                                                                                                                                                                                                                                                                                            |
| `whpg_live_query_plan.export_final_wait`    | `500` ms           | 0–10000                               | Superuser                            | How long a slow statement waits for a last reading of its segments when it ends.                                                                                                                                                                                                                                                                |
| `whpg_live_query_plan.sample_interval`      | `5000` ms          | 0–2147483647                          | Reload                               | How often the sampler worker collects the per-segment numbers while statements run. `0` turns the sampler off, and values below `1000` are raised to `1000`.                                                                                                                                                                                    |
| `whpg_live_query_plan.sample_database`      | `postgres`         |                                       | Restart                              | The database where the sampler runs. Install the extension in it, at version 1.1.0 or later. Otherwise, exported records have no per-segment data.                                                                                                                                                                                              |

> **Note**
>
> Each entry uses 168 bytes on every segment and mirror. The default uses about 2.6 MiB and the maximum uses 672 MiB. The coordinator and the standby coordinator use 72 bytes for each entry, which is about 1.1 MiB by default and 288 MiB at the maximum. The oldest entries are overwritten first. A larger `finished_rows` makes every refresh of the live plan slower, because each segment scans all the entries. Raise it only when the totals of a long query lose finished segments while many short statements run.

## WarehousePG parameters the live plan depends on

The live plan also depends on these WarehousePG parameters. For the full descriptions of `shared_preload_libraries` and `track_activity_query_size`, see the configuration parameters in the WarehousePG [6](https://www.enterprisedb.com/docs/warehousepg/6/ref_guide/config_params/guc-list/) and [7](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/) documentation.

| Parameter                   | Required value                                                       | Applies | Description                                                                                                                                                                                                                                                                        |
| --------------------------- | -------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shared_preload_libraries`  | Includes `whpg_live_query_plan`                                      | Restart | Loads the extension on the coordinator, standby, every segment, and every mirror. Keep the libraries that are already listed. See [Installing the live query plan extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/live-query-plan/). |
| `gp_enable_query_metrics`   | `on`                                                                 | Restart | Collects the per-step counters on every segment. Without it, no plan is recorded.                                                                                                                                                                                                  |
| `gp_instrument_shmem_size`  | 5 MB or more (default)                                               | Restart | Size of the shared memory for the per-step counters. Raise it, for example to `20MB`, if every step in the live plan shows no data or `gp_instrument_shmem_summary()` shows that the slots are exhausted.                                                                          |
| `track_activity_query_size` | Large enough for your longest statement (1024 characters by default) | Restart | Number of characters WarehousePG keeps of a running statement. If a statement is longer, the **Query** tab in the live plan shows it cut off. The plan and its step details aren't affected. For example, set it to `8kB`.                                                         |

## Functions and view

The extension adds functions and a view that return the plan, processes, and disk I/O of a running statement. WEM calls them to show the live query plan. You can also call them from `psql`. Most functions take either the backend process ID of a statement (`pid`) or its session key: the session ID (`ssid`) and the command count (`ccnt`).

### Live plan

| Function                       | Arguments                   | Description                                                                                                                                                                            |
| ------------------------------ | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `whpg_live_query_plan`         | `pid`, or `ssid` and `ccnt` | Returns the plan nodes of a running statement, with the per-node and per-segment counters.                                                                                             |
| `whpg_live_query_plan_summary` | `pid`, or `ssid` and `ccnt` | Returns one row for each plan node, with the totals, minimum, maximum, and average across segments, the skew, the progress against the optimizer's estimate, and the slowest segments. |
| `whpg_live_query_plan_all`     | None                        | Returns the plan nodes of every running statement.                                                                                                                                     |
| `whpg_live_query_info`         | `pid`                       | Returns the identifying details of a running statement, such as its query ID, session ID, and start time.                                                                              |

The functions return a `node_details` column from version 1.1.0. It holds what `EXPLAIN` prints for each node, such as `Filter`, `Hash Cond`, and `Sort Key`, as JSON text. Set [`whpg_live_query_plan.node_details`](#extension-parameters) to `off` to leave it out.

### Disk I/O and processes

| Function                    | Arguments                   | Description                                                                                                                                              |
| --------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `whpg_live_query_io`        | `pid`, or `ssid` and `ccnt` | Returns the block and disk reads and writes of a statement on each segment.                                                                              |
| `whpg_live_query_procs`     | `pid`, or `ssid` and `ccnt` | Returns the processes of a statement on each segment, with their CPU time, I/O wait, memory, and disk reads and writes.                                  |
| `whpg_live_query_proc_skew` | `pid`, or `ssid` and `ccnt` | Returns the CPU, memory, and disk skew of the processes in each slice of a statement.                                                                    |
| `whpg_backend_procs`        | None                        | Returns every backend process in the cluster, with its state, wait event, operating system state, CPU time, I/O wait, memory, and disk reads and writes. |

### Export

| Function            | Arguments | Description                                                                                                                                    |
| ------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `whpg_export_stats` | None      | Returns how many records the slow-query export queued, sent, and dropped, and how many statements the sampler handled. Added in version 1.1.0. |

### View

`whpg_live_query_plan_view` returns the live plan of every running statement, with one row for each plan node and segment. It has the same columns as `whpg_live_query_plan_all`, so you can join it with distributed tables. In the view:

- `segindex` is `-1` for rows from the coordinator, and for a node that no segment has reported yet.
- `ntuples_total` is the sum of `tuples` across the segments for the node.
- `no_data` is `true` when no segment has reported for the node.

### Helper functions

The extension also installs helper functions that the functions above use: `whpg_collect_*`, `whpg_live_query_plan_rows`, and `whpg_lqp_command_of` and `whpg_lqp_session_of`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
