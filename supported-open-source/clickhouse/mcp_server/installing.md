---
title: Installing the MCP Server
description: Install and configure edb-clickhouse-mcp as an RPM package, a DEB package, or a container image.
product: EDB Postgres AI for ClickHouse® MCP Server
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/
lastModified: 2026-12-07T17:08:06Z
---

# Installing the MCP Server

Install `edb-clickhouse-mcp` as an RPM package, a DEB package, or a container image. Install it on whichever machine you want the MCP server to run on, as long as it can reach your ClickHouse® node over the network. `edb-clickhouse-mcp` connects to a single ClickHouse endpoint, not a cluster as a whole, as described in [Configuration parameters](#configuration-parameters).

## Installing the RPM or DEB package

The RPM package requires a RHEL-compatible Linux host, and the DEB package requires a Debian 13 host.

1. Set up the EDB repository and install the package, using the same `clickhouse` subscription plan as the ClickHouse server and client packages:

   ### Rocky Linux

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
   sudo dnf install -y edb-clickhouse-mcp
   ```

   ### Debian

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.deb.sh" | sudo -E bash
   sudo apt-get install -y edb-clickhouse-mcp
   ```

   Replace `<your-token>` with the token you received when you registered for the EDB subscription. This command installs a self-contained virtual environment under `/opt/edb/clickhouse-mcp`, with `edb-clickhouse-mcp` as the only command added to `PATH`, and connection settings in `/etc/edb-clickhouse-mcp/mcp.env`.

2. Point it at your ClickHouse node. Edit `/etc/edb-clickhouse-mcp/mcp.env` and set at least `CLICKHOUSE_HOST`, `CLICKHOUSE_USER`, and `CLICKHOUSE_PASSWORD`, described in [Configuration parameters](#configuration-parameters).

## Installing the container image

This image runs on macOS, Windows, or Linux, through Docker or Podman.

1. Log in to the EDB container registry and pull the image, using the same `clickhouse` repository as the ClickHouse server image:

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   echo "$EDB_SUBSCRIPTION_TOKEN" | docker login docker.enterprisedb.com \
     --username clickhouse \
     --password-stdin
   docker pull docker.enterprisedb.com/clickhouse/edb-clickhouse-mcp:latest
   ```

   Replace `<your-token>` with the token you received when you registered for the EDB subscription.

2. Run it:

   ```bash
   docker run --rm -i \
     -e CLICKHOUSE_HOST=<clickhouse-host> \
     -e CLICKHOUSE_USER=<clickhouse-user> \
     -e CLICKHOUSE_PASSWORD=<clickhouse-password> \
     docker.enterprisedb.com/clickhouse/edb-clickhouse-mcp:latest
   ```

   Where `<clickhouse-host>`, `<clickhouse-user>`, and `<clickhouse-password>` are your ClickHouse connection details, described in [Configuration parameters](#configuration-parameters).

## Configuration parameters

These parameters configure the connection to your ClickHouse server, set either in `/etc/edb-clickhouse-mcp/mcp.env` for the RPM or DEB package, or passed directly to the container:

| Variable                        | Required | Description                                                                                                                                                                      |
| ------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLICKHOUSE_HOST`               | Yes      | Hostname of your ClickHouse server.                                                                                                                                              |
| `CLICKHOUSE_USER`               | Yes      | Username for authentication. Grant this user only the privileges the agent needs, and avoid a default or administrative user.                                                    |
| `CLICKHOUSE_PASSWORD`           | Yes      | Password for authentication.                                                                                                                                                     |
| `CLICKHOUSE_PORT`               | No       | Defaults to `8443` when `CLICKHOUSE_SECURE` is `true`, `8123` otherwise.                                                                                                         |
| `CLICKHOUSE_DATABASE`           | No       | Default database to connect to.                                                                                                                                                  |
| `CLICKHOUSE_SECURE`             | No       | Enables HTTPS. Defaults to `true`.                                                                                                                                               |
| `CLICKHOUSE_ROLE`               | No       | Role to use for authentication, if your user requires one.                                                                                                                       |
| `CLICKHOUSE_ALLOW_WRITE_ACCESS` | No       | Allows structure and data changes (DDL and DML statements). Defaults to `false`, so queries are read-only.                                                                       |
| `CLICKHOUSE_ALLOW_DROP`         | No       | Allows destructive operations (`DROP TABLE`, `DROP DATABASE`, `DROP VIEW`, `DROP DICTIONARY`, `TRUNCATE TABLE`), on top of `CLICKHOUSE_ALLOW_WRITE_ACCESS`. Defaults to `false`. |

Secret values, such as `CLICKHOUSE_PASSWORD`, and common `key=value` secret patterns are redacted from every tool's output and error messages before they reach the client or the logs.

> **Note: Connecting to a cluster node**
>
> `edb-clickhouse-mcp` connects to one ClickHouse endpoint, set by `CLICKHOUSE_HOST`. On a multi-node cluster, `edb_cluster_health` and the other EDB diagnostic tools report on that node only, not the whole cluster.

> **Note: Applying configuration changes**
>
> Restart `edb-clickhouse-mcp` after changing any of these variables, or any of the diagnostic tool settings in [Tuning the diagnostic tools](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/connecting_ai_agents/#tuning-the-diagnostic-tools), since it only reads them at startup. For the RPM or DEB package, run `sudo systemctl restart edb-clickhouse-mcp`. For the container, the client launches a fresh container each time it connects, so edit the environment variables in your AI client's own configuration file and restart the client to apply them.

## Next steps

- [Connecting AI agents with MCP](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/connecting_ai_agents/): configure your AI client to use `edb-clickhouse-mcp`.
- [Installing the ClickHouse server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/) or [creating a cluster with the Kubernetes operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/): set up the ClickHouse server the MCP server connects to.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
