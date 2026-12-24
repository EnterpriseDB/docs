---
title: Configuring a read replica with WarehousePG Disaster Recovery
description: Keep a DR cluster current and queryable by running it as a read replica, advance it with replica step, and promote it in place without a restart.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/
lastModified: 2026-12-22T09:03:47Z
---

# Configuring a read replica with WarehousePG Disaster Recovery

Use a read replica to serve read-only queries from the disaster recovery (DR) cluster without the need to fail over. If you decide to fail over, you can promote your DR cluster in place, without a restart. The DR cluster, called a read replica, is a restored WarehousePG cluster that stays in recovery mode at the restore point that you restored it to, which isn't necessarily the latest one. You move it forward to newer restore points on demand, without restarting any node. For how it compares with the other modes, see [Concepts](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/overview/concepts/#read-replica).

> **Note**
>
> Read replicas require WarehousePG Disaster Recovery 1.2.0 or later, and WarehousePG 7.7.0 or later on every DR host. WarehousePG 6.x isn't supported. See [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/overview/compatibility/).

The read replica lifecycle includes the following steps:

1. [Restore the DR cluster](#running-the-initial-restore) to a restore point with `whpg-dr restore`.
2. Run [`replica enable`](#enabling-the-replica) to turn the restored cluster into a serving replica.
3. Run [`replica step`](#scheduling-steps) regularly to move the replica to newer restore points.
4. Optionally, run [`replica stop` and `replica start`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#stopping-and-starting-the-replica) for maintenance.
5. If the primary cluster fails, or when testing, run [`promote`](#failing-over) to make the replica a writable cluster.
6. When you no longer need the replica, run [`replica disable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#disabling-the-replica) to return the DR cluster to the state it had after the restore.

Each restore point that the replica serves is called its anchor. Every statement on the replica reads data as it was at the anchor, so queries see one consistent view of the whole cluster even while the replica moves forward. See [Connecting client applications](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/) for what clients see.

## Prerequisites

- Configure the DR cluster. See [Setting up the DR cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/configuring-dr/).
- Run WarehousePG 7.7.0 or later and `whpg-dr` 1.2.0 or later on every DR host. To upgrade `whpg-dr`, see the steps for the [primary cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/#upgrading-the-package) and the [DR cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/configuring-dr/#upgrading-whpg-dr).
- Ensure the DR cluster's `max_connections`, `max_worker_processes`, `max_wal_senders`, `max_prepared_transactions`, and `max_locks_per_transaction` are at least the primary's values. To view or change them, use [`gpconfig`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpconfig/). If you raise one on the primary later, the next step fails until the replica matches. See [Raising a capacity setting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#raising-a-capacity-setting).
- If your backups were taken before `whpg-dr` 1.2.0, create a restore point on the primary cluster after you upgrade it, to record the source's capacity settings. Existing backups, restore points, and restored clusters still work, but without those settings `replica enable` warns and asks whether to continue. See [Using backups from earlier releases](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#using-backups-from-earlier-releases).

## Setting up the read replica

Complete these steps in advance, so that the DR cluster can serve read-only queries and is ready to take over if the primary fails.

### Running the initial restore

Run all commands as the WarehousePG cluster owner, typically `gpadmin`, on the DR coordinator.

1. Check what restore points are available:

   ```bash
   whpg-dr list-backup my_cluster
   ```

2. Run a full restore to the latest restore point. The restore leaves every node stopped, ready for `replica enable`:

   ```bash
   whpg-dr restore my_cluster --target-name latest
   ```

> **Note**
>
> A full restore requires empty target data directories. With S3 storage, the per-segment tablespace directories must also be empty. If the directories already contain data from a previous restore, clear them first.

### Enabling the replica

Run `replica enable` on the DR coordinator after the restore completes. To [let applications connect to the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/#granting-client-access), pass `--client-network` with the network that they connect from, written as a CIDR range such as `10.0.1.0/24`. Clients on any other network can't connect. On the coordinator host, other roles can connect over the local socket as the matching operating system user, or over `127.0.0.1` or `::1` with a password. A TCP connection to the coordinator's host name or IP address fails unless a `--client-network` range covers it. To allow more than one network, repeat the option:

```bash
whpg-dr replica enable my_cluster --client-network 10.0.1.0/24 --client-network 10.0.2.0/24
```

`replica enable` configures every host as a replica, starts the cluster, and waits until it's ready to serve read-only queries at the anchor, the restore point that you restored to. When it finishes, `replica enable` prints the anchor and the connection details:

```text
Replica is SERVING (generation 1): anchored at restore point 20260615-143022R from backup 20260601T120000_base_backup (6m12s)
Connect read-only clients: psql -h cdw2 -p 5432 -U gpadmin postgres
```

To check that the replica works, connect with the `psql` command that `replica enable` printed and run a query. Sessions on the replica are read-only. For the SQL that you can run, see [Running SQL on the replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/#running-sql-on-the-replica). If you don't have the command, see [Connecting client applications](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/) for the host, port, and user.

> **Warning**
>
> `replica enable` starts the DR cluster for you. Don't start it yourself first, for example with `gpstart`, because it can connect to the source cluster by mistake.

To return the DR cluster to the state it had after the restore, run [`replica disable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#disabling-the-replica). For the options and what enable changes on each node, see [`whpg-dr replica enable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-enable).

### Scheduling steps

A step moves the replica forward to a newer restore point, without restarting any host. The replica moves only when you run `replica step`, and only to restore points that already exist. Make sure that the primary creates them regularly, by scheduling `create-restore-point`, as described in [Scheduling restore points](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/#scheduling-restore-points).

To schedule steps, add a cron entry on the DR coordinator, offset from the restore point schedule so that archiving has time to complete. The restore-point interval and the step interval determine your RPO. For example:

```cron
*/30 * * * * /usr/edb/whpg-dr/bin/whpg-dr replica step my_cluster --cron --gphome /usr/edb/whpg7
```

With `--cron`, the command never prompts and picks up a pending step where it stopped. Cron doesn't load your login environment, so pass `--gphome` with the WarehousePG installation path, or set `GPHOME` in the crontab. For the options, see [`whpg-dr replica step`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-replica-step).

Keep the following in mind when you schedule steps:

- An exit code of 0 doesn't mean that the replica is healthy. Monitor [`replica status`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#monitoring-with-replica-status) as well.
- Keep the default `--timeout` of 30 minutes under `--cron`. With `--timeout 0`, a step that never finishes holds the lock, and every later run is skipped.
- Comment out the cron entry before you run `replica stop`, `replica disable`, or a restore.

If a step fails, see [Resolving a failed step](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#resolving-a-failed-step).

### Converting an existing DR cluster to a read replica

If you already restored a DR cluster with `whpg-dr restore` and haven't promoted it, you can turn it into a read replica. You don't need new hosts or a new full restore. Complete the [prerequisites](#prerequisites) first, including WarehousePG 7.7.0 or later on both clusters.

If you run [warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/) with scheduled delta restores:

1. Comment out the [cron entry](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/#scheduling-delta-restores-on-the-dr-cluster) that runs `restore --delta`. A cluster can't take delta restores once it's a replica.

2. Bring every host to the same restore point with a final delta restore:

   ```bash
   whpg-dr restore my_cluster --delta --target-name latest
   ```

3. Enable the replica, as described in [Enabling the replica](#enabling-the-replica).

4. Schedule `replica step --cron`, as described in [Scheduling steps](#scheduling-steps).

If you restored with [cold DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/cold-dr/) or [point-in-time recovery](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/pitr/), enable the replica, as described in [Enabling the replica](#enabling-the-replica), and then schedule `replica step --cron`, as described in [Scheduling steps](#scheduling-steps).

A cluster that you promoted can't be converted, because it's no longer in recovery. Rebuild it with a full restore, as in [Running the initial restore](#running-the-initial-restore).

## Verifying the read replica

Check the replica's health on the DR coordinator. A healthy replica prints the trust state `SERVING`, reports no findings, and exits with code 0:

```bash
whpg-dr replica status my_cluster
```

The `Anchor` line shows the restore point that the replica serves, and the `Staleness` section says whether a newer restore point exists. See [Monitoring with replica status](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#monitoring-with-replica-status) for the full report, trust states, and exit codes.

## Failing over

When the primary cluster fails or becomes unavailable, or when testing, promote the read replica. Promotion is one-way.

1. Check that the replica is healthy. `replica status` should report `SERVING` and no findings:

   ```bash
   whpg-dr replica status my_cluster
   ```

2. Stop the `replica step` cron job on the DR coordinator, so that the replica doesn't move to a newer restore point during the promotion. Comment out the `replica step` line in the crontab. If the primary is still accessible, stop its restore-point cron job too.

3. Optionally, run one final step to move the replica to the latest available restore point:

   ```bash
   whpg-dr replica step my_cluster --target-name latest
   ```

4. Promote the replica. Run the command on the DR coordinator:

   ```bash
   whpg-dr promote my_cluster
   ```

When `promote` finishes, it prints:

```text
Cluster my_cluster is promoted and serving; no gpstart needed. (12s)
```

The cluster wasn't restarted and no client session ended, although new connections and statements can fail for a short time during the promote and need a retry. See [Handling connections during promote](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/#handling-connections-during-promote).

If a host is stopped, `promote` instead stops the whole cluster and ends with `You can now start the full cluster with: gpstart`. Start the cluster as described in [Cold DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/cold-dr/#promoting-the-dr-cluster).

If `promote` exits with an error, see [Troubleshooting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#read-replica-issues).

The promoted cluster has the primary's data, indexes, and planner statistics as of the anchor, so you don't need to run `REINDEX` or `ANALYZE`. Unlogged tables are empty after the promote.

### Reviewing access rules after the promote

After the promote, the cluster uses the primary's `pg_hba.conf` and `listen_addresses` again, which can change which applications can connect. Review them to make sure that your applications can still reach the cluster.

`promote` makes the following changes on every host:

- `pg_hba.conf` becomes the replica's trust lines for `pg_user` on the recovery site's hosts, followed by the primary's file as it was. The replica's generated file is kept as `pg_hba.conf.whpgdr_replica`.
- `postgresql.auto.conf` gets the primary's `listen_addresses`, `hot_standby`, and `hot_standby_feedback` settings back. After a promote without downtime, `listen_addresses` and `hot_standby` take effect at the next restart.
- The preserved copies `pg_hba.conf.whpgdr_source` and `postgresql.auto.conf.whpgdr_source` are removed when `promote` finishes, so that a backup of the promoted cluster doesn't carry them to the next replica. A host without a preserved copy keeps its file, and `promote` warns about it.

Before you open the cluster to applications:

- Edit `pg_hba.conf` if the recovery site's application hosts or networks differ from the primary's.
- Change `listen_addresses` if the primary set it to addresses of its own hosts. A host can't listen on an address that it doesn't have.

The promoted cluster is now a primary cluster. To protect it with `whpg-dr`, set it up as a primary cluster, as described in [Setting up the primary cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/).

## Adding mirrors and standby coordinator

Optionally, add mirrors and a standby coordinator after promotion. `whpg-dr` doesn't restore these components, so the promoted cluster has only primary segments. See the WarehousePG documentation for [enabling segment mirroring](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/managing/ha/enabling-mirroring-in-warehousepg/enabling-segment-mirroring/) and [enabling coordinator mirroring](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/managing/ha/enabling-mirroring-in-warehousepg/enabling-coordinator-mirroring/).

- [Operating](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/): Monitor a read replica, tune recovery conflicts, and handle maintenance, primary changes, upgrades, and retirement.
- [Connecting clients](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/): How to give clients access to a read replica, what sessions on the read replica see, which SQL works, and how applications should handle errors, retries, and promotion.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
