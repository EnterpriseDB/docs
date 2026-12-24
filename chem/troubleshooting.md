---
title: Troubleshooting common issues
description: Solutions for sign-in, connection, and host agent issues in Enterprise Manager for ClickHouse (CHEM).
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/troubleshooting/
lastModified: 2026-12-16T11:16:45Z
---

# Troubleshooting common issues

Resolve errors that you meet in the console or the host agent log of Enterprise Manager for ClickHouse® (CHEM). Contact your system administrator if the resolution needs infrastructure changes.

## Checking the logs

For service-level events, such as startup failures and restarts, run the following on the CHEM host:

```bash
sudo journalctl -u chem -n 50 --no-pager
```

For application-level events, read the CHEM log:

```bash
sudo tail -f /var/log/edb/chem/chem.log
```

On a ClickHouse host, read the host agent log:

```bash
sudo tail -f /var/log/edb/acp-host-agent/acp-host-agent.log
```

## Sign-in

### Sign-in fails without an error message

CHEM sets the `Secure` flag on the session cookie by default, and browsers drop `Secure` cookies over plain HTTP. If you serve the web console over plain HTTP, set `CHEM_SECURE_COOKIES=0` in `/etc/edb/chem/chem.conf` and restart CHEM. To serve the console over HTTPS instead, see [Serving the console over HTTPS](https://www.enterprisedb.com/docs/chem/installing/chem/#serving-the-console-over-https).

### You can't sign in because you lost the admin password

Run `sudo /usr/edb/chem/bin/chem reset-password` on the CHEM host, and paste the token on the sign-in page after you select **Forgot Password?**. See [Changing the admin password](https://www.enterprisedb.com/docs/chem/installing/chem/#changing-the-admin-password).

## ClickHouse connection

### The console shows "Authentication failed"

ClickHouse rejected the credentials in `CLICKHOUSE_URL`. Pages that query ClickHouse fail, and CHEM doesn't evaluate alert rules until the connection recovers. Set the user and password in the URL, in the form `clickhouse://<user>:<password>@<host>:9000`, and restart CHEM. If the password has special characters, percent-encode them.

### The cluster list shows only the default cluster

CHEM lists the clusters that the server in `CLICKHOUSE_URL` defines in `system.clusters`. Define your cluster in the `remote_servers` section of the ClickHouse® configuration.

### Selecting a cluster shows "Authentication failed" from another node

Pages show an `Authentication failed` error that names a node other than the one in `CLICKHOUSE_URL`, but the `default` cluster works. The nodes of the cluster can't authenticate to each other, because the cluster definition in `remote_servers` has no credentials and the user has a password. Add `<user>` and `<password>` to each `<replica>` in the cluster definition. See [Monitoring a multi-node cluster](https://www.enterprisedb.com/docs/chem/installing/chem/#monitoring-a-multi-node-cluster).

## Host agents and host metrics

### A host agent can't register

If the host agent log shows `host is not part of any known ClickHouse cluster or Keeper ensemble`, CHEM can't match the host to a node. CHEM matches the IP addresses of the agent against `host_address` and its hostname against `host_name` in `system.clusters`, and it matches Keeper members from the Keeper configuration. Define the host in a cluster by its real name and address, and not as `localhost`.

### A host agent can't reach CHEM

Check that the host can reach the agent relay port on the CHEM host, which is `8081` by default. A timeout usually means a firewall or a security group blocks the port. See [Enabling host metrics](https://www.enterprisedb.com/docs/chem/installing/host_metrics/).

### Host charts show "Metrics store not configured"

Set `CHEM_METRICS_CLICKHOUSE_URL` in `chem.conf` and restart CHEM. See [Setting up the metrics store](https://www.enterprisedb.com/docs/chem/installing/host_metrics/#setting-up-the-metrics-store). If the store is configured and the host charts stay empty, check the log of CHEM for privilege errors on the store database.

### Host charts show "No host metrics"

The store has no data for the cluster yet. Open **Management** > **Host Agents** and check that the hosts of the cluster run an approved agent whose telemetry is running. See [Managing host agents](https://www.enterprisedb.com/docs/chem/system-access/#managing-host-agents).

### Host charts show that the metrics store is unreachable

CHEM can't read the store. Check that the address in `CHEM_METRICS_CLICKHOUSE_URL` is reachable from the CHEM host. The host charts return once the store answers.

### The log shows "Not enough hosts to serve the request"

The bundled Temporal server logs this error for a few seconds after CHEM starts. It clears when the service finishes starting. If it continues, collect the log and contact support.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
