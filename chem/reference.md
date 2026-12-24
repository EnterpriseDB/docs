---
title: Enterprise Manager reference
description: Reference information for Enterprise Manager for ClickHouse (CHEM), including the parameters that you can set in the configuration file.
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/reference/
lastModified: 2026-12-16T11:16:45Z
---

# Enterprise Manager reference

Enterprise Manager for ClickHouse® (CHEM) reads its configuration from `/etc/edb/chem/chem.conf`. The `chem` service loads this file as an environment file, so restart the service after you change it.

```bash
sudo systemctl restart chem
```

## Web console and connection

| Parameter          | Default                       | Description                                                                                                                                                                                                                                                                                                                                         |
| ------------------ | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CHEM_LISTEN_ADDR` | `:8080`                       | The address that the web console and API listen on. The default binds all interfaces on port 8080. `CHEM_ADDR` is accepted as a legacy alias.                                                                                                                                                                                                       |
| `CLICKHOUSE_URL`   | `clickhouse://localhost:9000` | The ClickHouse server that CHEM connects to, as a native protocol connection string in the form `clickhouse://<user>:<password>@<host>:9000`. Use port `9440` and add `?secure=true` for TLS. To monitor a cluster, see [Monitoring a multi-node cluster](https://www.enterprisedb.com/docs/chem/installing/chem/#monitoring-a-multi-node-cluster). |

## Sign-in and storage

| Parameter             | Default                     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CHEM_ADMIN_PASSWORD` | Generated at installation   | The initial password for the `admin` user. CHEM reads it only the first time the service starts, so changing it later has no effect. To change it, see [Changing the admin password](https://www.enterprisedb.com/docs/chem/installing/chem/#changing-the-admin-password).                                                                                                                                                                                                             |
| `CHEM_SECURE_COOKIES` | On                          | Sets the `Secure` flag on the session cookie. Set it to `0` only if you serve the web console over plain HTTP. Otherwise, sign-in fails without an error message. See [Sign-in fails without an error message](https://www.enterprisedb.com/docs/chem/troubleshooting/#sign-in-fails-without-an-error-message). To serve the console over HTTPS instead, see [Serving the console over HTTPS](https://www.enterprisedb.com/docs/chem/installing/chem/#serving-the-console-over-https). |
| `CHEM_SQLITE_PATH`    | `/var/lib/edb/chem/chem.db` | The path of the SQLite database that holds users, sessions, and the audit log. CHEM creates the file if it doesn't exist.                                                                                                                                                                                                                                                                                                                                                              |

## Query editor and alerting

| Parameter                              | Default | Description                                                                                                                                                                                                                      |
| -------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CHEM_QUERY_EDITOR_MAX_EXECUTION_TIME` | `25s`   | The ClickHouse `max_execution_time` that CHEM applies to statements that you run in the SQL editor. Set it to `0` to turn the limit off. See [Running queries](https://www.enterprisedb.com/docs/chem/queries/#running-queries). |
| `CHEM_QUERY_EDITOR_MAX_MEMORY_USAGE`   | Not set | The ClickHouse `max_memory_usage`, in bytes, that CHEM applies to statements that you run in the SQL editor. Set it to `0` to turn the limit off.                                                                                |
| `CHEM_ALERT_EVALUATOR_ENABLED`         | `true`  | Set it to `false` to stop CHEM from evaluating alert rules.                                                                                                                                                                      |
| `CHEM_ALERT_EVALUATION_INTERVAL`       | `15s`   | How often CHEM evaluates the enabled alert rules, for example `30s`. See [Setting how CHEM evaluates rules](https://www.enterprisedb.com/docs/chem/alerts/#setting-how-chem-evaluates-rules).                                    |

## Host agents

| Parameter                | Default                | Description                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CHEM_AGENT_PORT`        | The listen port plus 1 | The TCP port where host agents connect to CHEM. The default is `8081` when CHEM listens on `8080`. See [Network ports](https://www.enterprisedb.com/docs/chem/overview/compatibility/#network-ports).                                                                                                                                                                          |
| `CHEM_AGENT_JOIN_SECRET` | Not set                | A shared secret that approves host agents automatically. Host agents whose `/etc/edb/acp-host-agent/join-token` file contains this value skip manual approval. Remove or rotate the secret after you install your host agents. See [Approving host agents automatically](https://www.enterprisedb.com/docs/chem/installing/host_metrics/#approving-host-agents-automatically). |

## Metrics store

The metrics store is the ClickHouse database where the host agents insert telemetry and where CHEM reads history. If you don't set `CHEM_METRICS_CLICKHOUSE_URL`, CHEM shows live views only. See [Enabling host metrics](https://www.enterprisedb.com/docs/chem/installing/host_metrics/).

| Parameter                       | Default                  | Description                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CHEM_METRICS_CLICKHOUSE_URL`   | Not set                  | The metrics store connection string, for example `clickhouse://chem_store:<password>@<store-host>:9440?secure=true`. Percent-encode special characters in the password. CHEM sends this connection string to the host agents. To set up the user and its privileges, see [Setting up the metrics store](https://www.enterprisedb.com/docs/chem/installing/host_metrics/#setting-up-the-metrics-store). |
| `CHEM_OTEL_COLLECTION_INTERVAL` | `60s`                    | How often the OpenTelemetry collector on each host agent collects host metrics, for example `30s` or `5m`. CHEM sends this value to the agents when it sets up the collector. See [Viewing host metrics](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics).                                                                                                                 |
| `CHEM_METRICS_CLICKHOUSE_DB`    | `acp_chem_observability` | The database in the metrics store that holds the telemetry. CHEM refuses the WEM database, `acp_observability`. Use one CHEM per store database.                                                                                                                                                                                                                                                       |

## Alertmanager

CHEM runs its own Alertmanager on `127.0.0.1`, using `/var/lib/edb/chem/alertmanager.yml`. The port starts at `9093` and moves to the next free port. To add notification receivers, edit that file and restart CHEM. See [Configuring notifications](https://www.enterprisedb.com/docs/chem/alerts/#configuring-notifications).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
