---
title: Performing backups with WarehousePG Disaster Recovery
description: Take base backups and create restore points on the primary cluster to prepare for disaster recovery.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/backups/
lastModified: 2026-12-22T09:03:47Z
---

# Performing backups with WarehousePG Disaster Recovery

Protect your primary cluster against data loss by taking regular base backups and creating restore points.

- **Base backups** are full physical snapshots of the coordinator and all segment data directories. They're the foundation of every recovery scenario. Configuring the DR cluster requires at least one base backup in the storage repository.
- **Restore points** are cluster-wide consistent markers at a specific WAL position. They let you recover to a known-good state rather than just the latest available WAL.

How often to take each depends on your cluster size, storage capacity, and Recovery Point Objective (RPO). More frequent base backups reduce the WAL that must be replayed at restore time, directly affecting your Recovery Time Objective (RTO). Restore point frequency determines your maximum data loss window.

Factor in storage costs for both base backups and WAL. Base backup size tracks your database size directly. WAL accumulates at a rate driven by your workload. A full-table `UPDATE` rewrites every row and generates WAL roughly equal to the table size, so a write-heavy cluster fills storage faster than the database size alone suggests. WAL segment files are always 64 MB each regardless of how much data changed, and each restore point archives at least one segment file.

Enable Barman compression in your [backup configuration](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#backup-configuration-yaml) to reduce WAL and base-backup storage use, especially when restore points are frequent. Configure more parallel workers per segment to speed up large backups. For S3 storage, also consider splitting base-backup objects into smaller chunks to improve reliability on large restores.

> **Note**
>
> For warm DR and read replicas, backups are only the first part of the upfront setup. You must also [set up the DR cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/configuring-dr/) and then configure [scheduled restores](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/) or a [read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/) before it's ready to fail over. For cold DR and PITR, once backups are running, the remaining setup happens at recovery time. Before a failure occurs, make sure to [record the primary cluster details](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/#preparing-the-primary-cluster-for-backup) needed to configure the restore.

## Performing a base backup

Run all `whpg-dr` commands as the WarehousePG cluster owner, typically `gpadmin` on the primary coordinator. Take the first base backup after [configuring the primary cluster](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/):

```bash
whpg-dr backup my_cluster
```

The command backs up the coordinator and all primary segment data directories in parallel, writing the base backup to the configured storage repository. Backup time scales with the size of the largest segment, not the total cluster size.

After the backup completes, `whpg-dr` automatically creates an initial restore point tied to that backup. This restore point is the minimum target needed to restore from the backup.

### Listing base backups

List all base backups and their associated restore points:

```bash
whpg-dr list-backup my_cluster
```

```output title="Output"
Full backup: 20260601T120000_base_backup
└── Restore Points:
    └── 20260601-120015R_initial: 2026-06-01 12:00:15
```

## Creating a restore point

Create restore points on a schedule for routine coverage, or manually before significant database operations, such as a large ETL load or a schema migration:

```bash
whpg-dr create-restore-point my_cluster --suffix before_etl_load
```

The restore point name combines a timestamp with your suffix, for example `20260615-143022R_before_etl_load`. The suffix `latest` is reserved and can't be used.

> **Note**
>
> A base backup must exist before you can create a restore point. Each restore point is tied to the base backup that was current at creation time. Restoring to a restore point replays WAL from that base backup forward to the target position.

### Scheduling restore points

For routine coverage, create restore points on a schedule. Add a cron job under `gpadmin` on the primary coordinator:

```cron
0 * * * * /usr/edb/whpg-dr/bin/whpg-dr create-restore-point my_cluster --suffix hourly >> $HOME/gpAdminLogs/whpg-dr-crp.log 2>&1
```

Adjust the interval to match your Recovery Point Objective (RPO). More frequent restore points reduce the maximum data loss window but increase storage use.

Scheduled restore points are also the foundation of warm DR and read replicas. A corresponding cron job on the DR cluster applies each new restore point shortly after it's created, with `restore --delta` for warm DR or `replica step` for a read replica. With either job, the DR cluster stays current as of the latest restore point. See [Warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/) and [Read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/).

### Listing restore points

```bash
whpg-dr list-restore-point my_cluster
```

Filter by date range:

```bash
whpg-dr list-restore-point my_cluster --from 2026-06-01 --to 2026-06-15
```

The `--from` and `--to` options accept ISO dates and times only. See [`whpg-dr list-backup`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/commands/#whpg-dr-list-backup) for the accepted formats.

## Managing backup retention

Automatically expire old backups to keep storage use under control. Without this setup, backups accumulate indefinitely and you must remove them manually with `whpg-dr delete`.

1. Add retention settings to `barman_options` in your [backup configuration YAML](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#backup-configuration-yaml):

   - `retention_policy` — sets the expiry rule. It accepts `REDUNDANCY <n>` to keep the n most recent backups, or `RECOVERY WINDOW OF <n> DAYS|WEEKS|MONTHS` to keep all backups within the time window.
   - `minimum_redundancy` — sets the minimum number of restorable cluster backups that `whpg-dr cron` keeps, regardless of the retention policy. `whpg-dr cron` never keeps fewer than one. Leave it unset until at least one backup exists. Setting it to `1` or higher before the first backup causes pre-backup checks to fail.

   ```yaml
   barman_options:
     retention_policy: RECOVERY WINDOW OF 4 WEEKS
     minimum_redundancy: 1
   ```

2. Schedule `whpg-dr cron` to run regularly on the primary coordinator. `whpg-dr cron` runs Barman maintenance for all segment servers in the cluster and applies the retention policy to whole cluster backups. Only restorable backups count toward the policy, and the command also deletes failed and partial backups that are older than the backups it keeps. After expiring backups, it also removes the corresponding restore-point metadata so `list-restore-point` never shows restore points whose backup is gone.

   Add a cron job under `gpadmin`:

   ```cron
   0 2 * * * /usr/edb/whpg-dr/bin/whpg-dr cron my_cluster >> $HOME/gpAdminLogs/whpg-dr-cron.log 2>&1
   ```

   The cluster doesn't need to be running when `whpg-dr cron` executes.

> **Note**
>
> For S3 storage, `whpg-dr cron` runs locally on the coordinator and via SSH on each segment host, and fails if any host is unreachable.

## Deleting backups

For one-off manual deletion, run on the primary coordinator:

```bash
whpg-dr delete my_cluster --backup-name 20260513T181327_base_backup
```

> **Warning**
>
> Deleting a base backup removes all restore points that depend on it. Always retain at least one base backup in the repository.

Use `whpg-dr delete` to clean up failed backups, which appear as `[FAILED]` in `list-backup` output.

## Handling storage outages

When unarchived WAL accumulates on local disk due to a storage outage, suspend WAL archiving temporarily to relieve disk pressure and protect the primary cluster.

> **Warning**
>
> `whpg-dr archiving suspend` is an emergency measure, not a safe pause. WAL generated while archiving is suspended is permanently lost and can't be recovered. Use it only when WAL backlog is actively threatening the cluster.

Run on the primary coordinator:

```bash
whpg-dr archiving suspend my_cluster --reason "S3 endpoint down since 14:30"
```

Once storage is back online, re-enable archiving:

```bash
whpg-dr archiving resume my_cluster
```

After resuming, take a fresh base backup before creating new restore points:

```bash
whpg-dr backup my_cluster
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
