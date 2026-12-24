---
title: Starting, stopping, and checking WEM services
description: Start, stop, restart, and check the status of WarehousePG Enterprise Manager and the services it depends on.
product: WarehousePG Enterprise Manager
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/managing-services/
lastModified: 2026-12-16T12:03:17Z
---

# Starting, stopping, and checking WEM services

WarehousePG Enterprise Manager (WEM) runs as several services on different hosts. Use these commands to start, stop, restart, and check each one.

| Service                                                                                                                                                              | Runs on                                                           | Command                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [WEM](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/wem/)                                                                       | The WEM host                                                      | `sudo systemctl <action> wem`                                                                 |
| [ClickHouse®](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/observability-stack/#installing-clickhouse)                         | The ClickHouse host                                               | `sudo systemctl <action> clickhouse-server`                                                   |
| [Gateway collector](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/collector/)                                                   | The standby coordinator by default, or the dedicated gateway host | `sudo systemctl <action> edb-otelcol`                                                         |
| [Host agent](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/host-agent/)                                                         | Every cluster node                                                | `sudo systemctl <action> acp-host-agent`                                                      |
| [OTel Collector](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/host-agent/)                                                     | Every cluster node                                                | `sudo systemctl <action> edb-otelcol`                                                         |
| [Application state database](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/observability-stack/#installing-postgresql-optional) | The PostgreSQL host                                               | See the [PostgreSQL documentation](https://www.postgresql.org/docs/current/server-start.html) |

`<action>` is `start`, `stop`, `restart`, or `status`.

## Start and stop order

Start the services in this order, so that each one finds the services it depends on already running:

1. The application state database, ClickHouse, and the gateway collector, if you installed a dedicated one.
2. WEM.
3. The host agents and OTel Collectors on every cluster node.

Stop them in the reverse order.

## Starting and stopping services

On the WEM host, start, stop, or restart WEM:

```bash
sudo systemctl start wem
sudo systemctl stop wem
sudo systemctl restart wem
```

> **Note**
>
> Every `systemctl restart wem` rotates `wem.log` to a timestamped copy and starts a fresh file. Restart any `tail -f` you left running.

On the coordinator, run the same actions for the host agents and OTel Collectors on every cluster node. `all_hosts` is a file that lists all hosts in the WarehousePG cluster:

```bash
gpssh -f all_hosts -u gpadmin -e "sudo systemctl restart acp-host-agent"
gpssh -f all_hosts -u gpadmin -e "sudo systemctl restart edb-otelcol"
```

On the ClickHouse host:

```bash
sudo systemctl start clickhouse-server
sudo systemctl stop clickhouse-server
sudo systemctl restart clickhouse-server
```

If you installed a [dedicated gateway collector](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/collector/), run `sudo systemctl <action> edb-otelcol` on that host.

## Checking service status

Check each service where it runs:

```bash
# WEM host
sudo systemctl status wem

# ClickHouse host
sudo systemctl status clickhouse-server

# Gateway collector host
sudo systemctl status edb-otelcol
```

Check the host agents and OTel Collectors on every cluster node at once:

```bash
gpssh -f all_hosts -u gpadmin -e "sudo systemctl is-active acp-host-agent"
gpssh -f all_hosts -u gpadmin -e "sudo systemctl is-active edb-otelcol"
```

Every node returns `active`. To find out why a service isn't, see [Performing system diagnostics](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/troubleshooting/#performing-system-diagnostics).

To upgrade the services, see [Upgrading WEM](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/installing/upgrading/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
