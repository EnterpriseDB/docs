---
title: Cluster logs
description: Learn about the various log files for a Hybrid Manager (HM) cluster.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/view_clusters/cluster-logs-tab/
lastModified: 2026-12-18T15:31:16-05:00
---

# Cluster logs

The **Logs** tab for a cluster in HM displays log entries from the cluster's pods. Use it to trace events, warnings, and errors while debugging. You can filter the entries by service, pod, time range, and the structured fields of each entry.

## What the tab displays by default

By default, the **Logs** tab displays Postgres logs only. If you're looking for entries that aren't there, change the **Service Name** menu:

- **Postgres** — Logs from the Postgres service. This option is the default.

- **Beacon Agent** — Logs from the [EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/), which collects monitoring data and pushes it to HM. Select this when you're investigating data collection problems, such as missing metrics or gaps in monitoring data, rather than database problems.

  For external self-managed clusters that run on hosts or virtual machines, the agent doesn't send its own logs to HM, so this option shows no entries. To check the agent's logs on these clusters, view the agent's output on the host where it runs.

  For external self-managed CloudNativePG (CNPG) clusters, this option shows the logs of the agent container that runs in each Postgres instance pod, once log collection is set up as described in [Availability](#availability).

To isolate Postgres logs, filter by service rather than by container. On CNPG-based clusters, the `postgres` container also carries instance-manager output, so filtering by container doesn't return the database's own logs alone.

When filtering by log field, **Severity** is the error severity reported by Postgres itself (`INFO`, `LOG`, `WARNING`, `ERROR`, `FATAL`, or `PANIC`), while **Level** is the log level recorded by the collector. Filter on **Severity** when you want the database's own assessment of an event.

## Filtering audit log entries

To show only audit entries, select **Filters > Audit Log**. An **Audit Log** tag appears in the filter box, and you can combine it with the other filters.

The filter shows entries whose logger is `edb_audit`, which EDB Postgres Advanced Server (EPAS) uses, or `pgaudit`, which PostgreSQL and EDB Postgres Extended Server (PGE) use. It matches on the logger, not on **Severity**, because `pgaudit` entries have the severity `LOG`. In the log table, audit entries show their logger, and `pgaudit` entries show the audited statement in the format `<class> <command>: <statement>`.

If audit logging isn't enabled on the cluster, the filter returns no entries. Whether audit logging is on by default depends on the database type:

| Database type   | Audit logging by default | Parameters to set                                                               |
| --------------- | ------------------------ | ------------------------------------------------------------------------------- |
| EPAS            | On                       | `edb_audit`, `edb_audit_statement`, `edb_audit_connect`, `edb_audit_disconnect` |
| PostgreSQL, PGE | Off                      | `pgaudit.log`                                                                   |

### EPAS

For EPAS clusters, HM turns on audit logging with these settings:

- `edb_audit = csv`
- `edb_audit_statement = 'ddl, error'`
- `edb_audit_connect = failed`

With these settings, the audit log records data definition language (DDL) statements, errors, and failed connections. It doesn't record `INSERT`, `UPDATE`, `DELETE`, or `SELECT` statements. HM doesn't set `edb_audit_disconnect`, so it keeps the EPAS default, `none`, and disconnections aren't audited.

To change what's recorded, change these parameters:

- `edb_audit` — The format of the audit log. HM sets it to `csv`.

- `edb_audit_statement` — A comma-separated list of the statement types to audit. Valid values are `none`, `ddl`, `dml`, `insert`, `update`, `delete`, `truncate`, `select`, `error`, `create`, `drop`, `alter`, `grant`, `revoke`, `rollback`, `set`, `copy`, and `all`.

- `edb_audit_connect` — Whether to audit connection attempts. Valid values are `none`, `failed`, and `all`.

- `edb_audit_disconnect` — Whether to audit disconnections. Valid values are `none` and `all`. The default is `none`.

Set these parameters on the **DB Configuration** tab. See [Database configuration parameters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/db-configuration/). Changes to these parameters don't require a restart. For details about the parameters, see [Audit logging configuration parameters](https://www.enterprisedb.com/docs/epas/latest/reference/database_administrator_reference/01_audit_logging_configuration_parameters/).

### PostgreSQL and PGE

For PostgreSQL and PGE clusters, audit logging is off by default. HM preloads the `pgaudit` extension, but `pgaudit.log` defaults to `none`, so no audit entries are written.

To turn on audit logging, set `pgaudit.log` to a comma-separated list of statement classes on the **DB Configuration** tab. See [Database configuration parameters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/db-configuration/). For example, set it to `ddl,role,write`. The valid classes are `read`, `write`, `function`, `role`, `ddl`, `misc`, `misc_set`, and `all`. To exclude a class, prefix it with `-`. HM saves the value to every node in the cluster and applies it without a restart.

The other `pgaudit` parameters, such as `pgaudit.log_catalog`, `pgaudit.log_parameter`, `pgaudit.log_relation`, `pgaudit.log_rows`, `pgaudit.log_statement_once`, and `pgaudit.role`, keep their default values.

### Audit logging in distributed high availability clusters

In a distributed high availability cluster, powered by [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/), each node writes its own audit entries, so the filter returns entries per node. What each node audits depends on the database type:

- For EPAS, a node audits a statement only where the statement ran. Replicated DDL isn't audited on the other nodes.

- For PostgreSQL and PGE with `pgaudit`, the pgd writer process audits replicated DDL and role statements again on the peer nodes. The same statement can appear on several nodes. Replicated data manipulation language (DML) isn't audited. The witness node records only replicated role statements.

### Things to know when you filter audit entries

Keep these points in mind when you filter audit entries:

- `edb_audit` entries use the fields `record.message`, `record.type`, and `record.command_tag`. `pgaudit` entries use the fields `record.audit.class`, `record.audit.command`, and `record.audit.statement`.

- The filter shows all `edb_audit` entries, including `ERROR` and `FATAL`, not only `AUDIT` entries. With the default EPAS settings, this includes `ERROR` entries from internal components, such as `beacon-runner` and `pg_exporter`.

- After you set `pgaudit.log`, HM automatically generates a few `CREATE EXTENSION pgaudit` entries in the audit log.

- If `pgaudit.log` includes `read`, the monitoring queries that HM runs generate many audit entries.

- You can't use the **Audit Log** filter to exclude audit entries from the results.

## Availability

Log collection isn't available for every cluster type:

- For HM-managed clusters, HM collects logs by default.

- For external self-managed clusters that run on hosts or virtual machines, log collection is turned off by default. The EDB Postgres AI agent collects Postgres logs only when log collection is enabled and the agent runs on the same host as the Postgres node it collects from. If this tab is empty for a self-managed cluster, check that `general.metrics.push.include_logs` is `true`, that `logs.disabled` is `false` for the relevant node, and that the node's `dsn` points to the local host. See [Fine-tuning monitoring data collection](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/configure_agent/fine_tune_monitoring/).

- For external self-managed CNPG clusters that run in your own Kubernetes cluster, the agent doesn't read Postgres log files itself, and `general.metrics.push.include_logs` doesn't apply. HM receives the cluster's logs only when the OpenTelemetry collector that's included in the agent's Helm chart is installed (`additionalCharts.opentelemetry-collector.install: true`). The collector forwards the logs of the Postgres instance pods labeled `k8s.enterprisedb.io/beacon: enabled`, including the agent container in each pod, so both the **Postgres** and **Beacon Agent** options show entries. See [Installing the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/monitoring_ext_k8s_clusters/mon_ext_k8s_clusters/).

- For external cloud service provider-managed databases, such as Amazon Relational Database Service (RDS), HM doesn't collect logs and this tab has no data. See [Metrics support scope](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/monitoring_console/support_scope/).

## Timestamps and retention

The tab displays timestamps in Coordinated Universal Time (UTC), not your local time zone. Account for this difference when you correlate entries with logs from other systems.

HM retains log entries for 30 days by default, so the time range you select can't reach further back than that. The tab refreshes every 10 seconds. See [Metrics refresh intervals](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/monitoring_console/metrics_latency/).

## Querying logs beyond this tab

HM collects logs into ClickHouse. For queries this tab can't express, such as searching across several clusters at once, use [Grafana's Explore option](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/monitoring_grafana/grafana_explore/) to query logs directly.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
