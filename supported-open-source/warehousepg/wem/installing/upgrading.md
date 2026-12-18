---
title: Upgrading WarehousePG Enterprise Manager
description: Learn how to upgrade WEM and its supporting components to a new version.
product: WarehousePG Enterprise Manager
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/upgrading/
lastModified: 2026-12-16T12:03:17Z
---

# Upgrading WarehousePG Enterprise Manager

WEM 1.7 is released with host agent 1.3.0, OTel Collector 0.166.0, and version 1.1.0 of the `whpg_live_query_plan` extension, which you install separately from WEM. You don't need to install or change ClickHouse®.

Upgrade to WEM 1.7 in three steps, in this order:

1. [Upgrade the host agents and OTel Collector](#upgrading-the-host-agents-and-otel-collector) by upgrading the `edb-acp-host-agent` and `edb-otelcol` packages on every WarehousePG cluster node.
2. [Upgrade WEM](#upgrading-wem) by upgrading the `whpg-enterprise-manager` package on the WEM host.
3. [Upgrade the live query plan extension](#upgrading-the-live-query-plan-extension) on the cluster, if you use the live query plan or want historical query plans.

See the [release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/release_notes/) for the full list of changes in each version, and check the Upgrade considerations section of the release notes for each version you upgrade through.

## Upgrading the host agents and OTel Collector

Upgrade `acp-host-agent` and its `edb-otelcol` dependency on every host in the cluster, before you upgrade WEM. Host agent 1.3.0 requires OTel Collector 0.166.0 or later, and host agent 1.2.0 requires an earlier version, so always upgrade both packages together. Run the following on the coordinator as `gpadmin`:

1. Configure the EDB repository and download the host agent package and its `edb-otelcol` dependency:

   ### RHEL 8, 9

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo dnf download edb-acp-host-agent edb-otelcol
   ```

   ### RHEL 7

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo yumdownloader edb-acp-host-agent edb-otelcol
   ```

2. Transfer both packages to every host in the cluster:

   ### WHPG 7

   ```bash
   gpsync -f all_hosts edb-acp-host-agent-*.rpm edb-otelcol-*.rpm =:/tmp
   ```

   ### WHPG 6

   ```bash
   gpscp -f all_hosts edb-acp-host-agent-*.rpm edb-otelcol-*.rpm =:/tmp
   ```

3. Install both packages on every host. Installing the local `.rpm` files upgrades the existing installation:

   ### RHEL 8, 9

   ```bash
   gpssh -f all_hosts -u gpadmin -e "sudo dnf install -y /tmp/edb-acp-host-agent-*.rpm /tmp/edb-otelcol-*.rpm"
   ```

   ### RHEL 7

   ```bash
   gpssh -f all_hosts -u gpadmin -e "sudo yum install -y /tmp/edb-acp-host-agent-*.rpm /tmp/edb-otelcol-*.rpm"
   ```

4. Restart the service on every host so it runs the new version:

   ```bash
   gpssh -f all_hosts -u gpadmin -e "sudo systemctl restart acp-host-agent"
   ```

5. Verify every host is running host agent 1.3.0 or later and OTel Collector 0.166.0 or later:

   ```bash
   gpssh -f all_hosts -u gpadmin -e "rpm -q edb-acp-host-agent edb-otelcol"
   ```

## Upgrading WEM

Run the following on the host where WEM is installed:

1. Configure the EDB repository:

   ### RHEL

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   ```

   ### Debian 13

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.deb.sh" | sudo -E bash
   ```

2. Upgrade the WEM package:

   ### RHEL

   ```bash
   sudo dnf upgrade whpg-enterprise-manager
   ```

   ### Debian 13

   ```bash
   sudo apt-get update
   sudo apt-get install --only-upgrade whpg-enterprise-manager
   ```

3. Verify the installed version:

   ### RHEL

   ```bash
   rpm -q whpg-enterprise-manager
   ```

   ### Debian 13

   ```bash
   dpkg -s whpg-enterprise-manager | grep Version
   ```

4. Confirm that WEM is running. If it isn't, start it:

   ```bash
   sudo systemctl status wem
   sudo systemctl restart wem
   ```

5. Open the WEM console in your browser and sign in with your WEM credentials.

6. Go to **Management** > **Host Agents** and confirm that every agent is approved and active.

7. Check your WarehousePG `log_rotation_age`. As `gpadmin` on the coordinator, run:

   ```bash
   psql -d postgres -c "SHOW log_rotation_age;"
   ```

   WEM 1.7 makes the OTel Collector (`edb-otelcol`) skip log files older than 48 hours. If `log_rotation_age` is more than 24 hours, for example `2d`, go to **Management** > **Settings** > **Runtime Settings** > **OpenTelemetry Collector** and raise **Skip Log Files Older Than** to at least twice that value, in hours, for example `96h`. WEM rejects a lower value when you save. See [Runtime settings](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#runtime-settings).

## Upgrading the live query plan extension

WEM 1.7 needs version 1.1.0 or later of the `whpg_live_query_plan` extension to collect historical query plans and to show the details of each step of a live plan. With an older version, the live plan still shows, but without step details, and WEM has no historical query plans to show. If you haven't installed the optional extension, see [Installing the live query plan extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/live-query-plan/) to use the live query plan.

If you already use the extension, upgrade it as `gpadmin` on the coordinator:

1. Download the new package from the EDB repository:

   ### RHEL 8, 9

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo dnf download edb-whpg<major_version>-live-query-plan
   ```

   ### RHEL 7

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo yumdownloader edb-whpg<major_version>-live-query-plan
   ```

   `<your-token>` is the token you received when you registered for the EDB subscription, and `<major_version>` is your WHPG version, 6 or 7.

2. Use the `gpsync` utility to transfer the package to all hosts in the cluster, then use the `gpssh` utility to install it. Installing the local `.rpm` file upgrades the existing installation:

   ### RHEL 8, 9

   ```bash
   gpsync -f all_hosts edb-whpg<major_version>-live-query-plan-*.rpm =:/tmp
   gpssh -f all_hosts -u gpadmin -e "sudo dnf install -y /tmp/edb-whpg<major_version>-live-query-plan-*.rpm"
   ```

   ### RHEL 7

   ```bash
   gpsync -f all_hosts edb-whpg<major_version>-live-query-plan-*.rpm =:/tmp
   gpssh -f all_hosts -u gpadmin -e "sudo yum install -y /tmp/edb-whpg<major_version>-live-query-plan-*.rpm"
   ```

3. Restart WarehousePG. The restart is required:

   ```bash
   gpstop -raf
   ```

4. Update the extension in the database that `WHPG_DATABASE` in `/etc/edb/wem/wem.conf` names, and in the database that `whpg_live_query_plan.sample_database` names (`postgres` by default). Repeat in any other database where you created it:

   ```sql
   ALTER EXTENSION whpg_live_query_plan UPDATE;
   ```

   The update drops and recreates the [live plan functions](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/#functions-and-view) and `whpg_live_query_plan_view`. If you created your own views on top of them, the update fails and names the view that blocks it. Drop that view, run the update again, and re-create the view afterward.

5. Check the version:

   ```sql
   SELECT extversion FROM pg_extension WHERE extname = 'whpg_live_query_plan';
   ```

   The version is `1.1` or later.

See the [extension release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/whpg-live-query-plan/release_notes/) for the full list of upgrade considerations.

## Next steps

Your upgrade is complete. See [Getting started with WEM](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/get-started/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
