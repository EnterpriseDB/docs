---
title: Troubleshooting WarehousePG Disaster Recovery
description: Diagnose and resolve common issues with whpg-dr backup, restore, and configuration.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/
lastModified: 2026-12-22T09:03:47Z
---

# Troubleshooting WarehousePG Disaster Recovery

WarehousePG Disaster Recovery (`whpg-dr`) issues typically surface as backup failures, restore errors, or configuration problems. In each case, the operational logs contain the detailed output needed to identify the cause.

## Finding logs

`whpg-dr` writes operational logs to `$HOME/gpAdminLogs` by default. The log file for a given day is `whpg_dr-YYYY-MM-DD.log`. Barman per-segment logs are written to the same directory as `barman-<cluster_name>.log`.

To increase log file verbosity for a single command, use `--log-file-level debug`:

```bash
whpg-dr check my_cluster --log-file-level debug
```

## Backup configuration failures

**Symptom:**

```
Error: distribute barman configs: rsync barman_conf to host sdw1 failed: exit status 23
rsync: [receiver] failed to set permissions on ".../.whpg-lab-global.conf.yU9Gmu": No such file or directory
```

**Cause:** The `WHPG_DR_HOME` directory doesn't exist on the target segment host. `whpg-dr` uses rsync to distribute Barman configuration to segment hosts, and rsync can't create the intermediate directories.

**Resolution:** Create the `WHPG_DR_HOME` directory on all segment hosts (as `gpadmin`), then re-run `configure backup`:

```bash
gpssh -f all_hosts -e "mkdir -p $WHPG_DR_HOME/my_cluster/backup/barman_conf"
whpg-dr configure backup /home/gpadmin/backup.yaml
```

## Verifying backup integrity

Use [`whpg-dr check-backup`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-check-backup) to verify that all backup files for each segment are present and accessible in the storage repository:

```bash
whpg-dr check-backup my_cluster --backup-name 20260601T120000_base_backup
```

```output title="Output"
Finding backup...
Checked backup 20260601T120000 on server my_cluster-seg-1
Checked backup 20260601T120000 on server my_cluster-seg0
Checked backup 20260601T120000 on server my_cluster-seg1
Checked backup 20260601T120000 on server my_cluster-seg2
Checked backup 20260601T120000 on server my_cluster-seg3
All backup checks completed successfully
```

## whpg-dr check failures

These errors surface when running `whpg-dr check`, which verifies that Barman can reach each segment and that WAL archiving is configured correctly.

### Barman can't connect to a segment

**Symptom:**

```
check completed with 2 errors:
  - my_cluster-seg0: Server my_cluster-seg0:
      PostgreSQL: FAILED
```

**Cause:** Barman can't connect to the segment's Postgres process. Check the Barman log for the actual connection error:

```bash
cat $HOME/gpAdminLogs/barman-my_cluster.log
```

A typical entry looks like:

```
barman.postgres WARNING: Error retrieving PostgreSQL status: connection to server at "sdw1" (192.168.1.10), port 6000 failed: FATAL: no pg_hba.conf entry for host "192.168.1.10", user "gpadmin", database "postgres", SSL off
```

Barman uses the connection string:

```
host=<segment_host> user=<pg_user> dbname=postgres port=<segment_port> options='-c gp_role=utility'
```

> **Note**
>
> On WarehousePG 6, use `gp_session_role=utility` instead of `gp_role=utility`.

**Resolution:**

1. Confirm that `pg_hba.conf` has an entry allowing the Barman user to connect from the segment host using a non-local socket:

   ```
   host    all    gpadmin    <segment_host_ip>/32    trust
   ```

2. After editing `pg_hba.conf`, reload:

   ```bash
   gpstop -u
   ```

3. Re-run the check:

   ```bash
   whpg-dr check my_cluster
   ```

### whpg-dr check fails immediately after enabling whpg-dr

**Symptom:**

```
whpg-dr check my_cluster
Running barman check for server my_cluster-seg-1
Running barman check for server my_cluster-seg0
Running barman check for server my_cluster-seg1
Running barman check for server my_cluster-seg2
Running barman check for server my_cluster-seg3
Server w9-2-seg1:
	WAL archive: FAILED (please make sure WAL shipping is setup)
```

**Cause:** Running `whpg-dr check` immediately after enabling `whpg-dr` and restarting the cluster, a segment hasn't archived a WAL file yet.

**Resolution:** Generate some database activity, or wait for activity to occur, then run the check again:

```bash
whpg-dr check my_cluster
```

### WAL archive check keeps failing after activity

**Symptom:**

Unlike [whpg-dr check fails immediately after enabling whpg-dr](#whpg-dr-check-fails-immediately-after-enabling-whpg-dr), the check still fails on every segment after generating real write activity or forcing a WAL switch. The Barman log shows each segment finding nothing to archive:

```bash
cat $HOME/gpAdminLogs/barman-my_cluster.log
```

```
barman.wal_archiver INFO: No xlog segments found from file archival for my_cluster-seg0.
barman.server ERROR: Check 'WAL archive' failed for server 'my_cluster-seg0'
```

**Cause:** The storage repository path exists on the coordinator but wasn't created or mounted on one or more segment hosts. Each segment archives its own WAL locally to that path, if the path is missing there, WAL never reaches the shared repository, no matter how much write activity occurs. Confirm this by checking the path directly on the segment hosts:

```bash
gpssh -f all_hosts -e "ls -ld /path/to/storage"
```

**Resolution:** Create or mount the storage path on every segment host, owned by the WarehousePG cluster owner, then re-run the check:

```bash
gpssh -f all_hosts -e "sudo mkdir -p /path/to/storage && sudo chown gpadmin:gpadmin /path/to/storage"
whpg-dr check my_cluster
```

If the path is meant to be a shared NFS mount rather than local disk, mount the actual share on each segment host instead of creating a bare local directory, otherwise each segment archives to its own local disk rather than the shared repository. See [Setting up the storage repository](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/storage/) for the full requirement.

## Backup failures

### Backup fails because the storage repository is full

**Symptom:** `whpg-dr backup` fails with a `Cloud backup failed with error` message, and the Barman log on a segment host shows `XMinioStorageFull`. `whpg-dr list-backup` shows the failed backup as `[FAILED]`, and `whpg-dr check` reports `failed backups`.

**Cause:** The S3-compatible storage backend has no free space left, so it rejects the upload. WAL archiving fails too, and WAL accumulates in `pg_wal` on every host until space is freed.

**Resolution:** Free space in the storage backend, then delete each failed backup and run `whpg-dr check`. Before you take the next backup, confirm that the output shows `continuous_archiving: OK` again:

```bash
whpg-dr delete my_cluster --backup-name <failed_backup_name>
whpg-dr check my_cluster
```

See [Deleting backups](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#deleting-backups).

## Restore point failures

If a `whpg-dr create-restore-point` command is interrupted, it may leave a lock file at:

```
$WHPG_DR_HOME/state/my_cluster_backup.lock
```

If subsequent runs fail with a lock error and you're certain no other `whpg-dr` process is running, remove the lock file:

```bash
whpg-dr clean-lock-file my_cluster
```

## Restore failures

### WAL replay did not complete

**Symptom:**

```
WARNING: WAL replay did not complete. Data directories for 1 coordinator and N segments
were modified, but the restore-last state file has NOT been updated.
Error: WAL replay failed: segments are not running and not in expected recovery state
```

**Cause:** One or more segments failed to replay WAL to the target restore point. A WAL file may be missing from the storage repository, or there's a network or permission issue accessing storage.

**Resolution:**

1. Check the segment startup log in `$HOME/gpAdminLogs`. Look for `pg_ctl start` failures and the last line before the failure.

2. Confirm all WAL files between the current restore state and the target are present in storage. For S3, list the WAL objects for the failing segment:

   ```bash
   aws s3 ls s3://my-bucket/whpg/my_cluster/my_cluster-seg0/wals/ --recursive
   ```

   WAL file names are hex-sequential (for example `000000010000000000000019`). A gap in the sequence indicates a missing file.

3. If the repository is intact, re-run the restore with `--resume-failed`:

   ```bash
   whpg-dr restore my_cluster --resume-failed
   ```

### Delta restore reports missing `PG_VERSION` in directories that have it

**Symptom:**

```
Error: --delta requires existing restored data directories (missing PG_VERSION): sdw1:/data1/primary/gpseg0, ...
```

Every directory in the message does contain a `PG_VERSION` file.

**Cause:** `whpg-dr` checks each data directory by running `test -f <data_dir>/PG_VERSION` over SSH, and it expects the output to be exactly `exists`. If SSH prints anything else when it connects, the check counts the directory as missing. A common cause is the host-key warning `Warning: Permanently added '<host>' (ECDSA) to the list of known hosts.`, which SSH prints on every connection when it can't save the host key. The data isn't affected.

**Resolution:** Run the check by hand from the host where you run `whpg-dr`, and compare the output:

```bash
ssh gpadmin@<host> "test -f <data_dir>/PG_VERSION && echo exists || echo missing"
```

The command must print only `exists`. If it prints other lines, remove the cause, for example by saving the host keys in `~/.ssh/known_hosts`. Or silence SSH warnings for the `gpadmin` user in `~/.ssh/config`:

```text
Host *
    LogLevel ERROR
```

Then run the delta restore again.

### Stale FAILED mark on S3 storage

1.1.0 and earlier releases with S3 storage could mark a good backup as `FAILED` in the bucket when a restore attempt checked it from the recovery site.

**Symptom:**

The restore fails at backup verification, even though the WAL files exist in the bucket:

```
Verifying backup 20260825T082845_base_backup integrity...
Error: backup verification failed
  ↳ check-backup completed with 4 errors:
  - w9-2-seg0: ERROR: This backup has been marked as FAILED due to the following reason: At least one WAL file is missing. The first missing WAL file is 000000010000000F0000000E
```

Later attempts fail with:

```
ERROR: The validity of a failed backup cannot be checked
```

**Cause:** Earlier releases ran `barman check-backup` from the recovery site and recorded the result as `status=FAILED` in the `backup.info` file of each server in the bucket. The backup data is intact, but the mark stays until you clear it. Versions 1.1.1 and later verify backups with S3 reads only and never write a `FAILED` status from the recovery site. `whpg-dr restore` and `whpg-dr check-backup` report whether the mark is stale, meaning every WAL segment is archived, or real. Clear only a stale mark.

**Resolution:**

1. Upgrade `whpg-dr` on the recovery site to 1.1.1, as described in [Upgrading whpg-dr](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/configuring-dr/#upgrading-whpg-dr).

2. Clear the failed status depending on your situation:

   **If the primary cluster is available:** run the integrity check on the primary cluster. The primary cluster still has the backup recorded as `DONE`, and the check uploads that status to the bucket:

   ```bash
   whpg-dr check-backup my_cluster --backup-name 20260825T082845_base_backup
   ```

   **If the primary cluster isn't available:** edit the status by hand. Only edit the status if the `error=` line in `backup.info` reads `At least one WAL file is missing`. Any other error means the backup actually failed, so don't change it.

   For each server reported as failed:

   1. Find the server's Barman backup ID, a timestamp such as `20260825T082846`. List `s3://<bucket>/<prefix>/<cluster>/basebackup/<server>/base/` and pick the directory whose `backup.info` has `backup_name=<backup name>`, where `<backup name>` is the name you pass to `whpg-dr check-backup` with the `--backup-name` option. The Barman ID has a different format from the backup name, and its timestamp can differ by a second. For example, the ID `20260825T082846` can belong to the backup named `20260825T082845_base_backup`.
   2. Download `s3://<bucket>/<prefix>/<cluster>/basebackup/<server>/base/<backup_id>/backup.info` from the bucket.
   3. In the file, change `status=FAILED` to `status=DONE` and change the `error=` line to `error=None`. Leave all other lines unchanged.
   4. Upload the file back to the same location.

   After you've updated all servers, run the integrity check on the DR coordinator to confirm the backup passes:

   ```bash
   whpg-dr check-backup my_cluster --backup-name 20260825T082845_base_backup
   ```

3. Run the restore again.

### Stale FAILED mark on POSIX storage

1.1.0 and earlier releases ran `barman check-backup` on the recovery site, which writes its verdict into the backup site's own `backup.info` file on POSIX storage. That check sometimes marked a good backup `FAILED`. Barman refuses to check a `FAILED` backup, so `whpg-dr check-backup` on the backup site can't clear the mark. If `whpg-dr restore` or `whpg-dr check-backup` on the recovery site reports that the mark is stale for a server, clear it by hand for that server only:

1. Edit the `backup.info` file whose path is in the message. The path is `<storage.path>/<cluster_name>/<server>/meta/<backup_id>-backup.info`.

2. Change `status=FAILED` to `status=DONE` and the `error=` line to `error=None`. Leave all other lines unchanged.

3. Run `whpg-dr check-backup <cluster_name> --backup-name <backup_name>` on the recovery site. It must report success before you run `restore`.

## Read replica issues

To diagnose a problem with the replica, run `whpg-dr replica status <cluster_name>` and look up its output in [Resolving replica states](#resolving-replica-states). If the output mentions an unresolved restore record, run `whpg-dr list-restore <cluster_name>` to see the record. For the full report, see [Monitoring with replica status](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#monitoring-with-replica-status).

### Resolving replica states

The following table lists what `whpg-dr replica status` prints on its `Trust` line, with the exit code that it returns, and the action to take for each. Entries that start with `Finding` are lines that the report prints as `FINDING: <text>`.

| `replica status` output                                             | Cause                                               | Action                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SERVING` (exit 0)                                                  | No issue. The replica is healthy.                   | None. To advance the replica, see [Scheduling steps](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#scheduling-steps).                                                                                                                                                                                                                                                                                                                                      |
| `SERVING (step ... pending)` (exit 12)                              | A step was interrupted.                             | Run `replica step` again, as described in [Scheduling steps](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#scheduling-steps). To abandon the step, run `replica disable --force` and then a full restore, as described in [Disabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#disabling-the-replica). `promote` and `replica enable` fail until then. |
| `STOPPED` (exit 13)                                                 | `replica stop` ran, or every host crashed.          | Run `replica start`, as described in [Stopping and starting the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#stopping-and-starting-the-replica). To fail over instead, see [Failing over](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#failing-over).                                                                                                        |
| `STOPPED`, anchor moved (exit 13)                                   | A delta restore ran while the replica was stopped.  | Run `replica enable`, because `replica start` fails, as described in [Enabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica). To fail over instead, see [Failing over](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#failing-over).                                                                                                            |
| `ENABLING` (exit 11)                                                | An enable was interrupted.                          | Run `replica enable` again, as described in [Enabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica).                                                                                                                                                                                                                                                                                                                    |
| `DISABLING` (exit 13)                                               | A disable was interrupted.                          | Run `replica disable` again, with `--force` if it was abandoning a step, as described in [Disabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#disabling-the-replica).                                                                                                                                                                                                                                                           |
| `INCONSISTENT`, `whpg_replica.conf` missing everywhere (exit 13)    | A full restore ran over the replica.                | Stop the running hosts with [`replica stop`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#stopping-and-starting-the-replica), and then run `replica enable`, as described in [Enabling the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica).                                                                                               |
| `INCONSISTENT`, no-downtime promote didn't finish (exit 13)         | A promote was interrupted.                          | Run `promote` again. See [Interrupted promote](#interrupted-promote).                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `INCONSISTENT`, other causes (exit 13)                              | Something outside `whpg-dr` changed the replica.    | Run the action that the `Trust` line gives after the dash. If the replica can't recover, [rebuild it](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#rebuilding-the-replica).                                                                                                                                                                                                                                                                     |
| Finding: unresolved restore record (exit 13, or `OFF` with exit 10) | A restore failed, or `replica disable --force` ran. | Run `whpg-dr list-restore` to see the record. To finish a failed restore, run `whpg-dr restore --resume-failed`, as described in [`restore`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-restore). Otherwise, run a full restore, as described in [Running the initial restore](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#running-the-initial-restore).                                    |
| `OFF` (exit 10) after a promote                                     | The cluster was promoted.                           | To serve as a replica again, [rebuild the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#rebuilding-the-replica).                                                                                                                                                                                                                                                                                                                        |

### Responding to `Still waiting for` messages

While `replica step` or `replica start` waits, it prints `Still waiting for <N> node(s): <content> (<reason>)` about every 30 seconds. The reason tells you what to do:

- **`WAL replay not paused yet (replay LSN <lsn>)`, with the LSN advancing**: This is normal catch-up. Wait.
- **`WAL replay not paused yet (replay LSN <lsn>)`, followed by `not advanced for <duration>`**: Replay stopped advancing, for example because a recovery conflict with a long query holds it. Check the host's server log, and check that the backup repository is reachable.
- **`WAL replay not paused yet: waiting for WAL it cannot read from the backup repository`**: The host can't read the next WAL file because the repository is slow or unreachable. The host waits in recovery, and the replica keeps serving its published anchor. Check the host's server log for `restore_command` errors, and check the backup repository. Replay continues by itself once the WAL can be read.
- **`paused at <lsn>, behind target <lsn>`**: Replay was paused manually. Run [`replica step`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step) again.

If a host stops and its server log says `hot standby is not possible because <setting> is a lower setting than on the primary server`, the primary raised a capacity setting. See [Raising a capacity setting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#raising-a-capacity-setting).

`replica status` watches a node that's waiting for WAL or fetching WAL from the repository. If the node is still at the same position 15 seconds later, `status` reports a finding and exits with code 13.

If the command ends with `timeout waiting for <N> node(s) to pause at the target restore point` and the error includes `no poll completed — probe to <host>:<port> still in flight`, check SSH and the network from the DR coordinator. After a timeout, run the same command again. An interrupted step resumes where it stopped.

### Resolving a failed step

A [step](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#scheduling-steps) moves the replica forward to a newer restore point. While a step is unfinished, `replica status` reports it as pending, and `promote` and `replica enable` fail.

A step that fails leaves queries on the published anchor. If it fails while publishing, the replica might already serve the target. `replica status` and `list-restore` report whether that's the case.

To continue, fix the cause and run [`replica step`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step) again. The step resumes, and a newer target moves it forward. To abandon the step, run [`replica disable --force`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#disabling-the-replica). Don't delete the file that records the pending step manually. See [Understanding replica files](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#understanding-replica-files).

| Message                                                                                  | What to do                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `the replica is not in a steppable state:`                                               | Run the action that each host line gives. For a stopped host, run [`replica start`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#stopping-and-starting-the-replica).                                                                                                                                                                                                                                                                                                                                      |
| `restore point "<rp>" is on another timeline than the replica's anchor`                  | The replica keeps serving its anchor. See [Handling a timeline fork](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#handling-a-timeline-fork).                                                                                                                                                                                                                                                                                                                                                              |
| `capacity check failed before the step:`                                                 | Raise the named settings. See [Raising a capacity setting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#raising-a-capacity-setting).                                                                                                                                                                                                                                                                                                                                                                      |
| `the WAL this step needs cannot be read from the backup repository`                      | Fix the repository and run [`replica step`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step) again. If retention removed the WAL, [rebuild the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#rebuilding-the-replica). See [Deleting backups and retention](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#deleting-backups-and-retention). |
| `the check that the repository still holds the WAL this step needs could not run`        | The check fetches one WAL file into a scratch directory under each node's data directory. Free space or fix permissions there, then run [`replica step`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step) again.                                                                                                                                                                                                                                                                                                         |
| `the source ran WHPG <version> when it created restore point <rp>`                       | Upgrade the replica hosts first. See [Upgrading WarehousePG](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#upgrading-warehousepg).                                                                                                                                                                                                                                                                                                                                                                         |
| `no anchor snapshot file for <rp>`                                                       | Nothing was published, and running the step again can't help. Step to a newer restore point, and [create one on the primary](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-create-restore-point) if needed. The node's server log says why it didn't export the anchor.                                                                                                                                                                                                                                                             |
| `restore point "<rp>" carries segment <n>, which this replica has no node for`           | The source was expanded. See [Responding to changes on the primary cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#responding-to-changes-on-the-primary-cluster).                                                                                                                                                                                                                                                                                                                                   |
| `a no-downtime promote of cluster "<cluster_name>" started at <time> and did not finish` | Run [`promote`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-promote) again. See [Interrupted promote](#interrupted-promote).                                                                                                                                                                                                                                                                                                                                                                                                      |

### Resolving a host that moved off the anchor

Each replica host applies WAL only up to the anchor restore point. It applies more WAL only when a step moves the anchor forward. A host moves off the anchor if it applies WAL past its target or leaves recovery.

#### A host replayed past its target

The following symptoms show that a host replayed past its target:

- `paused at <lsn>, past the target <lsn>`
- `replay position <lsn> differs from the recorded landing <lsn>`
- `replica status` reports `AT ANCHOR` as `moved`

Replay was resumed manually, or the host reached the restore point before hot standby was active, for example on a cold start after a restore or `replica stop`. Never resume replay manually on a replica.

To fix it:

1. Step to a later restore point with [`replica step --target-name <newer>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step).
2. If that's not possible, follow the guidance in `replica status`.
3. As a last resort, run a [full restore](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#running-the-initial-restore) and then [`replica enable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica).

#### A host is out of recovery

The following symptoms show that a host left recovery:

- A command fails with `node(s) are no longer in recovery`.
- `replica status` reports `INCONSISTENT` with `<content> left recovery (promoted out-of-band?)`.

Either a promote was interrupted, which `replica status` states explicitly, or something outside `whpg-dr` ended recovery, such as `pg_ctl promote` or an HA tool.

To fix it, check whether the host took writes, and stop the promoted host with `pg_ctl stop -D <data directory> -m fast`. Then choose one of the following:

- To accept the state, finish with [`whpg-dr promote <cluster_name> --skip-checks`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-promote).
- To discard it, clear the data directories and run a [full restore](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#running-the-initial-restore). Only a full restore makes the cluster a replica again.

### Interrupted promote

Run [`whpg-dr promote <cluster_name>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-promote) again to finish the remaining work. For the promote steps, see [Failing over](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#failing-over).

A promote without downtime can fail after it prints `The coordinator dispatches by the updated catalog`. The cluster then already serves reads and writes, and the error ends with `The cluster is serving ... but promote is not complete`. The replica files remain, and the primary's `pg_hba.conf` might not be restored yet. See [Understanding replica files](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#understanding-replica-files).

If `promote` had stopped the cluster and then started the coordinator, stop the coordinator with `pg_ctl stop -D <coordinator_data_directory> -m fast`, and run [`promote`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-promote) again with `--skip-checks`.

After an interrupted promote without downtime, [`replica status`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#monitoring-with-replica-status) reports `INCONSISTENT` and gives the fix. `replica step` fails, including under `--cron` and `--dry-run`, and `replica enable` fails unless a [full restore](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#running-the-initial-restore) rewrote every host. Choose one of the following:

- Finish the promote. Run [`whpg-dr promote <cluster_name>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-promote). After any host leaves recovery, this is the only option besides a full restore.
- Keep the replica. Run [`whpg-dr replica disable <cluster_name>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#disabling-the-replica), and then [`whpg-dr replica enable <cluster_name>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica) with `--client-network` again. `replica disable` fails if any host has already left recovery.

### Anchored reads fail after a restart

Anchored statements can fail after a restart in the following cases:

- A host didn't register the anchor again. Statements fail with `anchor snapshot "<rp>" is not registered on this node`, or `replica start` fails with `the anchor <rp> was not re-registered on a node after the restart`. The hosts are already paused at the anchor. Run [`replica step`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step) to a newer restore point, which publishes a new anchor. To find the cause, check the host's server log.
- The WarehousePG build changed. The server rejects an anchor file that a build with a different format wrote, and logs `anchor snapshot file "..." refused`. Anchored queries fail with SQLSTATE `55000` until you run [`replica step`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step) to a newer restore point, which exports a new anchor.

Don't delete files under `pg_anchor_snapshots`.

### The WarehousePG build doesn't support replica mode

[`replica enable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica) fails with `this WHPG build does not support replica mode`, naming the hosts. The named hosts run a WarehousePG build older than 7.7.0. Upgrade them, as described in [Upgrading WarehousePG](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#upgrading-warehousepg). On WarehousePG 6.x, the message is `replica mode requires WHPG 7 or newer; this cluster is WHPG 6`, and a read replica isn't supported.

### Locks and manual edits

Clear lock problems and recover from manual changes to replica files by finding the message that you see in the following table:

| Message or symptom                                                                                                                          | Cause                                                                                                                                                                    | Action                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Lock file: names pid <pid>, but nobody holds the lock (stale)`                                                                             | The lock file is stale.                                                                                                                                                  | Run [`whpg-dr clean-lock-file <cluster_name>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-clean-lock-file).                                                                                                                                                                                                                                                                                          |
| `Operation in progress: pid <pid> holds the cluster lock`                                                                                   | A command is running.                                                                                                                                                    | Wait, or run [`whpg-dr cancel replica <cluster_name>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#canceling-a-replica-command). Never kill the process manually.                                                                                                                                                                                                            |
| A promoted cluster's log has a `suspended while whpg_dispatch_topology_file is set` line with no matching line that says the worker resumed | The promote was interrupted. Until it finishes, the replica coordinator runs no FTS probing, distributed transaction recovery, global deadlock detection, or autovacuum. | Run [`whpg-dr promote <cluster_name>`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-promote) again. Never set `whpg_dispatch_topology_file` manually, because every dispatch then fails with `this dispatcher is not a hot standby`.                                                                                                                                                                   |
| A host doesn't start and logs `requested recovery stop point is before consistent recovery point`                                           | A manual edit set a `recovery_target_name` that the host's data already passed.                                                                                          | Remove the line and start the host again with [`replica start`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#stopping-and-starting-the-replica).                                                                                                                                                                                                                              |
| A host replays past its anchor without pausing, and `replica status` reports it past the target or reports `INCONSISTENT`                   | A manual edit of `whpg_replica.conf` set the pause target to an older restore point, so replay missed it.                                                                | Run a [full restore](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#running-the-initial-restore), which is the only way to bring the host back. Never edit `whpg_replica.conf` manually. See [Understanding replica files](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#understanding-replica-files). |
| Anchored reads fail with `anchor snapshot "<rp>" could not be read`                                                                         | Files under `pg_anchor_snapshots` were deleted.                                                                                                                          | Don't edit or delete files in that directory. See [Understanding replica files](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#understanding-replica-files).                                                                                                                                                                                                                    |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
