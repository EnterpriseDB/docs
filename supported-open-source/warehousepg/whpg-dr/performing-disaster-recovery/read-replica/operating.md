---
title: Operating a read replica
description: Monitor a read replica, tune recovery conflicts, and handle maintenance, primary changes, upgrades, and retirement.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/
lastModified: 2026-12-22T09:03:47Z
---

# Operating a read replica

Keep your read replica healthy and ready to serve queries or be promoted. Monitor the replica, tune recovery conflicts, handle changes on the primary, upgrade WarehousePG, and retire the replica when you no longer need it.

Run every replica command on the DR coordinator. Only `whpg-dr estimate-defer` runs on the primary cluster. Commands that change state take the cluster lock, so only one runs at a time. All replica commands except `replica status` accept `--dry-run`, which prints the plan and changes nothing, and `--yes`, which skips confirmations.

## Monitoring with replica status

Check that the replica is healthy, current, and correctly configured with `whpg-dr replica status`. The command is read-only and safe to run at any time. Run it from monitoring and whenever a command fails, because the trust line and findings name the way out.

```bash
whpg-dr replica status <cluster_name> [--json]
```

A healthy replica prints the trust state `SERVING`, reports no findings, and exits with code 0. For the exit codes, see [`whpg-dr replica status`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-status).

On a replica, `whpg-dr list-restore` also prints a `Replica` section. Its `Reads trusted` line comes from files only, so use `replica status` to check the running hosts.

### Understanding the trust state

The first word of the `Trust` line tells you whether you can rely on the replica:

| Trust line begins with                             | Meaning                                                                                                                                                     |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SERVING`                                          | Healthy. Reads are trusted on the published anchor.                                                                                                         |
| `SERVING (step to <rp> pending since <time>; ...)` | A step is pending. The hosts are healthy and reads are trusted.                                                                                             |
| `SERVING — DEGRADED (...)`                         | Some hosts are down or unreachable. A pending step alone never degrades the replica.                                                                        |
| `STOPPED (switch on; <way back>)`                  | No host runs, after `replica stop` or a crash of every host.                                                                                                |
| `UNKNOWN (switch on; ...)`                         | No host could be probed, or there's no `restore.json`.                                                                                                      |
| `ENABLING (...)`                                   | An enable is running or was interrupted. Run `replica enable` again.                                                                                        |
| `DISABLING`                                        | A disable is running or was interrupted. Run `replica disable` again.                                                                                       |
| `OFF`                                              | Not a replica: never enabled, disabled, or promoted.                                                                                                        |
| `INCONSISTENT (<causes>) — <action>`               | Files and hosts disagree, usually because of interference outside `whpg-dr`. Reads aren't trusted. Run the action that the trust line gives after the dash. |

### Reading the nodes, staleness, and findings

Check the other sections of the report for the cause of a trust state that isn't `SERVING`:

- `Nodes`: `STATE` is normally `paused`, or `replaying` during a step. `running` or `running (SQL unreachable)` means that the host's server is running but the replica couldn't confirm its recovery state. `down` means the host isn't running. `unreachable` means that neither SQL nor SSH reached it. `not-in-recovery` means the host was promoted. An `AT ANCHOR` value other than `yes` means the host is still catching up (`behind`), needs attention (`moved`, `diverged`), or couldn't be judged (`unknown`).
- `Staleness`: warns when the newest restore point is older than three times the usual interval between restore points, and at least two minutes. Check the primary's restore point cron job, archiving, and the repository. The `Staleness` section also reports when the anchor was pruned from the repository and when the primary forked.
- `Findings`: each prints as `FINDING: <text>` and makes the exit code 13. The most common are a managed setting that was overridden by `ALTER SYSTEM` or `gpconfig`, which you fix by removing the override, and every host not accepting this host's SQL sessions, which means you ran `status` on a host other than the DR coordinator.

While some host is fetching WAL from the repository, a status run takes about 15 seconds longer. Allow for this in monitoring timeouts.

### Using JSON output in scripts

`replica status --json` prints the same report as one JSON object. Use `exit_code`, which matches the process exit code, and `state`, which is one of `off`, `enabling`, `serving`, `step-pending`, `disabling`, or `inconsistent`. The `state` field isn't the same as the trust word: stopped, unknown, and degraded replicas have a `state` of `serving` or `step-pending`, so use `exit_code` to tell them from a healthy one. The `trust`, `findings`, `staleness`, and `nodes[].capacity_margin` fields are prose, so don't parse them.

## Stopping and starting the replica

Stop the replica for host maintenance or to apply a capacity change. `whpg-dr replica stop` fast-stops every node and leaves the replica enabled. While it's stopped, `replica status` reports `STOPPED` and exits with code 13.

```bash
whpg-dr replica stop <cluster_name>
```

`whpg-dr replica start` brings a stopped replica back to serving after a `replica stop`, after a node crash, or when a step can't run because a host is down. It starts only the stopped nodes, verifies that every node paused at the anchor, and runs a test query before it reports the replica as serving.

```bash
whpg-dr replica start <cluster_name>
```

Until `replica start` finishes, queries on a restarted node can fail with SQLSTATE `55000`. If a step was pending, run `replica step` next. If `start` says that a restore moved the cluster off the anchor, or that the replica files don't match, run `replica enable` instead.

## Handling conflicts and changes from the primary cluster

Keep queries and steps running when work on the primary cluster interferes with the replica, such as `VACUUM` activity that cancels running queries, schema changes, capacity changes, and timeline forks.

### Tuning recovery conflicts

Reduce the number of queries that are canceled while the replica catches up. A recovery conflict happens when a step replays a change from the primary that removes data a running query still needs, such as the cleanup of old row versions by `VACUUM` and pruning. Replay waits for at most [`max_standby_archive_delay`](https://www.postgresql.org/docs/12/runtime-config-replication.html#GUC-MAX-STANDBY-ARCHIVE-DELAY) and then cancels the query with SQLSTATE `40001`. Three settings reduce cancellations, each with a cost:

- **`max_standby_archive_delay` on the replica.** The default is 30 seconds, and `-1` waits forever. Larger values cancel fewer queries but slow the step. On WarehousePG 7.7.0 and later, [`gpconfig`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpconfig/) recognizes a read replica. Run it on the DR coordinator with `COORDINATOR_DATA_DIRECTORY` set to the replica coordinator's data directory, and `PGUSER` set to the configured `pg_user`:

  ```bash
  gpconfig -c max_standby_archive_delay -v '<value>'
  gpstop -u
  ```

- **`vacuum_defer_cleanup_age` on the primary.** The primary keeps dead row versions longer, so fewer cleanups conflict, at the cost of extra space on the primary. To size it, run [`whpg-dr estimate-defer`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-estimate-defer) on the primary coordinator during a busy period. The command suggests a value and prints the `gpconfig` command that sets it:

  ```bash
  whpg-dr estimate-defer my_cluster --interval 30s --window 5m --margin 2
  ```

  ```output title="Output"
  Suggested vacuum_defer_cleanup_age: 47640
  Apply on the source with: gpconfig -c vacuum_defer_cleanup_age -v 47640 && gpstop -u
  ```

- **The step cadence.** Stepping more often shortens each catch-up. Schedule steps closer together, as described in [Scheduling steps](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#scheduling-steps).

After schema changes on the primary, such as `ALTER TABLE` or `DROP TABLE`, the next step makes the replica reject new queries for a short time. The new queries fail with SQLSTATE `55000` until the step finishes, and never return wrong data. To keep that time short, run a step soon after the schema change.

A restore brings back the backup's configuration files, so set your values again after one. Don't override the settings that `whpg-dr` manages. `replica status` reports an override as a finding.

### Responding to changes on the primary cluster

Some changes on the primary cluster need action on the replica before steps can continue.

#### Raising a capacity setting

Before you raise `max_connections`, `max_worker_processes`, `max_wal_senders`, `max_prepared_transactions`, or `max_locks_per_transaction` on the primary cluster, raise it on the replica, so that every host has at least the primary's value and steps can continue. Use [`gpconfig`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpconfig/) to set it on every host at once. Run it on the DR coordinator with `COORDINATOR_DATA_DIRECTORY` set to the DR coordinator's data directory, and `PGUSER` set to the configured `pg_user`. If the coordinator and segments use different values, set the segment value with `-v` and the coordinator value with `-m`:

```bash
gpconfig -c max_connections -v <segment_value> -m <coordinator_value>
```

Run `replica stop` and `replica start` for the change to take effect, and then run a step. If a node still reports the old value, check `postgresql.auto.conf`, which overrides `postgresql.conf`.

#### Handling a timeline fork

A timeline is a line of WAL history. When a segment mirror or the standby coordinator of the primary cluster takes over, or when the primary cluster is restored to a point in time, the affected hosts start a new timeline that branches off the old one, which is called a fork. The replica follows the old timeline, so it can't replay WAL from the new one without extra action. `replica status` reports a fork in the `Staleness` section:

- `source forked: the next step will follow`: The next step follows the fork, but it restarts the forked nodes and disconnects their sessions. If the coordinator forked, the restart disconnects all clients. To choose a time when disconnecting clients has the least impact, comment out the `replica step` cron entry, and then run `replica step` manually at that time.
- `source forked: unfollowable from the recorded step target`: A step is pending, and the primary forked before that step's target. Finish the recorded step with `replica step <cluster_name>` to keep serving and to unblock `promote`. To move onto the new timeline, [rebuild the replica](#rebuilding-the-replica).
- `source forked: not judged yet`: `replica status` couldn't read the history file of the new timeline from the backup repository, so it can't tell yet whether the replica can follow the fork. Look for `restore_command` errors in the server log of the host that's named, fix access to the repository from that host, and then run `replica status` again.
- `source forked: unfollowable, rebuild required`: Every later step fails, and the replica keeps serving its anchor. To move past the fork, [rebuild the replica](#rebuilding-the-replica). To promote the replica instead, follow [Failing over](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#failing-over) without changing anything first. Don't run `replica disable` first, because a disabled replica follows the primary's new timeline when it's promoted and can't start.

#### Expanding the primary cluster with `gpexpand`

The DR cluster must have the same number of segments as the primary, so a replica can't follow a primary that you [expand](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/managing/expand/) with `gpexpand`. Steps can't move to any restore point taken after the expansion, and the replica keeps serving the restore point it's on. To protect the expanded primary, run [`whpg-dr configure backup`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-configure-backup) again, as for any change to the segment topology, and then take a new backup. [Rebuild the replica](#rebuilding-the-replica) from that backup, and run `configure restore` before the restore. If a step is pending, finish it with `replica step <cluster_name> --target-name <recorded_target>`, or abandon it with `replica disable --force`.

#### Creating tablespaces

Running `CREATE TABLESPACE ... LOCATION` on the primary makes every replica node stop when the next step replays it, unless the directory exists on every replica host. Create the directory, owned by the database user, on every replica host before you run the statement.

#### Defining resource queues and groups

A [resource queue or group](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/performance/wlmgmt/) that you define on the primary reaches the replica with the next step, but it takes effect only after `replica stop` and `replica start`. Until then, a role assigned to a new queue fails with a message that starts with `cannot find queue id`. If the primary uses [resource groups](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/performance/wlmgmt/workload_mgmt_resgroups/) with cgroup v2, [configure cgroup v2](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/performance/wlmgmt/workload_mgmt_resgroups/#configuring-cgroup-v2) on every DR host in the same way as on the primary hosts, because the restore doesn't copy operating system settings.

## Upgrading WarehousePG

Upgrade WarehousePG on the replica before you upgrade the primary. If the primary runs a newer WarehousePG release than the replica, the replica might not be able to replay the WAL that the primary writes. A step to a restore point that the primary created on the newer release fails, and the replica keeps serving its anchor.

1. Comment out the `replica step --cron` line.
2. Run `whpg-dr replica stop <cluster_name>`.
3. [Upgrade WarehousePG](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/minor_upgrade/) on every replica host.
4. Run `whpg-dr replica start <cluster_name>`. The replica serves the same restore point. If `start` fails with `the anchor <rp> was not re-registered on a node after the restart`, the nodes are up and paused at the anchor. Run `whpg-dr replica step <cluster_name>` to a newer restore point, and queries resume once it publishes.
5. Check that `whpg-dr replica status <cluster_name>` exits with code 0, and then restore the cron line.
6. Upgrade WarehousePG on the primary cluster, as described in [Upgrading WarehousePG](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/minor_upgrade/). The replica can then step to the restore points that the upgraded primary creates.

## Using backups from earlier releases

Use base backups, restore points, and clusters restored by `whpg-dr` releases before 1.2.0 with a read replica. Existing backups and restore points work as they are. They were tested with 1.0.0, 1.1.0, and 1.1.1 on POSIX and S3 repositories. For a cluster that an earlier release restored, upgrade `whpg-dr` on the DR cluster and run `replica enable`. You don't need a new restore, as long as every host is stopped in `shut down in recovery` and the cluster isn't promoted.

Those releases didn't record the primary's capacity settings or WarehousePG version, so `replica enable` and `replica step` check less:

| Check                          | With the record                                                                                  | Without it                                                                                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Capacity settings              | Compared with the primary's values. A host that is short stops the command before replay starts. | Only what each host has already replayed is checked. `replica enable` warns and asks `Continue without a source capacity snapshot? (y/N)`. A value raised on the primary since the backup shows up during replay instead. |
| Primary newer than the replica | `replica step` fails on the restore point.                                                       | Not checked.                                                                                                                                                                                                              |

`--yes` answers the question. `replica step --cron` doesn't ask.

To record the values, upgrade `whpg-dr` on the primary cluster, and then run `whpg-dr create-restore-point <cluster_name>`. The new restore point carries its own record. Enable the replica at the new restore point, or step to it. You don't need a new base backup: a restore point on an old base backup is checked in full, as long as the WAL between them is in the repository. A backup also records the values, and it refreshes the record that the repository keeps for the whole cluster. For the capacity check, that repository-wide record also covers earlier restore points that don't have their own, with the values as they were at the time of the backup. The version check uses only the restore point's own record.

## Using WarehousePG commands on the replica

Run WarehousePG commands on the replica without interfering with `whpg-dr`. On WarehousePG 7.7.0 and later, [`gpconfig`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpconfig/), `gpstop`, and `gpstart` recognize a read replica and act only on the replica's hosts. Follow these guidelines:

- Run `gpconfig`, `gpstop`, and `gpstart` on the DR coordinator. Set `COORDINATOR_DATA_DIRECTORY` to the DR coordinator's data directory, and `PGUSER` to the `pg_user` value in your [restore configuration](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#restore-configuration-yaml), which defaults to `ssh_user`.
- To stop and start the replica, use [`replica stop` and `replica start`](#stopping-and-starting-the-replica) and not `gpstop` and `gpstart`. `gpstop` and `gpstart` work on a replica, but `gpstart` only starts the coordinator and segment instances. `replica start` also checks each host's replica configuration, waits until every host is paused at the anchor, and runs a test query before it reports the replica as serving. Use `gpstop -u` to reload configuration after a change.
- Wait for any running `whpg-dr` command to finish before you run `gpconfig`, `gpstop`, or `gpstart`. Unlike `whpg-dr` commands, they don't take the cluster lock that prevents two operations from changing the replica at the same time.

Commands that read `gp_segment_configuration`, such as `gpstate` and `gpdeletesystem`, don't run on a replica. They fail with a message that starts `This is a whpg-dr read replica`. After you promote the cluster, all WarehousePG commands work normally.

## Understanding replica files

Know which files `replica enable` changes, so that you don't edit them manually. The command makes the following changes in every data directory:

| File                   | Change                                                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `whpg_replica.conf`    | Created. Holds the port of the host on the DR cluster, the read replica settings, the restore command, and the pause at the anchor. `postgresql.conf` includes it only if it exists. |
| `whpg_dr_topology`     | Created. The dispatch topology file that tells the coordinator which hosts and ports the replica uses, instead of the restored `gp_segment_configuration` rows.                      |
| `pg_hba.conf`          | Replaced with a generated file. The restored file is kept as `pg_hba.conf.whpgdr_source`.                                                                                            |
| `postgresql.auto.conf` | Settings that would override the replica's own are removed. The original is kept as `postgresql.auto.conf.whpgdr_source`.                                                            |
| `pg_anchor_snapshots/` | Created by the server to hold the published anchor. Never edit or delete files in this directory.                                                                                    |

Any later start of a replica host, even a manual `pg_ctl start`, comes back in recovery and paused at the current anchor.

`whpg-dr` also records the replica's state in files under `$WHPG_DR_HOME/state/` on the DR coordinator. Don't edit or delete them:

- `<cluster_name>_replica` is the switch file. The file records that replica mode is on, the anchor, and the generation. The generation counts how often the replica was built. The first enable sets it to 1, each re-enable adds 1, and it starts again at 1 after a disable. Step, stop, and start don't change it.
- `<cluster_name>_replica_step` is the pending-step file. It records the restore point that an unfinished step is moving to, and exists only until the step finishes.

## Deleting backups and retention

Keep the backups and WAL that the replica still needs. Deleting the oldest backup, by retention or with `whpg-dr delete`, also deletes the WAL up to the start of the next backup. If the replica's anchor is older than that point, the repository no longer holds the WAL that the replica needs to move forward.

Before you delete a backup, run `replica status` on the DR site to check the anchor. `whpg-dr delete` warns you when the backup is the replica's anchor, but only if the backup and recovery roles share one `WHPG_DR_HOME`. Deleting the backup of the anchor doesn't stop a serving replica, but you can no longer restore the replica at that anchor.

If the repository has already lost that WAL:

- `replica step` fails and names the missing WAL file on each host. The replica keeps serving its anchor but can't move past it. [Rebuild the replica](#rebuilding-the-replica) from a newer backup.
- If the WAL disappeared while a step was replaying, use `replica disable --force` as the first step of the rebuild.

## Changing the restore configuration

Update the restore configuration of a DR cluster that has an enabled replica, for example to rotate credentials or change `barman_options`. `whpg-dr configure restore` accepts the new file only if the DR hosts, the `pg_user`, and the repository that `storage` points to stay the same, because the replica depends on all three. If you change one of them, the command fails.

To make such a change, retire the replica first:

1. Run `whpg-dr replica disable my_cluster`. If a step is pending, finish it first or use `replica disable --force`.
2. Run `whpg-dr configure restore <restore_config_file>` with the new file.
3. Run a full restore with `whpg-dr restore my_cluster --target-name latest`. Clear every data directory on the DR hosts first, because a full restore needs empty directories.
4. Run `whpg-dr replica enable my_cluster`, passing `--client-network` again.

## Disabling the replica

Retire the replica when you no longer want it to serve read-only queries. `whpg-dr replica disable` returns the DR cluster to the state it had after the restore, before [`replica enable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica). The cluster is stopped and still in recovery, and you can run `restore --delta` or `promote` on it. `replica disable` also restores the primary's `pg_hba.conf` rules and its `listen_addresses`, `hot_standby`, and `hot_standby_feedback` settings on every host.

```bash
whpg-dr replica disable <cluster_name> [--force]
```

To make the cluster a replica again, run [`replica enable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica), passing `--client-network` again. If you ran `replica disable --force`, run a full restore first.

To return to [warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/), comment out the `replica step` cron entry, run `replica disable`, and then restore the `restore --delta` cron entry. You can switch back only until you promote the cluster.

> **Warning**
>
> Run `replica disable` before you reuse the host and port of a replica host for another cluster, for example when you decommission or rebuild a host or run a restore drill. Until you do, the coordinator keeps sending queries to the old addresses, and a restored copy of the same primary that starts there silently returns results from a different point in time.

`replica disable` fails in the following cases:

- A step is pending. Finish the step, or use `--force` to abandon it. After you abandon a step, only a full restore followed by `replica enable` brings the replica back.
- `disable` can't read the state of every host. With `--force`, it skips a host that can't be reached over SSH, such as a host that's lost for good, and retires the remaining hosts. To replace the lost host, [rebuild the replica](#rebuilding-the-replica) on other hosts, and run `whpg-dr configure restore` with the replacement hosts before the full restore.
- A host has no complete database cluster in its data directory. With `--force`, `disable` skips such a host only when you abandon a pending step, because the full restore that follows rebuilds it. Without a pending step, the command fails.

`replica disable` also works after a [timeline fork](#handling-a-timeline-fork). After you disable the replica, don't promote the cluster or run `restore --delta` on it, because it would follow the new timeline.

If the skipped host is the coordinator and it comes back, delete `whpg_replica.conf` and `whpg_dr_topology` from its data directory before anything starts it again. If `disable` is interrupted, run it again to finish, with `--force` if you were abandoning a step.

## Rebuilding the replica

Replace the replica with a fresh one when a step can't move it forward, for example after a timeline fork, a `gpexpand`, or WAL that retention removed. Run the commands on the DR coordinator.

1. Retire the current replica. If a step is pending, add `--force` to abandon it.

   ```bash
   whpg-dr replica disable my_cluster
   ```

2. Clear the data directories on every DR host, including the per-segment tablespace directories with S3 storage, because a full restore needs empty directories.

3. Restore from a backup that includes the change that blocked the steps, as in [Running the initial restore](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#running-the-initial-restore). After a `gpexpand`, run `whpg-dr configure restore` first, so that the restore uses the new topology.

   ```bash
   whpg-dr restore my_cluster --target-name latest
   ```

4. Enable the replica again, as in [Enabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica). Pass `--client-network` again, because it isn't kept from the previous replica.

   ```bash
   whpg-dr replica enable my_cluster --client-network 10.0.1.0/24
   ```

## Canceling a replica command

Stop a replica command that's stuck, for example a step that's waiting, with `whpg-dr cancel replica` and not by killing the process by hand. Run the command that you canceled to resume it. See [`whpg-dr cancel replica`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-cancel-replica).

```bash
whpg-dr cancel replica <cluster_name>
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
