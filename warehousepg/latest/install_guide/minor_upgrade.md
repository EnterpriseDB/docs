---
title: Performing a minor upgrade
product: WarehousePG
version: "7.7"
url: https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/minor_upgrade/
lastModified: 2026-12-18T14:48:23Z
---

# Performing a minor upgrade

Perform a minor version upgrade. Because minor versions are binary-compatible, this process replaces the software binaries without requiring a full data migration.

An upgrade involves stopping the WHPG cluster, updating the software binaries across all nodes, and restarting the services.

> **Note**
>
> Starting from WarehousePG 7.4, the installation directory has been consolidated to `/usr/edb/whpg7`. For backward compatibility, the system automatically maintains a symbolic link at `/usr/local/greenplum-db` and `/usr/local/greenplum-db-clients`.

> **Warning: Important**
>
> Swapping the binaries back after you upgrade to WarehousePG 7.7.0 isn't recommended. The fix for [CVE-2026-6460](https://nvd.nist.gov/vuln/detail/CVE-2026-6460) records additional information in the system catalog that earlier binaries don't recognize. Make sure you have a full backup or an infrastructure snapshot before you start. See the [7.7.0 release notes](https://www.enterprisedb.com/docs/warehousepg/latest/release_notes/7.7.0_rel_notes/#upgrade-considerations).

In this guide:

- `7.origin` refers to your current version.
- `7.target` refers to the version you are upgrading to.

## Process overview

The following high-level steps summarize the upgrade lifecycle:

1. [Prepare for maintenance:](#preparing-for-maintenance) Isolate the cluster and secure a full backup.
2. [Clear automation:](#clearing-automation-and-system-handover) Disable scheduled tasks and coordinate infrastructure snapshots.
3. [Validate baseline:](#establishing-a-pre-upgrade-baseline) Verify current software versions and run smoke tests.
4. [Quiesce the database:](#quiescing-the-database) Stop peripheral services and the WHPG cluster.
5. [Replace binaries:](#replacing-binaries-and-restarting-whpg) Install the new software package across all cluster nodes.
6. [Restore services:](#restoring-services-and-finalizing-the-upgrade) Restart the cluster and verify health.
7. [Re-establish connectivity:](#restoring-automation-and-connectivity) Restore automation, connection pooling, and federation.
8. [Hand back:](#handing-back-the-system) Resume normal business operations and monitoring.

## Preparing for maintenance

These steps isolate the cluster from external traffic and automated scripts before the system handover.

1. Stop all monitoring applications: Shut down all monitoring agents to prevent false alerts during the maintenance window.

2. Stop scheduled tasks: Disable external schedulers that trigger jobs against the database.

3. Stop applications: Notify users and shut down application servers, web services, and BI tools. Ensure no new connections are being initiated.

4. Perform a backup of all databases: Execute a full backup. This is your final safety point before modifying the environment.

   ```bash
   gpbackup --leaf-partition-data
   ```

## Clearing automation and system handover

Once data is secure and traffic has ceased, prepare the operating system environment.

1. Hand over the for infrastructure maintenance: Coordinate with your Infrastructure or Platform team to perform any required pre-upgrade safety measures. This may include creating environment snapshots, initiating virtual machine checkpoints, or performing hardware-level health checks to ensure the underlying platform is stable.

2. Save and remove crontab entries: Perform these steps as the `root` user on coordinator and standby nodes to prevent maintenance scripts from firing during the binary swap.

   1. Back up your `gpadmin` tasks from both the coordinator and standby nodes:

      ```bash
      crontab -l -u gpadmin > /home/gpadmin/crontab_backup_$(date +%F) 
      ```

   2. Check for other user crontabs:

      ```bash
      crontab -u <username> -l
      for user in $(cut -f1 -d: /etc/passwd); do echo $user; crontab -u $user -l; done >crontab_all 2>crontab_all_no_cron
      ```

   3. Remove current entries:

      ```bash
      crontab -r
      ```

   4. Verify the list is empty (should return `no crontab for gpadmin`):

      ```bash
      crontab -l
      ```

## Establishing a pre-upgrade baseline

Before beginning the update, capture the current state of your environment. This baseline serves as a reference point to ensure that all software versions, configurations, and connectivity are restored correctly once the update is complete.

1. Inventory installed packages: Document the exact versions of the WHPG packages currently running on the coordinator and segments.

   - For RHEL 8, RHEL 9: `sudo rpm -qa | grep whpg`

   - For RHEL 7: `sudo yum list installed | grep whpg`

2. Record component versions: Document the versions of any additionally installed components, such as PXF, or PgBouncer. For example:

   - Check PXF version: `pxf --version`

   - Check pgBouncer version: Connect to the admin console with `psql -p 6543 -U pgbouncer -d pgbouncer` and run `SHOW VERSION;`.

3. Perform a PXF smoke test: Ensure pre-upgrade connectivity is functional to confirm any connectivity issues found after the upgrade were not pre-existing. For example:

   ```bash
   psql -x demo -c 'SELECT * FROM public.jsonb_events LIMIT 2;'
   ```

## Quiescing the database

Perform a final cleanup of the running database instance.

1. Stop exernal services: Shut down the PXF service on all nodes and stop the PgBouncer connection pooler.

   - Stop PXF: `pxf cluster stop`

   - Stop pgBouncer: Connect to the admin console with `psql -p 6543 -U pgbouncer -d pgbouncer` and run `SHUTDOWN;`.

   - Stop any other WarehousePG components you use. See [External components](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/modules/external_components/) for the list of available components. For example:

     - Stop [WarehousePG Enterprise Manager (WEM)](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/): `sudo systemctl stop wem`

     - Stop [FlowServer](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/flowserver/): Stop your jobs, then stop the `flowserver` process on every host where it runs.

       ```bash
       flowcli stop --all
       pkill flowserver
       ```

2. Terminate sessions and check queries: Ensure no active user queries remain. Forcefully terminate any remaining client backends.

   ```bash
   # View active queries
   psql -d postgres -c "SELECT * FROM pg_stat_activity where backend_type = 'client backend' and state <> 'idle';"
   # Terminate a specific PID
   psql -d postgres -c 'SELECT pg_cancel_backend(<procpid>);'
   ```

3. Verify segment health: Run `gpstate -m`. All segments must be in `Synchronized` status. If not, run `gprecoverseg -a` and wait for completion.

4. Stop the WHPG cluster:

   ```bash
   gpstop -a -M fast
   ```

## Replacing binaries and restarting WHPG

Perform the following steps as the `gpadmin` user. When upgrading from a version earlier than 7.4, the package manager removes the old files in `/usr/local/greenplum-db-<version>` and installs the new files to `/usr/edb/whpg7`. When upgrading from 7.4 or later, the package manager replaces the files in `/usr/edb/whpg7`.

> **Note**
>
> Before you upgrade, review the Upgrade considerations section of the [release notes](https://www.enterprisedb.com/docs/warehousepg/latest/release_notes/) for each version between `7.origin` and `7.target`. Some releases change behavior or need follow-up steps, such as running SQL statements in each database after the upgrade.

> **Note**
>
> If `7.origin` is earlier than 7.5, install `python3.11`, `python3.11-psycopg2`, and `python3.11-pyyaml` on every host before you upgrade, because PL/Python moves to Python 3.11 in 7.5.0 and the upgrade fails without it. On clusters that can reach a package repository, the package manager installs these packages automatically. On air-gapped clusters, install them manually. See the [7.5.0 release notes](https://www.enterprisedb.com/docs/warehousepg/latest/release_notes/7.5.0_rel_notes/#upgrade-considerations).

1. On the coordinator, back up old WHPG binaries:

   - If `7.origin` is 7.4 or later, the binaries are in `/usr/edb/whpg7`:

     ```bash
     sudo cp -R /usr/edb/whpg7 /usr/edb/whpg7_save
     sudo chown -R gpadmin /usr/edb/whpg7_save
     ```

   - If `7.origin` is earlier than 7.4, the binaries are in `/usr/local/greenplum-db-7.origin-WHPG`:

     ```bash
     sudo cp -R /usr/local/greenplum-db-7.origin-WHPG /usr/local/greenplum-db-7.origin-WHPG_save
     sudo chown -R gpadmin /usr/local/greenplum-db-7.origin-WHPG_save
     ```

2. Download your `7.target` package. See [Downloading the WarehousePG Server Software](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/install_whpg/) for details on how to download the packages. From your jump host, copy the new package to the coordinator:

   ```bash
   scp <warehouse-pg-7.target.rpm> gpadmin@coordinator_host:/tmp
   scp <warehouse-pg-7.target-clients.rpm> gpadmin@coordinator_host:/tmp
   ```

   Where `<warehouse-pg-7.target.rpm>` is the package of the WarehousePG version to install.

3. On the coordinator, create a file `hostfile_without_coord` that lists all hosts in the cluster except the coordinator. For example:

   ```ini
   scdw
   sdw1
   sdw2
   sdw3
   ```

4. From the coordinator, create a directory for the binaries on all hosts and transfer the new package:

   ```bash
   gpssh -f hostfile_without_coord -e "mkdir -p /tmp/binary"
   gpsync -f hostfile_without_coord <warehouse-pg-7.target.rpm> =:/tmp/binary
   ```

5. Install WHPG `7.target` on the coordinator:

   > **Warning: Important**
   >
   > Starting with WarehousePG 7.4, the `warehouse-pg-7-clients` package is mandatory and must be installed alongside the server package.

   - For RHEL 8, RHEL 9:

     ```bash
     sudo rpm -U <warehouse-pg-7.target.rpm> -v
     sudo chown -R gpadmin. /usr/edb/whpg7
     ```

   - For RHEL 7:

     ```bash
     sudo yum install -y <warehouse-pg-7.target.rpm>
     sudo chown -R gpadmin. /usr/edb/whpg7
     ```

6. Install WHPG `7.target` on segments: From the coordinator, run:

   - For RHEL 8, RHEL 9:

     ```bash
     source /home/gpadmin/.bashrc
     gpssh -f hostfile_without_coord -e "sudo rpm -U <warehouse-pg-7.target.rpm> -v"    
     gpssh -f hostfile_without_coord -e "sudo chown -R gpadmin:gpadmin /usr/edb/whpg7"
     ```

   - For RHEL 7:

     ```bash
     source /home/gpadmin/.bashrc
     gpssh -f hostfile_without_coord -e "sudo yum install -y <warehouse-pg-7.target.rpm>"    
     gpssh -f hostfile_without_coord -e "sudo chown -R gpadmin:gpadmin /usr/edb/whpg7"  
     ```

7. Verify symbolic links: Ensure `/usr/local/greenplum-db` and `/usr/local/greenplum-db-clients` point to `/usr/edb/whpg7` across the cluster and that `gpadmin` is the owner of the installation directories:

   ```bash
   ll /usr/local/'| grep 'greenplum-db ->' | sort
   gpssh -f hostfile_without_coord  -e "ll /usr/local/'| grep 'greenplum-db ->' | sort"
   ```

## Restoring services and finalizing the upgrade

Start the WHPG cluster on the target version. After the cluster is back online, restart the extension services and restore the operational environment.

1. Update environment: Ensure `/home/gpadmin/.bashrc` on coordinator and standby points to the new path, then reload:

   ```bash
   source /home/gpadmin/.bashrc
   ```

2. Start WHPG:

   ```bash
   gpstart -a
   ```

3. Perform system health check: Run `gpstate -f` and `gpstate -m` to ensure all segments are up and mirrors are synchronized.

4. Verify the installed version:

   ```bash
   psql -d postgres -c "select version();"
   psql -d postgres -c "select distinct  version() from gp_dist_random('gp_id');"
   ```

## Restoring automation and connectivity

Once the core database services are back online, re-establish the secondary layers to return the cluster to a full operational state.

1. Restore crontabs: Reload the saved files for `gpadmin` on coordinator and standby hosts. For example:

   ```bash
   crontab -u gpadmin /home/gpadmin/crontab_backup_YYYY-MM-DD
   ```

2. Start PXF and re-run the smoke test query:

   ```bash
   pxf cluster start
   psql -x demo -c 'SELECT * FROM public.jsonb_events LIMIT 2;'
   ```

3. Start PgBouncer: Restart the connection pooler and verify client connections.

   ```bash
   pgbouncer -d /data/gpdata/pgbouncer/pgbouncer.ini
   psql -p 6543 -U pgbouncer -d pgbouncer -c "SHOW CLIENTS;"
   ```

4. Start any other WarehousePG components you stopped before the upgrade. For example:

   - Start [WarehousePG Enterprise Manager (WEM)](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/): `sudo systemctl start wem`

   - Start [FlowServer](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/flowserver/): Start the `flowserver` process on each host where it ran, then resubmit and start your jobs. FlowServer doesn't persist job definitions across restarts.

     ```bash
     nohup ./flowserver -c /path/flow_server.json &
     ```

## Handing back the system

With the upgrade verified and the infrastructure services restored, the final phase involves transitioning the environment back to the end-users and resuming normal business operations.

1. Applications: Re-enable application traffic and BI tools.
2. Schedules: Re-enable external schedulers.
3. Monitoring: Resume all monitoring agents.
4. Handover: Formally notify the Infrastructure or Platform teams that the cluster is stable on version `7.target`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
