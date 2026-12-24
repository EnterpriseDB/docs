---
title: Enterprise Manager architecture
description: The components of Enterprise Manager for ClickHouse (CHEM) and how they communicate with your ClickHouse servers.
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/overview/architecture/
lastModified: 2026-12-16T11:16:45Z
---

# Enterprise Manager architecture

Enterprise Manager for ClickHouse® (CHEM) installs as a single package on a dedicated host. The package includes the CHEM service and the components that support it. CHEM doesn't need any software on your ClickHouse hosts.

To [chart host CPU and memory usage](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics) on the dashboard, optionally install the host agent and the OpenTelemetry collector on each ClickHouse host that you monitor, and set up a metrics store on an external ClickHouse server, separate from the cluster that you monitor.

<div style="text-align: center; margin-bottom: 1.5rem;"><img src="https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/advocacy_docs/chem/images/architecture.svg" style="max-width: 80%; height: auto;" alt="The components of CHEM and how they communicate with the ClickHouse hosts and the optional external metrics store." /></div>

## Components

CHEM runs on its own host, separate from your ClickHouse hosts, and monitors the ClickHouse cluster that you already run. Optionally, host agents on the ClickHouse hosts and an external metrics store add [host CPU and memory usage](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics) to the dashboard.

### CHEM host

CHEM consists of the following components, which all run on the CHEM host:

- **CHEM service:** Runs the web console and the API. It connects to the monitored ClickHouse cluster and to the metrics store, and it evaluates alert rules.
- **Agent relay:** The endpoint where host agents connect to CHEM. It authenticates every connection with mutual TLS (mTLS) and passes the traffic to the Temporal server. It listens on port `8081` by default.
- **Temporal server:** The bundled Temporal server coordinates the work between CHEM and the host agents. It listens on `127.0.0.1` only, and host agents reach it through the agent relay.
- **Alertmanager:** The bundled Alertmanager routes alerts to your notification channels. It listens on `127.0.0.1` only.
- **SQLite database:** Keeps application data, such as users, sessions, the audit log, alert rules, and query history. CHEM creates the `/var/lib/edb/chem/chem.db` file on the CHEM host if it doesn't exist, so CHEM has no extra dependencies.

### ClickHouse servers

CHEM monitors and administers the ClickHouse servers that you already run, in either a single-server or a cluster deployment. CHEM connects to one of the servers over the native protocol and reads the `system` tables of every node in the cluster. You don't install anything on your ClickHouse servers for CHEM to monitor them.

To [collect host CPU and memory usage](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics), you can install the following components on the ClickHouse hosts:

- **Host agent (optional):** The host agent (`acp-host-agent`) is a service that runs on each ClickHouse host. On first connection, an agent registers itself with CHEM and waits in a pending state until an administrator approves it. After approval, CHEM uses the agent to set up and monitor the OpenTelemetry collector on the host.
- **OpenTelemetry collector (optional):** The collector (`edb-otelcol`) runs on each ClickHouse host next to the host agent. It gathers host metrics at regular intervals and sends them to the metrics store.

### Metrics store

The metrics store (optional) is a database on an external ClickHouse server, separate from the cluster that you monitor. The collectors send the host metrics to the store, and CHEM reads the data for the **Host CPU** and **Host Memory** charts from it. CHEM and the host agents need to reach the server.

## CHEM operational workflow

CHEM processes data across four phases:

1. **Collection:** On each ClickHouse host that runs the optional host agent, the OTel collector harvests host CPU and memory metrics.

2. **Export and routing:**
   - **Host metrics:** Each collector sends its metrics to the metrics store.
   - **Live data:** The CHEM service runs SQL directly against the ClickHouse server in `CLICKHOUSE_URL` to capture the current state of the cluster, such as running queries and replication status, independent of the metrics store.
   - **Host operations:** When CHEM sets up the collector on a host, it dispatches the request to the host agent through the agent relay and the Temporal server, which track the operation and retry it if the connection is interrupted.
   - **Alerts:** The CHEM service evaluates your alert rules against ClickHouse and pushes firing alerts to Alertmanager, which routes them to your notification channels.

3. **Storage:** The metrics store keeps host metrics, so the host CPU and memory history remains available even when a host is down. CHEM keeps its own application data in the SQLite database.

4. **Visualization:** CHEM assembles the operational picture from two sources:
   - **ClickHouse servers:** For the current state of the cluster, queries, access, and the **Server CPU** and **Server Memory** charts.
   - **Metrics store:** For the **Host CPU** and **Host Memory** charts. Without the host agent and the metrics store, these charts show no data and every other chart and page works.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
