---
title: Setting up the DR cluster for WarehousePG Disaster Recovery
description: Create a restore configuration YAML file and run whpg-dr configure restore to prepare the DR cluster for WAL replay.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/configuring-dr/
lastModified: 2026-12-22T09:03:47Z
---

# Setting up the DR cluster for WarehousePG Disaster Recovery

Prepare the DR cluster for recovery. Install WarehousePG and `whpg-dr`, create a restore configuration file, and run `whpg-dr configure restore` to prepare the cluster to receive restores from the storage repository. Run all commands as `gpadmin` on the DR coordinator. Once configured, proceed to [choose a recovery method](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/).

![Setup flow diagram with phase 2 highlighted: Set up DR cluster.](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/advocacy_docs/supported-open-source/warehousepg/whpg-dr/images/whpg-dr-flow-phase2.svg)

Whether to complete this step in advance depends on your DR mode. For warm DR and read replicas, complete it before a failure occurs so the cluster can start replaying WAL immediately. For cold DR, you can do it at recovery time, though recording the cluster details in advance saves time when a failure occurs.

> **Important**
>
> You don't need a pre-provisioned DR cluster and can configure it at recovery time. However, some of the information you'll need to do that can't be retrieved once the primary cluster is down. Record the following before a failure occurs and store it somewhere accessible without the primary, such as the storage repository, a secrets manager, or version control:
>
> - The exact WHPG patch version and OS installed on the primary
> - The number of primary segments
> - The source cluster name (as set in the [backup YAML](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#backup-configuration-yaml))
> - Storage credentials and bucket or path details

## Prerequisites

Confirm that the DR cluster meets these requirements before starting:

- DR hosts provisioned and reachable from the DR coordinator over SSH as `gpadmin`. You need one coordinator host and enough segment hosts to hold all primary segments. The host count doesn't need to match the primary, but the segment count must. The DR hosts don't need to be the same hardware type as the primary — you can restore to different instance types or cloud providers, as long as the OS and WarehousePG version match.
- Access to the storage repository from all DR hosts. For NFS, the path must be mounted read-write. For S3, credentials must be available on all hosts. S3 requires WarehousePG 7.x.
- `ssh`, `rsync`, `bash`, and `test` in `/usr/bin`, `/bin`, `/usr/sbin`, or `/sbin` on every host, and WarehousePG programs such as `gpstop` and `pg_ctl` in `$GPHOME/bin`. `whpg-dr` doesn't search `PATH`, so a program that's only in `/usr/local/bin` isn't found.
- For a [read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/), WarehousePG 7.7.0 or later and `whpg-dr` 1.2.0 or later on all DR hosts.
- No standalone `barman`, `barman-cli`, `barman-cli-cloud`, or `python3-barman` packages installed on any DR host. `whpg-dr` bundles its own copy of Barman, so the `edb-whpg-dr` RPM conflicts with these packages. Remove them before you install `whpg-dr`.

## Installing WarehousePG on the DR cluster

Install WarehousePG on all DR hosts at the exact same patch version and OS as the primary cluster. Follow the [WarehousePG install guide](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/) through [Creating the Data Storage Areas](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/create_data_dirs/), then stop. When creating data directories, create only the coordinator and primary segment directories and leave them empty, as `whpg-dr restore` populates them from the base backup and rejects non-empty targets. Don't create mirror directories, and don't run `gpinitsystem`. Mirrors and standby coordinators aren't part of the restored cluster.

Install any extension software that the primary cluster uses. Extension data is restored automatically as part of the cluster state, but the software packages and libraries must already be present on the DR hosts before the restore starts. With a read replica, queries run on the DR cluster, so a query on a table that uses a missing extension fails. Anything listed in `shared_preload_libraries` is loaded at startup, and the cluster won't start if those libraries are missing.

## Installing whpg-dr

Install the `edb-whpg-dr` RPM on the DR coordinator and all DR segment hosts. Run these steps as `gpadmin` on the DR coordinator.

1. Download the `edb-whpg-dr` package to the DR coordinator:

   ### RHEL 8, 9

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo dnf download edb-whpg-dr
   ```

   ### RHEL 7

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo yumdownloader edb-whpg-dr
   ```

2. Create a file `all_hosts` listing every DR host:

   ```ini
   cdw-dr
   sdw1-dr
   sdw2-dr
   sdw3-dr
   ```

3. Copy the RPM to all DR hosts. In the file name, replace `<version>`, `<dist>`, and `<arch>` with the values from the downloaded file, for example `edb-whpg-dr-1.1.0.el9.x86_64.rpm`:

   ### WHPG 7

   ```bash
   gpsync -f all_hosts edb-whpg-dr-<version>.<dist>.<arch>.rpm =:/tmp/
   ```

   ### WHPG 6

   ```bash
   gpscp -f all_hosts edb-whpg-dr-<version>.<dist>.<arch>.rpm =:/tmp/
   ```

4. Install the package on all DR hosts:

   ### RHEL 8, 9

   ```bash
   gpssh -f all_hosts -u gpadmin -e "sudo dnf install -y /tmp/edb-whpg-dr-<version>.<dist>.<arch>.rpm"
   ```

   ### RHEL 7

   ```bash
   gpssh -f all_hosts -u gpadmin -e "sudo yum install -y /tmp/edb-whpg-dr-<version>.<dist>.<arch>.rpm"
   ```

5. Add the `whpg-dr` bin directory to `gpadmin`'s `PATH`:

   ```bash
   echo 'export PATH=$PATH:/usr/edb/whpg-dr/bin' >> ~/.bashrc && source ~/.bashrc
   ```

6. Verify the installation on the DR coordinator:

   ```bash
   whpg-dr --version
   ```

By default, `whpg-dr` stores its configuration, state, and logs under `$HOME/.whpg-dr`. To change this on the DR cluster, set `WHPG_DR_HOME` as described in [Customizing the home directory](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/#customizing-the-home-directory-optional).

### Upgrading whpg-dr

Upgrade `whpg-dr` on the DR coordinator and all DR segment hosts. The RPM bundles its own Barman virtual environment, so you don't need to change the system Python. Upgrade the primary cluster hosts the same way, as described in [Upgrading the package](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/#upgrading-the-package).

> **Note**
>
> Some releases need extra steps when you upgrade. Check the upgrade considerations in the [release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/release_notes/) for the version you're upgrading to.
>
> Read replicas, added in 1.2.0, require WarehousePG 7.7.0 or later. See [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/overview/compatibility/).

1. Make sure no backup or restore is running, and pause any `whpg-dr` cron jobs until you've upgraded all hosts. The upgrade replaces the bundled Barman.

2. On the DR coordinator, download the newer package version from the EDB repository:

   #### RHEL 8, 9

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo dnf download edb-whpg-dr
   ```

   #### RHEL 7

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo yumdownloader edb-whpg-dr
   ```

3. Copy the RPM to all DR hosts, using the same `all_hosts` file as in [Installing whpg-dr](#installing-whpg-dr):

   #### WHPG 7

   ```bash
   gpsync -f all_hosts edb-whpg-dr-<version>.<dist>.<arch>.rpm =:/tmp/
   ```

   #### WHPG 6

   ```bash
   gpscp -f all_hosts edb-whpg-dr-<version>.<dist>.<arch>.rpm =:/tmp/
   ```

4. Upgrade the package on all DR hosts:

   #### RHEL 8, 9

   ```bash
   gpssh -f all_hosts -u gpadmin -e "sudo dnf upgrade -y /tmp/edb-whpg-dr-<version>.<dist>.<arch>.rpm"
   ```

   #### RHEL 7

   ```bash
   gpssh -f all_hosts -u gpadmin -e "sudo yum upgrade -y /tmp/edb-whpg-dr-<version>.<dist>.<arch>.rpm"
   ```

5. Verify the upgrade on the DR coordinator:

   ```bash
   whpg-dr --version
   ```

> **Note**
>
> If your cluster uses tablespaces and POSIX storage, you can't restore backups taken with version 1.0.0. They don't contain tablespace data, and the restore fails. Take a new full backup after upgrading.

## Creating the restore configuration file

Create a YAML file that describes the storage repository and the DR cluster topology, then run `whpg-dr configure restore` to prepare the cluster. The storage block must point to the [same repository the primary cluster writes to](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/setting-up-primary/configuring-primary/#creating-the-backup-configuration-file). The RPM installs ready-to-adapt starting points under `/usr/edb/whpg-dr/examples/restore/`.

The cluster name and storage configuration must match your primary cluster. The restore YAML also includes fields that don't exist in the backup configuration: `coordinator_host`, `coordinator_data_directory`, `segment_hosts`, `data_directory`, and `data_directory_prefix`. These fields describe your DR environment and can be set to match your infrastructure. The DR cluster doesn't need to match the primary's host layout, hostname scheme, or directory structure. `data_directory` accepts either a single path or a list of mount-point directories to spread segments across multiple disks; use `data_directory_overrides` to set a different path for specific hosts.

### Using POSIX storage

Create a restore YAML file with `storage.type: posix` when the DR hosts can mount the same NFS path as the primary:

```yaml
source_cluster_name: my_cluster

storage:
  type: posix
  path: /data/backups/whpg-dr

coordinator_host: cdw-dr
coordinator_data_directory: /data/coordinator

segment_hosts:
  - sdw1-dr
  - sdw2-dr
  - sdw3-dr

data_directory: /data/primary
data_directory_prefix: gpseg
```

For a full description of all available fields, see [Restore configuration YAML](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#restore-configuration-yaml).

### Using S3 storage

Create a restore YAML file with `storage.type: s3` if all DR hosts have network access to the S3 endpoint. S3 requires WarehousePG 7.x.

```yaml
source_cluster_name: my_cluster

storage:
  type: s3
  bucket: my-dr-bucket
  prefix: whpg/my_cluster
  region: us-east-1
  access_key_id: your_aws_access_key_id
  secret_access_key: your_aws_secret_access_key

coordinator_host: cdw-dr
coordinator_data_directory: /data/coordinator

segment_hosts:
  - sdw1-dr
  - sdw2-dr
  - sdw3-dr

data_directory: /data/primary
data_directory_prefix: gpseg
```

> **Important**
>
> WAL compression is set on the backup side. `whpg-dr configure restore` reads it from the backup storage, applies it to the restore configuration, and overrides a conflicting `barman_options.compression` value in the restore YAML with a warning. Re-run `whpg-dr configure restore` after you change compression on the backup side.

To improve restore performance, set `jobs` to parallelize the base-backup copy within each segment, and `wal_prefetch` to fetch WAL files in parallel during replay. Changes to `barman_options` take effect on the next restore without requiring a new full restore. Re-run `whpg-dr configure restore` after updating the YAML.

For a full description of all fields including other credential methods, see [Restore configuration YAML](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/reference/configuration/#restore-configuration-yaml).

### Overriding data directories per host

Use `data_directory_overrides` when one or more DR hosts have a different disk layout from the rest. Each value takes the same shape as `data_directory`, either a single path or a list of mount-point directories.

To point a specific host to a different base path:

```yaml
segment_hosts:
  - sdw1-dr
  - sdw2-dr
  - sdw3-dr

data_directory: /data/primary
data_directory_prefix: gpseg

data_directory_overrides:
  sdw3-dr: /scratch/primary
```

To spread a host's segments across multiple mount points:

```yaml
data_directory: /data/primary
data_directory_prefix: gpseg

data_directory_overrides:
  sdw3-dr:
    - /data1/primary
    - /data2/primary
```

## Preparing the DR cluster for restore

Run `whpg-dr configure restore` to set up the DR cluster for restore operations. The command doesn't restore any data, but generates the necessary configuration files to run a restore:

```bash
whpg-dr configure restore /home/gpadmin/restore.yaml
```

The command:

- Reads `segment_configuration.csv` from the storage repository to map source segments to DR hosts. The segment count always matches the source, but the DR host count can differ, with content IDs distributed round-robin across `segment_hosts`.
- Generates Barman configuration files under `$WHPG_DR_HOME/<cluster_name>/restore/barman_conf/` and distributes them to the coordinator and all DR segment hosts. For S3 storage, also writes AWS credential files to all hosts.
- Saves a copy of the restore YAML to `$WHPG_DR_HOME/<cluster_name>/restore/config.yaml`.
- Saves the segment mapping to `$WHPG_DR_HOME/<cluster_name>/restore/restore.json`.

Use `--dry-run` to preview what files will be generated without writing anything:

```bash
whpg-dr configure restore /home/gpadmin/restore.yaml --dry-run
```

After the command completes, check what backups and restore points are available in the repository:

```bash
whpg-dr list-backup my_cluster
```

By default, `configure restore` targets the backup associated with the latest restore point. To target a different backup, re-run the command with `--backup-name` using one of the names returned by `list-backup`:

```bash
whpg-dr configure restore /home/gpadmin/restore.yaml --backup-name 20260601T120000_base_backup
```

For next steps, see [Choosing a recovery method](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/), or go straight to [Cold DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/cold-dr/), [Point-in-time recovery](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/pitr/), [Warm DR](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/warm-dr/), or [Read replica](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
