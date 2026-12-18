---
title: Enabling host metrics
description: Install the host agent and its OpenTelemetry collector on ClickHouse hosts, approve it in CHEM, and set up the metrics store to chart host CPU and memory usage.
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/installing/host_metrics/
lastModified: 2026-12-16T11:16:45Z
---

# Enabling host metrics

Enable the [**Host CPU** and **Host Memory** charts](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics) on the Enterprise Manager for ClickHouse (CHEM) dashboard. Host metrics need three optional components, which you set up in this order:

- **Host agent:** [Install it](#installing-the-host-agent-and-the-opentelemetry-collector) on each host that runs ClickHouse® server, ClickHouse Keeper, or both, and approve it in CHEM.
- **OpenTelemetry collector:** It [installs with the host agent](#installing-the-host-agent-and-the-opentelemetry-collector) and collects CPU and memory metrics on the host.
- **Metrics store:** A database on an external ClickHouse server that [receives the metrics](#setting-up-the-metrics-store). CHEM reads it for the charts.

> **Note**
>
> The host agent works only on hosts with `systemd`, which are virtual machines and bare metal hosts. It doesn't support ClickHouse running in containers, so the host CPU and memory charts aren't available for those deployments. See [Compatibility](https://www.enterprisedb.com/docs/chem/overview/compatibility/#host-agent-compatibility).

## Prerequisites

- An [EDB subscription token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/) to download the package.
- A running [CHEM installation](https://www.enterprisedb.com/docs/chem/installing/chem/) that monitors a [ClickHouse server or cluster](https://www.enterprisedb.com/docs/chem/overview/compatibility/#clickhouse-compatibility). Containers aren't supported for host metrics.
- A ClickHouse server for the metrics store, separate from the cluster that you monitor. See [Setting up the metrics store](#setting-up-the-metrics-store).
- Network access from each ClickHouse host to the agent relay port on the CHEM host. See [Network ports](https://www.enterprisedb.com/docs/chem/overview/compatibility/#network-ports).
- A cluster defined in the `remote_servers` section of the ClickHouse configuration, which lists each host by its fully qualified name. See [Monitoring a multi-node cluster](https://www.enterprisedb.com/docs/chem/installing/chem/#monitoring-a-multi-node-cluster). Don't use the built-in `default` cluster, which lists its host as `localhost`.

## Installing the host agent and the OpenTelemetry collector

Complete these steps on each ClickHouse host that you want to monitor.

1. Set up the EDB repository and install the host agent package (`edb-acp-host-agent`) version 1.3.0 or later, which also installs the OpenTelemetry collector (`edb-otelcol`) as a dependency:

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
   sudo dnf install -y edb-acp-host-agent
   ```

2. In `/etc/edb/acp-host-agent/chem.conf`, uncomment `CHEM_CONNECT_ADDRESS` and set it to the hostname or IP address of the CHEM host and the agent relay port, in the form `<chem-host>:8081`. If you use a hostname, it must resolve from the ClickHouse host.

3. Enable and start the host agent service:

   ```bash
   sudo systemctl enable --now acp-host-agent
   ```

4. Check the host agent log for a message that the agent is waiting for approval:

   ```bash
   sudo cat /var/log/edb/acp-host-agent/acp-host-agent.log
   ```

   > **Tip**
   >
   > To skip manual approval, set up a shared secret. See [Approving host agents automatically](#approving-host-agents-automatically).

5. Open CHEM in a browser, sign in as an administrator, and go to **Management** > **Host Agents**. The agent appears with the status **Pending**. Compare the **Verification Token** with the join token on the host to confirm that you're approving the agent that you expect:

   ```bash
   sudo cat /etc/edb/acp-host-agent/join-token
   ```

   If the tokens match, select the agent, and then select **Actions** > **Approve selected**.

6. After you approve the agent, it picks up its TLS material and starts its worker within moments. Check the host agent log on the host:

   ```bash
   sudo tail -10 /var/log/edb/acp-host-agent/acp-host-agent.log
   ```

   Expected output includes:

   ```
   INFO post-approval re-registration fetched topology count=0 clickhouse_nodes=1
   INFO edb-otelcol found on this host; registered otel.service.* handlers
   INFO handlers registered task_kinds=[...]
   INFO connecting to Temporal connect_address=... task_queues=chem-node-1-tasks
   INFO worker running task_queue=chem-node-1-tasks
   ```

> **Important**
>
> CHEM keeps the certificate authority that signs the agent certificates in `/var/lib/edb/chem/agent-certs/`. Back up this directory, because if you lose it, every agent must enroll again.
>
> CHEM can't detect that you replaced the cluster that it monitors. If you change `CLICKHOUSE_URL` to a different cluster, revoke the old host agents. If the new cluster reuses the same cluster name, shard, and replica positions on different hosts, tasks for those nodes can reach the old agents.

### Approving host agents automatically

To skip manual approval, for example when you install many hosts, give CHEM and each host agent a shared secret. After you set `CHEM_CONNECT_ADDRESS`, complete the following steps instead of starting and approving the agent manually:

1. On the CHEM host, set `CHEM_AGENT_JOIN_SECRET` in `/etc/edb/chem/chem.conf` to a secret. For example, generate one with:

   ```bash
   openssl rand -hex 32
   ```

2. Restart CHEM:

   ```bash
   sudo systemctl restart chem
   ```

3. On each ClickHouse host, write the same value to `/etc/edb/acp-host-agent/join-token`.

4. Enable and start the host agent service on each ClickHouse host. The agent registers and CHEM approves it automatically:

   ```bash
   sudo systemctl enable --now acp-host-agent
   ```

   If the host agent is already running, restart it so that it reads the token:

   ```bash
   sudo systemctl restart acp-host-agent
   ```

5. When the rollout is done, remove or rotate the secret in `chem.conf`.

## Setting up the metrics store

After you approve the agent, it sends host metrics to the metrics store, a ClickHouse server that you choose. Until you set the store, CHEM shows live views only, and the **Host CPU** and **Host Memory** charts display the message **Metrics store not configured**.

The host agent gets the connection string from CHEM and inserts telemetry through it, so use a dedicated user and not an administrator account.

1. On the ClickHouse server that hosts the metrics store, create a user and grant it access to the metrics database. CHEM creates the database, which is named `acp_chem_observability` by default:

   ```sql
   CREATE USER chem_store IDENTIFIED BY '<password>';
   GRANT CREATE DATABASE, SELECT, INSERT, ALTER, CREATE TABLE, CREATE VIEW, DROP TABLE, DROP VIEW
       ON acp_chem_observability.* TO chem_store;
   ```

2. On the CHEM host, set `CHEM_METRICS_CLICKHOUSE_URL` in `/etc/edb/chem/chem.conf` to the connection string for that user. The address must be reachable from the CHEM host and from every host agent. Percent-encode special characters in the password:

   ```ini
   CHEM_METRICS_CLICKHOUSE_URL=clickhouse://chem_store:<password>@<store-host>:9000
   ```

3. Restart CHEM:

   ```bash
   sudo systemctl restart chem
   ```

4. Open the **Dashboard** and check the **Host CPU** and **Host Memory** charts. They show data after the first collection interval, which is 60 seconds by default, and the **Metrics store not configured** banner disappears.

The store keeps metrics for 30 days and logs for 14 days. For all of the metrics store parameters, see [Configuration parameters](https://www.enterprisedb.com/docs/chem/reference/#metrics-store).

## Next steps

Your installation is complete. See [Getting started with CHEM](https://www.enterprisedb.com/docs/chem/get-started/), or [Viewing host metrics](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics) to review the host CPU and memory charts.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
