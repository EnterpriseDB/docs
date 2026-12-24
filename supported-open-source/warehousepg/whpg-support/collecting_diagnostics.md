---
title: Collecting diagnostics
description: Learn how to preview a collection, collect a diagnostic bundle, and choose the hosts, segments, time range, and items to collect.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/
lastModified: 2026-12-15T14:27:59Z
---

# Collecting diagnostics

Collect diagnostics by running `whpg-support log_collector` as the cluster's administrative user on the WarehousePG (WHPG) coordinator host. Each run writes one bundle that you attach to your support case. For every option, see the [`log_collector` reference](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/whpg-support/).

## Previewing a collection

Before you collect, use `-dryrun` to preview a run. The preview collects nothing. The coordinator and standby are always included, and the following example also selects the segments with content IDs 0 and 1, and their mirrors.

```bash
whpg-support log_collector -c 0,1 -dryrun
```

The preview reports the following:

- Whether the coordinator is up, the time range the logs cover, and what the run masks.
- For each host, the size of its logs, and for each selected segment its content ID, database ID, role, data directory, and the number and size of its log files.
- The total size of the logs before compression, and the free space in the output directory. The run stops if the free space falls below the limit.
- The items the run collects.

To list every item the utility can collect and how it gets each one, run the following command:

```bash
whpg-support log_collector -describe
```

## Collecting a bundle

Run the command without `-dryrun` to collect a bundle. With no selection options, the utility collects from the coordinator and standby, with logs for yesterday and today. For example, to collect segments 0 and 1 along with the coordinator and standby, run the following command:

```bash
whpg-support log_collector -c 0,1
```

Messages go to standard error, and the last line on standard output is the path of the bundle. Each message starts with the time since the run began, such as `[ 12.3s]`, so a slow step shows at once. The command exits with code 0 after it collects every selected host and segment. For the other exit codes, see [Exit codes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/whpg-support/#exit-codes).

The run log in the bundle, `whpg-support.log`, has the same messages and times. Its second line is the command that started the run. The utility also appends each run's log to `~/gpAdminLogs/whpg-support_<date>.log` on the host, so you can tell later what each bundle holds.

### Selecting hosts and segments

By default, `whpg-support` collects only the coordinator and standby. Use the following options to add segments to a run. You can combine them, and the utility collects every segment that at least one option selects. For example, `-c 0 -h sdw2` collects the segments with content ID 0 together with all the segments on the host `sdw2`.

| Option              | Collects                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-c <ID,...>`       | The segments with these content IDs, with their mirrors.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `-h <host,...>`     | The segments on these hosts. You can't use `-h` with `-hostfile`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `-hostfile <file>`  | The segments on the hosts listed in the file. Put one host on each line, or separate hosts with commas. Lines that start with `#` are ignored. You can't use `-hostfile` with `-h`.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `-failed-segs`      | Segments that are down, aren't in their preferred role, or have an entry in `gp_configuration_history` inside the time range. The `gp_configuration_history` table also records routine events, such as a mirror syncing, so on a cluster created inside the time range the option selects every segment. To collect fewer segments, use `-c` instead of `-failed-segs`. Needs a running coordinator. See [Collecting when the coordinator is stopped](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/advanced_scenarios/#collecting-when-the-coordinator-is-stopped). |
| `-skip-coordinator` | Leaves out the coordinator and standby.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

For example, to skip the default collection from the coordinator and standby, and collect only segments 0 and 1, run the following command:

```bash
whpg-support log_collector -skip-coordinator -c 0,1
```

If you name a content ID or host that isn't in the cluster, the command stops with exit code 2, so the utility never silently collects less than you asked for. For example, an unknown host prints the following error:

```text
whpg-support: host "sdw3" is not in the cluster
```

### Choosing the time range

The time range decides which server logs and cluster management utility logs (`gpAdminLogs`) the utility collects. By default, the range starts at midnight yesterday and ends at the end of today, so a run in the morning covers the night before. From `gpAdminLogs`, it collects the files that changed since the start, and the end of the range doesn't apply.

Use `-start` and `-end` to change the range. Write each as `YYYY-MM-DD` or `"YYYY-MM-DD HH:MM"`. A start date without a time begins at 00:00:00, and an end date without a time ends at 23:59:59. An end time with a minute includes that whole minute. Times are the cluster's local times, without a time zone, as the server writes them in log file names.

```bash
whpg-support log_collector -start "2026-11-19 08:00" -end "2026-11-19 12:30"
```

### Leaving items out

Use `-exclude` with a comma-separated list of item names to leave items out of a run. Item names are listed in [Collectable items](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/#collectable-items) and by `-describe`. For example, to collect everything except the server logs, which is useful when the logs hold data that must stay on site, run the following command:

```bash
whpg-support log_collector -exclude server_logs
```

### Choosing the output

Without `-dir`, `whpg-support` writes the bundle to the current directory. Use `-dir` to choose another directory. The directory must exist, and the free-space check applies to it. If the directory doesn't exist, the command stops with exit code 2.

```bash
whpg-support log_collector -c 0 -dir ~/out/support
```

### Identifying the cluster

If the cluster is managed in [WarehousePG Enterprise Manager (WEM)](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/), use `-cluster-name <name>` with the cluster's name in WEM. The utility records the name together with the cluster's database system identifier in `manifest.json`, the same way WEM identifies the cluster, so EDB Support can match the bundle to that cluster.

### Stopping a run

Press Ctrl-C or use `kill` to stop a run. The utility removes its temporary files, writes no bundle, and exits with code 2. If a host was killed during a run and left a temporary folder behind, the next run on that host removes it.

### Sending the bundle to EDB Support

Attach the `.tar.gz` bundle to your support case. If you masked IP addresses or names, don't attach the `.mask-map.txt` file unless EDB Support asks for the real values. If your rules mask secrets, never send the map file. See [Masking sensitive data](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
