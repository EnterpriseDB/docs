---
title: Known limitations for WarehousePG Disaster Recovery
description: Current limitations and available workarounds for whpg-dr.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/overview/known-issues/
lastModified: 2026-12-22T09:03:47Z
---

# Known limitations for WarehousePG Disaster Recovery

These are the current limitations of WarehousePG Disaster Recovery. Where applicable, workarounds are included to help mitigate the impact.

- **Concurrent restore-point creation from multiple hosts isn't supported.** Running `whpg-dr create-restore-point` concurrently from different machines against the same cluster produces unreliable restore-point records in the backup repository. Run restore-point creation from one designated host at a time.

- **The DR cluster must not be initialized before restore.** Running `gpinitsystem` on the DR cluster before `whpg-dr restore` causes the restore to fail. Follow the [WarehousePG install guide](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/) through [Creating the Data Storage Areas](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/create_data_dirs/), then stop. Don't proceed to [Initializing WarehousePG](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/init_whpg/). If `gpinitsystem` has already been run, delete the data directories on all DR hosts before attempting a restore.

- **No pre-restore check of WAL after the base backup.** `whpg-dr restore` verifies that the WAL the backup needs is in the archive, but it doesn't verify that all WAL files required to reach the target restore point are present in storage before starting. If a WAL file is missing, the restore fails part-way through:

  ```
  WARNING: WAL replay did not complete. Data directories for 1 coordinator and N segments
  were modified, but the restore-last state file has NOT been updated.
  ```

  The failing segment's `startup.log` shows a `pg_ctl start` failure but doesn't identify which WAL file is absent. Run `whpg-dr check` and verify the storage repository before restoring. If the restore fails, re-run it with `--resume-failed` after investigating log output in `$HOME/gpAdminLogs`.

- **No failback automation.** After promoting the DR cluster to a writable primary, reversing roles isn't automated. To use the original primary as a DR site, re-initialize it as a new DR cluster and run a fresh base backup.

- **SSH output on connect causes wrong data directory checks.** `whpg-dr` reads SSH output to check whether a data directory holds a cluster. If SSH prints a warning, such as `Warning: Permanently added '<host>' (ECDSA) to the list of known hosts.`, `restore --delta` fails with `missing PG_VERSION`, a full restore can treat a populated directory as empty, and `whpg-dr delete` is affected too. To fix it, set `LogLevel ERROR` in `~/.ssh/config` for the `gpadmin` user on the host where you run `whpg-dr`. See [Troubleshooting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#delta-restore-reports-missing-pg_version-in-directories-that-have-it).

- **The recorded WarehousePG version isn't refreshed after an upgrade.** `whpg-dr configure backup` records the WarehousePG version in `cluster_info.yaml`, and only `configure backup` updates it. After you upgrade WarehousePG on the primary, run `whpg-dr configure backup` again so that the recorded version matches. The command restarts the cluster, as when you first ran it. See [Creating the backup configuration file](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/#creating-the-backup-configuration-file).

- **Daylight saving time can affect restore points.** `whpg-dr` orders restore points by the local time in their names. When clocks go back, a read replica `replica step` or a warm DR `restore --delta` to a newer restore point can fail for up to an hour. Don't create restore points that you intend to step or restore through in that hour.

## Read replica limitations

These limitations apply to [read replicas](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/). For problems you might see while running one, see [Troubleshooting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#read-replica-issues).

- **WarehousePG 7.7.0 or later only.** A read replica isn't supported on WarehousePG 6.x.

- **Read-only, at one restore point.** Sessions can only read, and they read data as of the published restore point. Temporary tables aren't supported, and you can't create or change functions or other objects on the replica. While a step catches up, recovery conflicts can cancel running queries. See [Running SQL on the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/#running-sql-on-the-replica).

- **Some changes on the primary require a rebuild.** You must rebuild the replica after `gpexpand`, after a timeline fork that the replica can't follow, and after the primary is rebuilt under the same cluster name in the same repository. See [Responding to changes on the primary cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#responding-to-changes-on-the-primary-cluster).

- **Catalog `VACUUM FULL` on the primary can show wrong results.** `VACUUM FULL` or `CLUSTER` of `pg_class` or `pg_inherits`, which a database-wide `VACUUM FULL` includes, can let an anchored read see a table in its new state without an error while a step replays it. Avoid it while a replica steps.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
