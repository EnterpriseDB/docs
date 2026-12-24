---
title: WarehousePG Disaster Recovery command reference
description: Full reference for all whpg-dr subcommands, options, and examples.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/
lastModified: 2026-12-22T09:03:47Z
---

# WarehousePG Disaster Recovery command reference

Run all `whpg-dr` commands as the WarehousePG cluster owner, typically `gpadmin` on the coordinator.

## Global options

All `whpg-dr` commands accept the following options:

| Option                     | Default             | Description                                                     |
| -------------------------- | ------------------- | --------------------------------------------------------------- |
| `--log-dir <path>`         | `$HOME/gpAdminLogs` | Directory for log files.                                        |
| `--log-file-level <level>` | `debug`             | Log file verbosity (`debug`, `info`, `warn`, `error`, `fatal`). |

---

## whpg-dr archiving resume

Resumes WAL archiving after a suspension and reloads the cluster configuration. See [Handling storage outages](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#handling-storage-outages) for the full procedure.

> **Important**
>
> After resuming, take a fresh base backup before creating new restore points. WAL generated during the suspension window is permanently lost.

```bash
whpg-dr archiving resume <cluster_name> [options]
```

| Option                  | Description                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--restart-mode <mode>` | How the restart stops the cluster when resuming turns `archive_mode` back on. Accepts `smart` (default), `fast`, or `immediate`, described below. A resume that only reloads the configuration ignores this option. |

The `--restart-mode` modes are:

- `smart` (default) waits for client sessions to end. If a session stays connected, `gpstop` waits for its stop timeout (120 seconds by default) and then force-stops the coordinator with SIGQUIT.
- `fast` ends client sessions, rolls back their transactions, and stops cleanly. Use it when clients might still be connected.
- `immediate` stops all instances without a clean shutdown, so the cluster runs crash recovery at the next start. The command prints a warning first.

---

## whpg-dr archiving suspend

Suspends WAL archiving on the primary cluster. See [Handling storage outages](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#handling-storage-outages) for the full procedure.

> **Warning**
>
> WAL generated while archiving is suspended is permanently lost. The command refuses to run on a cluster that is already suspended or in an inconsistent state.

```bash
whpg-dr archiving suspend <cluster_name> [options]
```

| Option            | Description                                                                 |
| ----------------- | --------------------------------------------------------------------------- |
| `--reason <text>` | Human-readable explanation for the suspension, recorded in the marker file. |

**Example:**

```bash
whpg-dr archiving suspend my_cluster --reason "S3 endpoint down since 14:30"
```

---

## whpg-dr backup

Takes a full physical backup of the coordinator and all primary segment data directories in parallel. See [Taking a base backup](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#performing-a-base-backup) for usage in context.

```bash
whpg-dr backup <cluster_name> [options]
```

| Option                      | Description                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--barman-jobs <n>`         | Parallel workers per segment. Defaults to `1`. Overrides [`barman_options.jobs`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#backup-configuration-yaml) from the configuration. Raise it to increase parallelism, sizing it as approximately `host_cores / primaries_per_host`. Most impactful for S3 storage, where upload concurrency is often the bottleneck. |
| `--check-timeout <seconds>` | Wait up to this many seconds for Barman checks to pass before starting the backup. Pass `0` to disable the timeout entirely.                                                                                                                                                                                                                                                                                              |
| `--dry-run`                 | List targets and commands without executing.                                                                                                                                                                                                                                                                                                                                                                              |
| `--name <name>`             | Name for the backup. Defaults to a timestamp-based name, for example `20260624T195641_base_backup`.                                                                                                                                                                                                                                                                                                                       |

If a backup fails or is interrupted (for example with Ctrl-C or SIGTERM) after the backup starts, the command reports what the run left in the backup catalog. The report says whether [`whpg-dr create-restore-point`](#whpg-dr-create-restore-point) can make the backup restorable while it's the newest complete backup, or which [`whpg-dr delete`](#whpg-dr-delete) command removes it. It also says whether retention will expire the backup. A backup left incomplete or without a restore point isn't restorable and doesn't count toward retention. If the run failed after the restore point was created, the report says the backup can be restored with `--target-name`. The command doesn't delete anything automatically.

**Example:**

```bash
whpg-dr backup my_cluster --name before_schema_migration
```

---

## whpg-dr cancel replica

Stops the replica command that holds the cluster lock, such as `replica enable` or `replica step`. The command sends `SIGTERM`, waits up to 30 seconds for the lock to be released, and never cancels a backup, restore, promote, or status command. Run it on the host that runs the operation. See [Canceling a replica command](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#canceling-a-replica-command).

```bash
whpg-dr cancel replica <cluster_name>
```

Run the command that you canceled to resume it. If no replica operation is running, `cancel replica` prints so and exits 0.

---

## whpg-dr check

Runs health checks against all segments to verify that WAL archiving is configured and working correctly. Run after [configuring the primary cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/) to confirm the setup is healthy.

```bash
whpg-dr check <cluster_name> [options]
```

| Option                      | Description                                            |
| --------------------------- | ------------------------------------------------------ |
| `--check-timeout <seconds>` | Maximum time to wait for each segment check.           |
| `--jobs <n>`                | Maximum number of concurrent checks. Defaults to `16`. |

**Example:**

```bash
whpg-dr check my_cluster --check-timeout 60
```

---

## whpg-dr check-backup

Troubleshooting command only. Diagnoses the status of a specific base backup. The command refuses incomplete and in-progress backups.

Run from a recovery site, the command is read-only. It reads each server's `backup.info` and lists the archived WAL instead of running `barman check-backup`, so it can't change the backup's status in the shared catalog. For a backup marked `FAILED`, the output says whether the mark is stale, meaning every WAL segment is archived, or real. See [Stale FAILED mark on S3 storage](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#stale-failed-mark-on-s3-storage).

```bash
whpg-dr check-backup <cluster_name> [options]
```

| Option                 | Description                       |
| ---------------------- | --------------------------------- |
| `--backup-name <name>` | Name of the base backup to check. |

**Example:**

```bash
whpg-dr check-backup my_cluster --backup-name 20260601T120000_base_backup
```

---

## whpg-dr clean-lock-file

Removes a stale lock file left by an interrupted `create-restore-point` command. Only run this command when no other `whpg-dr` process is running for this cluster. See [Restore point failures](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#restore-point-failures) for context.

```bash
whpg-dr clean-lock-file <cluster_name> [options]
```

| Option      | Description                                   |
| ----------- | --------------------------------------------- |
| `--dry-run` | Show what would be cleaned without executing. |

---

## whpg-dr configure backup

Reads the backup YAML, configures WAL archiving on the primary cluster, and distributes Barman configuration to all segment hosts. See [Configuring the primary cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/) for setup instructions.

```bash
whpg-dr configure backup <backup_config_file> [options]
```

| Option                  | Description                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--dry-run`             | Print planned actions without executing.                                                                                                                                                                                                                                                                                                                |
| `--reconfigure`         | Redistribute regenerated Barman configuration files without changing cluster settings or restarting the cluster. Use after an OS migration or SSH key rotation, and after upgrading from a release earlier than 1.1.1.                                                                                                                                  |
| `--restart-mode <mode>` | How the cluster restart that applies the archive settings stops the cluster ([`gpstop -ar -M <mode>`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpstop/)). Accepts `smart` (default), `fast`, or `immediate`, described below. `--reconfigure` ignores this option because it doesn't restart the cluster. |

The `--restart-mode` modes are:

- `smart` (default) waits for client sessions to end. If a session stays connected, `gpstop` waits for its stop timeout (120 seconds by default) and then force-stops the coordinator with SIGQUIT.
- `fast` ends client sessions, rolls back their transactions, and stops cleanly. Use it when clients might still be connected.
- `immediate` stops all instances without a clean shutdown, so the cluster runs crash recovery at the next start. The command prints a warning first.

**Example:**

```bash
whpg-dr configure backup /home/gpadmin/backup.yaml --reconfigure
```

---

## whpg-dr configure reset

Removes `whpg-dr` configuration from a cluster. Run on the primary site only.

```bash
whpg-dr configure reset <cluster_name> [options]
```

| Option                  | Description                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `--dry-run`             | Print planned actions without executing.                                                               |
| `--restart-mode <mode>` | How the restart stops the cluster. Accepts `smart` (default), `fast`, or `immediate`, described below. |

The `--restart-mode` modes are:

- `smart` (default) waits for client sessions to end. If a session stays connected, `gpstop` waits for its stop timeout (120 seconds by default) and then force-stops the coordinator with SIGQUIT.
- `fast` ends client sessions, rolls back their transactions, and stops cleanly. Use it when clients might still be connected.
- `immediate` stops all instances without a clean shutdown, so the cluster runs crash recovery at the next start. The command prints a warning first.

> **Note**
>
> `configure reset` cleans up the backup-side configuration only. It doesn't remove restore-side configuration on the DR cluster.

---

## whpg-dr configure restore

Configures the DR cluster for restore. Reads the restore YAML, checks the WarehousePG version on the coordinator and every segment host, maps source segments to DR hosts, generates Barman restore configuration files, and distributes them to all DR segment hosts. A WarehousePG major version that differs from the backup's returns an error, and an older minor or patch release returns a warning. While a [read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/) is enabled, the command fails if the new file changes the DR hosts, the `pg_user`, or the repository. See [Changing the restore configuration](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#changing-the-restore-configuration). For setup instructions, see [Setting up the DR cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/configuring-dr/).

```bash
whpg-dr configure restore <restore_config_file> [options]
```

| Option                 | Description                                                                                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--backup-name <name>` | Use a specific base backup from the repository. Defaults to the backup associated with the latest restore point. Omit on the initial configure, then run `whpg-dr list-backup` to see available names and re-run with `--backup-name` if needed. |
| `--dry-run`            | Print planned actions without executing.                                                                                                                                                                                                         |

**Example:**

```bash
whpg-dr configure restore /home/gpadmin/restore.yaml --backup-name 20260601T120000_base_backup
```

---

## whpg-dr cron

Enforces the configured retention policy by expiring old backups and cleaning up their associated restore-point metadata. The cluster doesn't need to be running. See [Managing backup retention](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#managing-backup-retention) for setup instructions.

```bash
whpg-dr cron <cluster_name> [options]
```

> **Note**
>
> `whpg-dr cron` doesn't run concurrently with `backup`, `delete`, or `create-restore-point`. If another operation holds the cluster lock, it exits immediately. For S3 storage, the S3 endpoint must be reachable from the coordinator and all segment hosts.

| Option      | Description                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `--dry-run` | Print the `barman cron` command and the retention plan without executing or acquiring the lock. |

`whpg-dr` applies retention to whole cluster backups, not to each segment separately. Only restorable backups count toward the policy, meaning backups that are `DONE` on every segment and have a restore point. The command keeps the newest restorable backups that the policy asks for, never fewer than `minimum_redundancy` or one. It deletes every older backup, including failed and partial ones, in the same way as [`whpg-dr delete`](#whpg-dr-delete). Nothing newer is deleted. A backup in `WAITING_FOR_WALS` neither counts toward the policy nor gets deleted until Barman marks it `DONE` or `FAILED`.

After retention, the command reconciles the restore-point metadata with the backup catalog. If it can't read the catalog, or if every restore point is slated for removal, it removes no restore points and exits with a non-zero status. Backups that retention already deleted in that run stay deleted. If the backups were removed outside `whpg-dr`, remove the restore-point directories that the command lists and run it again.

`whpg-dr` doesn't write `retention_policy` into the Barman configuration. Configuration generated by an earlier release still contains it, so the command refuses to run until you regenerate it with `whpg-dr configure backup --reconfigure <config_file>`. Until then, Barman's WAL maintenance also pauses, and on POSIX storage archived WAL waits in each server's `incoming/` directory.

---

## whpg-dr create-restore-point

Creates a cluster-wide consistent restore point. See [Creating a restore point](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#creating-a-restore-point) for usage in context.

```bash
whpg-dr create-restore-point <cluster_name> [options]
```

| Option            | Description                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `--dry-run`       | Show what would be done without executing.                                                                                                |
| `--suffix <text>` | Appended to the auto-generated timestamp prefix in the restore point name, for example `20260615-143022R_<suffix>`. Must not be `latest`. |

If the latest completed backup has no `segment_configuration.csv`, which happens when a backup fails after it finished on every segment, the command regenerates the file from `gp_segment_configuration`. It does so only when the live primaries still match the configured topology and that topology was recorded before the backup started. Otherwise it skips the backup with a warning and anchors the restore point to the newest older usable backup. `--dry-run` shows the decision first.

**Example:**

```bash
whpg-dr create-restore-point my_cluster --suffix before_etl_load
```

---

## whpg-dr delete

Deletes a base backup and all its associated restore points from the storage repository. Run on the primary cluster only. See [Deleting backups](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#deleting-backups) for usage in context.

```bash
whpg-dr delete <cluster_name> [options]
```

| Option                 | Description                                                      |
| ---------------------- | ---------------------------------------------------------------- |
| `--backup-name <name>` | Name of the base backup to delete. Required.                     |
| `--dry-run`            | Show what would be deleted without executing.                    |
| `--jobs <n>`           | Maximum number of concurrent delete operations. Defaults to `8`. |

> **Warning**
>
> Deleting a backup removes all restore points associated with it. Retain at least one base backup at all times.

If the backup is the anchor of a [read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/), the command prints a warning and carries on. The replica keeps serving its anchor, but can no longer be restored there. If the backup is the oldest, deleting it also removes the WAL that the replica needs to step. The warning appears only when the primary and the DR site share one `WHPG_DR_HOME`, so check `replica status` on the DR site before you delete a backup. See [Deleting backups and retention](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#deleting-backups-and-retention).

**Example:**

```bash
whpg-dr delete my_cluster --backup-name 20260513T181327_base_backup
```

---

## whpg-dr estimate-defer

Suggests a `vacuum_defer_cleanup_age` value for the primary cluster, based on its transaction rate, to reduce recovery conflicts on a [read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/). The command changes nothing. Run it on the primary coordinator host during a busy period. See [Tuning recovery conflicts](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#tuning-recovery-conflicts).

```bash
whpg-dr estimate-defer <cluster_name> --interval <duration> [--window <duration>] --margin <factor>
```

| Option                  | Description                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `--interval <duration>` | Required. Time between the two samples.                                                                 |
| `--window <duration>`   | Source time between the restore points of two consecutive steps. Defaults to the value of `--interval`. |
| `--margin <factor>`     | Required. Safety factor, at least 1.                                                                    |

The command prints a table with a delta and an `xmin` lag column for each content, the suggested value, and the `gpconfig` command that applies it. For example:

```bash
whpg-dr estimate-defer my_cluster --interval 30s --window 5m --margin 2
```

```output title="Output"
Suggested vacuum_defer_cleanup_age: 47640
Apply on the source with: gpconfig -c vacuum_defer_cleanup_age -v 47640 && gpstop -u
```

The command also prints the table and the sampled transaction counts, which this example omits, and a note that append-optimized tables are protected only when the primary runs WarehousePG 7.6.0 or later. It prints no suggestion and exits 0 if the samples saw no transactions. Sample again. It exits 1 if the suggestion exceeds the maximum of 1000000. In that case, shorten the window by stepping more often, end long-running transactions, or accept more conflict cancellations.

Use a `--window` longer than the step cadence when restore points are taken less often than the replica steps, and leave room for a step that fails or is skipped. A transaction that's running at the restore point a step moves to, such as a long load or a session that's idle in a transaction, adds its own age, which no earlier sample sees. Sample over a representative period.

---

## whpg-dr list-backup

Lists all base backups in the storage repository, along with their associated restore points. See [Listing base backups](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#listing-base-backups) for usage in context.

```bash
whpg-dr list-backup <cluster_name> [options]
```

| Option          | Description                                                                                |
| --------------- | ------------------------------------------------------------------------------------------ |
| `--detail`      | Show additional metadata for each backup.                                                  |
| `--from <time>` | Filter backups starting from this date or time, in one of the ISO formats described below. |
| `--to <time>`   | Filter backups up to this date or time, in the same format as `--from`.                    |

The `--from` and `--to` options accept only ISO formats:

- `YYYY-MM-DD`, optionally followed by `T` or a space and `HH:MM[:SS[.fraction]]`.
- A value without a zone is read as local time on the host running the command, like the times in the output.
- To specify another zone, add `Z`, a numeric offset (`+08:00`, `+0800`, or `+08`), or `UTC`/`GMT` after the time.
- Other forms are refused, including `Oct 14 2026`, `20261014`, Unix seconds, and zone names other than `UTC` or `GMT`.

`whpg-dr list-backup` also shows backups in the `WAITING_FOR_WALS` state. A backup is in this state after its base copy finishes and until all the WAL it needs is archived. The backup moves to `DONE` during a [`whpg-dr cron`](#whpg-dr-cron) run, possibly a later one. Until then, retention doesn't count it. The command also shows the correct WAL size.

**Example:**

```bash
whpg-dr list-backup my_cluster
```

```output title="Output"
Full backup: 20260624T195641_base_backup
└── Restore Points:
    ├── 20260624-195718R_whpgdr_full_backup: 2026-06-24 19:57:18
    ├── 20260624-200623R_delta_test: 2026-06-24 20:06:23
    └── 20260625-141506R_scheduled: 2026-06-25 14:15:06
```

---

## whpg-dr list-cluster

Lists all clusters that `whpg-dr` has configuration for on the current host, including clusters that have only a restore configuration. The output shows each cluster's name, storage type, storage path, and the `WHPG_DR_HOME` directory that holds its configuration.

```bash
whpg-dr list-cluster
```

```output title="Output"
CLUSTER NAME  TYPE  STORAGE PATH            WHPG_DR_HOME
------------  ----  ------------            ------------
my_cluster    s3    s3://my-dr-bucket/whpg  /home/gpadmin/.whpg-dr
```

If no clusters are configured, the command prints the `WHPG_DR_HOME` directory it scanned. Use this output to check whether `WHPG_DR_HOME` points to the directory you expect:

```bash
whpg-dr list-cluster
```

```output title="Output"
WHPG_DR_HOME: /home/gpadmin/.whpg-dr
No configured clusters found.
```

---

## whpg-dr list-restore

Shows the current restore state of the DR cluster, including the last completed restore point, the base backup used, and the status and replay LSN of each segment. On a cluster that has a read replica, the output starts with a `Replica` section. It reports the state from the files on the DR coordinator only and doesn't contact the hosts, so use [`replica status`](#whpg-dr-replica-status) for the live view.

```bash
whpg-dr list-restore my_cluster
```

```output title="Output"
Replica
-------
State:          serving
Reads trusted:  yes
Generation:     1
Anchor:         20260615-143022R (backup 20260601T120000_base_backup)
Details:        whpg-dr replica status my_cluster

Latest Completed Restore
------------------------
Restore point:  20260615-143022R
Backup name:    20260601T120000_base_backup
Restore time:   2026-06-15 15:12:44

Recovery Cluster Segment Status
--------------------------------
Content ID   Status                 Replay End LSN  Host   Path
----------   ------                 --------------  ----   ----
coordinator  shut down in recovery  0/5A001780      cdw2   /data/coordinator/gpseg-1
segment 0    shut down in recovery  0/6B001168      sdw1   /data/primary/gpseg0
segment 1    shut down in recovery  0/6B001168      sdw2   /data/primary/gpseg1
```

---

## whpg-dr list-restore-point

Lists all restore points in the storage repository. Run on either the primary or the DR coordinator. See [Listing restore points](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#listing-restore-points) for usage in context.

```bash
whpg-dr list-restore-point <cluster_name> [options]
```

| Option          | Description                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------- |
| `--from <time>` | Filter restore points starting from this date or time, in one of the ISO formats described below. |
| `--to <time>`   | Filter restore points up to this date or time, in the same format as `--from`.                    |

The `--from` and `--to` options accept only ISO formats:

- `YYYY-MM-DD`, optionally followed by `T` or a space and `HH:MM[:SS[.fraction]]`.
- A value without a zone is read as local time on the host running the command, like the times in the output.
- To specify another zone, add `Z`, a numeric offset (`+08:00`, `+0800`, or `+08`), or `UTC`/`GMT` after the time.
- Other forms are refused, including `Oct 14 2026`, `20261014`, Unix seconds, and zone names other than `UTC` or `GMT`.

The `Base Backup:` line of each group marks a base backup that can't be restored with `[NOT RESTORABLE: <reason>]`. A base backup can't be restored when a segment's backup is `FAILED` or unfinished (`STARTED`, `EMPTY`, or `SYNCING`), when a segment has no backup, or when the backup is no longer in the backup catalog. `whpg-dr check-backup` and `whpg-dr restore` refuse such a backup.

**Example:**

```bash
whpg-dr list-restore-point my_cluster
```

```output title="Output"
Listing restore points...

20260625-151506R_scheduled                June 25 2026, 15:15:06
20260625-150006R_scheduled                June 25 2026, 15:00:06
20260625-144507R_scheduled                June 25 2026, 14:45:07
20260625-143007R_scheduled                June 25 2026, 14:30:07
20260625-141506R_scheduled                June 25 2026, 14:15:06
20260624-200623R_delta_test               June 24 2026, 20:06:23
20260624-195718R_whpgdr_full_backup       June 24 2026, 19:57:18
    └─ Base Backup: 20260624T195641_base_backup (Full, June 24 2026, 19:56:45)
```

---

## whpg-dr promote

Promotes the DR cluster from recovery mode to a writable primary. After promotion, the cluster accepts write connections. Run on the DR coordinator's host. In every DR mode and with `--dry-run`, the command fails on any other host unless you pass `--coordinator-host-mismatch-ok`. See [Cold DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/cold-dr/), [Warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/), and [Point-in-time recovery](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/pitr/) for usage in context.

This command is blocked while the cluster has an unfinished or failed restore state. Inspect the state with `whpg-dr list-restore` and either retry with `whpg-dr restore --resume-failed` or run a new full restore before promoting.

A serving [read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/) is promoted in place, at its current anchor, without a restart or ending open sessions. See [Failing over](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#failing-over). See [Reviewing access rules after the promote](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#reviewing-access-rules-after-the-promote).

```bash
whpg-dr promote <cluster_name> [options]
```

| Option                           | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--coordinator-host-mismatch-ok` | Turn off the check that the DR coordinator's host in `restore.json` resolves to an address of this host, for example because `restore.json` holds a NAT address. The `--skip-checks` option doesn't waive that check.                                                                                                                                                                                              |
| `--dry-run`                      | Print planned actions without executing.                                                                                                                                                                                                                                                                                                                                                                           |
| `--gphome <path>`                | Path to the WarehousePG installation directory. Defaults to `$GPHOME` or `/usr/local/greenplum-db`.                                                                                                                                                                                                                                                                                                                |
| `--skip-checks`                  | Skip the pre-promote segment state check. Only use this option if you understand the risk of promoting a cluster that hasn't fully completed recovery. On a replica, it accepts nodes that left recovery outside `promote` and turns the restore-state, node-state, and tablespace checks into warnings. It never bypasses a pending step, a node that can't be probed, or a node that isn't paused at the anchor. |
| `--yes`                          | Answer yes to the confirmation. On a serving replica, this promotes in place, or stops the replica for the restart path.                                                                                                                                                                                                                                                                                           |

---

## whpg-dr replica

Manages a [read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/) on the recovery site. Run every `replica` command on the DR coordinator. See [Operating a read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/).

All `replica` subcommands accept this option:

| Option            | Description                                                                                                                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--gphome <path>` | Path to the WarehousePG installation directory on the cluster hosts. Defaults to `$GPHOME` on this host, then `/usr/local/greenplum-db`. Set it, or set `GPHOME` in the crontab, for a scheduled `replica step` on a non-default installation. |

---

## whpg-dr replica disable

Returns the DR cluster to the state it had after the restore, before [`replica enable`](#whpg-dr-replica-enable). The cluster is stopped and still in recovery, and you can run `restore --delta` or `promote` on it. Run it before a replica host and port is reused by another instance. See [Disabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#disabling-the-replica).

```bash
whpg-dr replica disable <cluster_name> [options]
```

| Option      | Description                                                                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `--dry-run` | Print the plan without changing anything.                                                                                                     |
| `--force`   | Abandon a pending step, recording the stranded state as an unresolved restore record. Also skips a node whose host can't be reached over SSH. |
| `--yes`     | Skip the confirmation.                                                                                                                        |

---

## whpg-dr replica enable

Turns a restored cluster into a serving read replica, anchored at the restore point that the restore stopped at. Every DR host must run WarehousePG 7.7.0 or later, and the command fails before it changes anything if one doesn't. An interrupted enable resumes when you run it again. See [Enabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica), [Understanding replica files](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#understanding-replica-files), and [Using backups from earlier releases](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#using-backups-from-earlier-releases).

```bash
whpg-dr replica enable <cluster_name> [options]
```

| Option                    | Description                                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--client-network <cidr>` | A network whose clients can log in with a password as any role. Repeatable. Without it, other roles can log in with a password over loopback only. Not inherited across a re-enable. |
| `--dry-run`               | Run the prechecks and print the full plan without changing anything.                                                                                                                 |
| `--timeout <duration>`    | How long to wait until every node is paused at the anchor. Defaults to `30m`. `0` waits forever.                                                                                     |
| `--yes`                   | Skip confirmations.                                                                                                                                                                  |

---

## whpg-dr replica start

Brings a stopped replica back to serving. The command starts every stopped host with the configuration already on disk, and checks that every host is paused at the anchor and that a test query passes. If configuration files are missing or stale, it points to `replica enable`. See [Stopping and starting the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#stopping-and-starting-the-replica).

```bash
whpg-dr replica start <cluster_name> [options]
```

| Option                 | Description                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| `--dry-run`            | Show what would be started without changing anything.                                         |
| `--timeout <duration>` | How long to wait for every node to pause at the anchor. Defaults to `30m`. `0` waits forever. |
| `--yes`                | Accepted for consistency with the other replica commands. `start` never prompts.              |

---

## whpg-dr replica status

Reports the replica's state, staleness, and configuration audit. The command is read-only and safe to run at any time, and its exit code carries the verdict for scripts. See [Monitoring with replica status](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#monitoring-with-replica-status).

```bash
whpg-dr replica status <cluster_name> [--json]
```

| Option   | Description                                                                   |
| -------- | ----------------------------------------------------------------------------- |
| `--json` | Print the report as a JSON object. The `exit_code` field carries the verdict. |

| Exit code | Meaning                                                                                    |
| --------- | ------------------------------------------------------------------------------------------ |
| 0         | Serving and trusted, no findings.                                                          |
| 1         | No report, for example because restore isn't configured.                                   |
| 10        | Replica switch is off: never enabled, disabled, or promoted.                               |
| 11        | Enabling is in progress or was interrupted. Run `replica enable` again to finish.          |
| 12        | A replica step is pending on a healthy replica.                                            |
| 13        | Unhealthy: stopped, unknown, degraded, disabling, inconsistent, or serving with a finding. |

A healthy replica prints:

```text
Replica Switch
--------------
Switch:            on
Status:            enabled (serving)
Generation:        2
Enabled at:        <time>
Anchor:            backup <backup>, restore point <restore_point>, published 14m ago
Conflict cancels:  3 (recovery-conflict cancellations since each node started)
Resource manager:  group (inherited from the backup)
Client networks:   10.1.0.0/16

Trust
-----
SERVING

Nodes
-----
CONTENT      HOST    STATE   REPLAY LSN  ANCHOR LSN  AT ANCHOR  CAPACITY MARGIN       GEN
coordinator  <host>  paused  <lsn>       <lsn>       yes        +150 (max_connections) 2
...

Staleness
---------
anchored reads at <restore_point>; no newer restore point exists
newest restore point is 14m old

Findings
--------
none

Exit code: 0
```

---

## whpg-dr replica step

Advances a serving replica to a newer restore point without restarting any host. An interrupted step resumes when you run it again. See [Scheduling steps](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#scheduling-steps).

```bash
whpg-dr replica step <cluster_name> [options]
```

| Option                          | Description                                                                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cron`                        | Scheduled mode. Never prompts. Exits 0 silently when there's nothing to do, exits 0 with one line when another operation holds the lock, and exits 1 on any refusal or timeout. |
| `--dry-run`                     | Run the read-only checks and print the full plan without changing anything.                                                                                                     |
| `--target-name <restore_point>` | Restore point to advance to. Defaults to `latest`. A step only moves forward.                                                                                                   |
| `--timeout <duration>`          | How long to wait until every node is paused at the target. Defaults to no limit, or `30m` under `--cron`.                                                                       |
| `--yes`                         | Skip confirmations.                                                                                                                                                             |

Every node must be running. Sessions stay connected, but running queries can be canceled by recovery conflicts while replay catches up. Queries read the new restore point only when the step finishes. On success, the command prints the new anchor and the number of recovery-conflict cancellations during the catch-up. A count above 0 is the signal to tune the replica. See [Tuning recovery conflicts](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#tuning-recovery-conflicts). For cron guidance, see [Scheduling steps](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#scheduling-steps).

---

## whpg-dr replica stop

Fast-stops every replica host but keeps the replica enabled. `replica status` then reports `STOPPED` with exit code 13, and `replica start` brings the replica back. See [Stopping and starting the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#stopping-and-starting-the-replica).

```bash
whpg-dr replica stop <cluster_name> [options]
```

| Option      | Description                                           |
| ----------- | ----------------------------------------------------- |
| `--dry-run` | Show what would be stopped without changing anything. |
| `--yes`     | Skip the confirmation.                                |

---

## whpg-dr restore

Restores the DR cluster from a base backup and WAL to a named restore point. Run on the DR cluster's coordinator host. See [Cold DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/cold-dr/), [Warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/), and [Point-in-time recovery](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/pitr/) for usage in context.

On a DR cluster with an enabled read replica, `restore` fails while a step is pending, and otherwise runs only after [`replica stop`](#whpg-dr-replica-stop). After the restore, run [`replica enable`](#whpg-dr-replica-enable) to serve again, because `replica start` fails when the anchor has moved. To move the replica forward, run [`replica step`](#whpg-dr-replica-step) instead. To start again from another backup, [rebuild the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#rebuilding-the-replica).

A full restore requires empty target data directories on the DR cluster. With S3 storage, the per-segment tablespace directories (`<location>/<dbid>` for each tablespace in the backup) must also be empty, because files left by an earlier restore can survive and return incorrect query results. Only `--delta` and `--resume-failed` reuse existing data directories. With S3 storage, `--resume-failed` first empties the data directory and the `<location>/<dbid>` tablespace directories of each segment that it restores again, which are the segments whose base restore didn't finish or whose tablespace links are broken, because the restore of a cloud backup writes into empty directories only. It refuses a segment that has a running postgres instead of clearing it.

Before restoring, the command checks the WarehousePG version on the coordinator and every segment host, and it repeats the check for `--delta` and `--resume-failed`. A different major version returns an error, and an older minor or patch release returns a warning. It also refuses incomplete, in-progress, and `FAILED` backups. For a `FAILED` backup, it reports whether the mark is stale or real. See [Stale FAILED mark on S3 storage](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#stale-failed-mark-on-s3-storage).

During a full restore, the command prints a progress line every 30 seconds for the base backup copy (bytes copied per segment, percentage, and speed) and for WAL replay (segments done, distance to the restore point's LSN, and whether replay is using a WAL file or fetching it from the archive). `--delta` and `--resume-failed` also report WAL replay progress.

```bash
whpg-dr restore <cluster_name> [options]
```

| Option                            | Description                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--target-name <name>`            | Name of the restore point to restore to. Use `latest` for the most recent restore point in storage.                                                                                                                                                                                                                                                            |
| `--delta`                         | Advance the DR cluster from its current restore point to a later one, without applying the base backup from scratch. Requires an existing restored state. Configuration changes such as `barman_options.wal_prefetch` take effect on the next delta run without a new full restore.                                                                            |
| `--barman-jobs <n>`               | Parallel workers per segment. Defaults to `1`. Overrides [`barman_options.jobs`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#restore-configuration-yaml) from the configuration. Raise it to increase parallelism. Most impactful for S3 storage, where download concurrency is often the bottleneck. |
| `--dry-run`                       | Print the planned restore operations without executing.                                                                                                                                                                                                                                                                                                        |
| `--force`                         | Skip the confirmation that a full restore asks for before it supersedes an unresolved restore goal. An earlier restore that didn't finish leaves such a goal, and so does [`replica disable --force`](#whpg-dr-replica-disable). Pass `--force` in scripts, which can't answer the prompt.                                                                     |
| `--gphome <path>`                 | Path to the WarehousePG installation directory. Defaults to `$GPHOME` or `/usr/local/greenplum-db`.                                                                                                                                                                                                                                                            |
| `--resume-failed`                 | Continue a previously interrupted restore, reusing the original target. Can't be combined with `--target-name`.                                                                                                                                                                                                                                                |
| `--wal-replay-timeout <duration>` | Timeout for each segment's WAL replay phase. Set to `0` to disable. Accepts a positive integer with a unit suffix (`30s`, `5m`, `1h`).                                                                                                                                                                                                                         |

**Examples:**

```bash
# Full restore to a specific restore point
whpg-dr restore my_cluster --target-name 20260615-143022R_before_etl_load

# Full restore to the latest restore point
whpg-dr restore my_cluster --target-name latest

# Delta restore (advance from current state to latest)
whpg-dr restore my_cluster --target-name latest --delta

# Resume an interrupted restore
whpg-dr restore my_cluster --resume-failed
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
