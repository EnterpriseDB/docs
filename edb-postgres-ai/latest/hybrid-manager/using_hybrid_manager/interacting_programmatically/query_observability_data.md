---
title: Querying observability data with the ClickHouse SQL API
description: Run read-only SQL queries against the Hybrid Manager observability data store (metrics, logs, and Postgres query statistics) through the HM API, for diagnostics and troubleshooting.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/interacting_programmatically/query_observability_data/
lastModified: 2026-12-18T15:31:08-05:00
---

# Querying observability data with the ClickHouse SQL API

Hybrid Manager (HM) stores the metrics, logs, and Postgres query statistics it collects in ClickHouse. The HM API includes a pass-through endpoint that runs read-only SQL queries against that data. You can use it to inspect the data from scripts and tools without direct access to the ClickHouse service.

> **Important**
>
> **For diagnostic use only.** This API is intended for HM-owned components and for debugging and diagnostics. It isn't a stable or supported interface for building customer tools or integrations. EDB can change or remove the endpoint, and the tables and columns behind it, in any release without notice. If you script against it, be prepared to update your SQL.

## What the endpoint does

The endpoint accepts a single SQL `SELECT` statement and returns the result. HM enforces these constraints on every request:

- **Read-only.** Queries run with ClickHouse's read-only mode forced on. You can't insert, alter, drop, or change settings.
- **Fixed database.** Queries run against the `observability` database. You can't select a different one.
- **Fixed identity.** HM authenticates to ClickHouse on your behalf using its own service identity. You don't supply, and can't override, ClickHouse credentials.
- **Authorization by HM.** The request is authenticated and authorized by the HM API like any other call, using your [access key](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/interacting_programmatically/access_key/).

## Endpoints

| Scope        | Endpoint                                                            | Required permission |
| ------------ | ------------------------------------------------------------------- | ------------------- |
| Organization | `POST /api/v1/clickhouse_observability_query`                       | `manage:appliances` |
| Project      | `POST /api/v1/projects/{project_id}/clickhouse_observability_query` | `read:clusters`     |

- The **organization** endpoint can read the data of every project in the HM installation, as well as HM's own system components.
- The **project** endpoint is scoped to a single project, and returns only the rows that belong to that project.

Use the organization endpoint for platform-wide troubleshooting, and the project endpoint when you want to restrict a script to one project's data.

## Prerequisites

- An [access key](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/interacting_programmatically/access_key/) for a user that holds the permission listed for the endpoint. The `manage:appliances` permission required by the organization endpoint corresponds to the Organization Owner role. For automation, create the key for a [machine user](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/create_machine_user/) and revoke it when you no longer need it.
- The HM portal URL, for example `https://portal.example.com`.
- If the portal uses a certificate from a private certificate authority (CA), the CA certificate in PEM format, so your client can verify the connection.

## Sending a query

Send the SQL text as the raw body of a `POST` request, with your access key in the `x-access-key` header. Append `FORMAT JSON` to the statement to receive a structured result.

```shell
curl --request POST \
  --url "${HM_PORTAL_URL}/api/v1/clickhouse_observability_query" \
  --header "x-access-key: ${HM_API_KEY}" \
  --header "Accept-Encoding: identity" \
  --cacert "${HM_CA_BUNDLE}" \
  --data-binary "SELECT currentUser() AS user, currentDatabase() AS db, getSetting('readonly') AS readonly FORMAT JSON"
```

Where:

- `HM_PORTAL_URL` is the base URL of your HM portal.
- `HM_API_KEY` is your access key. Keep it in an environment variable, not in a script or source control.
- `HM_CA_BUNDLE` is the path to the CA certificate file. Omit `--cacert` if the portal certificate is publicly trusted.

Example response:

```json
{
  "meta": [
    { "name": "user", "type": "String" },
    { "name": "db", "type": "String" },
    { "name": "readonly", "type": "String" }
  ],
  "data": [
    { "user": "upm_query_admin", "db": "observability", "readonly": "1" }
  ],
  "rows": 1
}
```

To use the project endpoint, replace the path with `/api/v1/projects/${HM_PROJECT_ID}/clickhouse_observability_query`.

> **Note**
>
> Request bodies are plain SQL text, not JSON. Always filter on a time column and add a `LIMIT`. The tables hold very large numbers of rows, and unbounded queries are slow and can exceed memory limits.

## Responses and errors

| Response               | Meaning                                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `200`                  | The query ran. The body is the result in the requested format.                                                                    |
| `401`                  | The access key is missing, invalid, or expired.                                                                                   |
| `403`                  | The user the key belongs to doesn't hold the required permission for the endpoint.                                                |
| Other `4xx`, with text | ClickHouse rejected the statement, for example because of an unknown column or table, or a write attempt. Read the response body. |

When ClickHouse rejects a statement, the HM API returns the ClickHouse error message in the response body. Read the body rather than relying on the HTTP status code alone. A `404` response that contains a `DB::Exception` message indicates a problem with your SQL, not a missing endpoint.

## Data you can query

The `observability` database includes tables such as these. The structure can change between HM releases, so list the tables on your installation before relying on a name.

| Table                                  | Content                                                                      |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `otel_metrics_gauge`                   | Gauge metrics, such as memory, CPU load, and Postgres cluster metrics.       |
| `otel_metrics_sum`                     | Counter metrics, such as container CPU time.                                 |
| `otel_metrics_histogram`               | Histogram metrics.                                                           |
| `otel_metrics`                         | A view over all metric types, with `MetricType` and `Value` columns.         |
| `otel_logs`                            | Log records from HM components and database clusters.                        |
| `otel_traces`                          | Trace spans.                                                                 |
| `otel_query_stats`                     | One record for each Postgres statement execution, collected by `pg_stat_ch`. |
| `pg_stat_ch_query_metadata_v_distinct` | Maps a `query_id` to the database names, user names, and relations involved. |

To list the tables and their row counts:

```sql
SELECT name, total_rows
FROM system.tables
WHERE database = 'observability'
ORDER BY name
FORMAT JSON
```

### Metrics

Metric tables have a `MetricName`, a `TimeUnix` timestamp, a numeric `Value`, and `Attributes` and `ResourceAttributes` maps. The Kubernetes namespace and pod are in `ResourceAttributes['k8s.namespace.name']` and `ResourceAttributes['k8s.pod.name']`.

Metric names mix OpenTelemetry (dotted) and Prometheus (snake\_case) conventions, so find the name you want first:

```sql
SELECT DISTINCT MetricName
FROM observability.otel_metrics_gauge
WHERE TimeUnix > now() - INTERVAL 15 MINUTE
  AND MetricName LIKE 'cnpg_%'
ORDER BY MetricName
LIMIT 100
FORMAT JSON
```

### Logs

Filter `otel_logs` on `Timestamp`. The severity isn't reliably populated in `SeverityText`. Instead, match the log text itself, for example `Body LIKE '%level=error%'`, or use the level columns that HM derives for JSON logs.

```sql
SELECT Timestamp, Body
FROM observability.otel_logs
WHERE Timestamp > now() - INTERVAL 15 MINUTE
  AND Body LIKE '%level=error%'
ORDER BY Timestamp DESC
LIMIT 50
FORMAT JSON
```

### Postgres query statistics

`otel_query_stats` receives a record for each statement execution on clusters that run the [`pg_stat_ch`](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/) extension, which HM-managed clusters do by default. The statement text, timing, and resource use are held as string values in the `LogAttributes` map, so convert them before you aggregate. This is a high-volume table: always filter on `Timestamp` and aggregate.

This example lists the statements that used the most total time in the last 15 minutes:

```sql
SELECT
  LogAttributes['db.name']                           AS db,
  substring(LogAttributes['db.query.text'], 1, 80)   AS statement,
  count()                                            AS calls,
  round(avg(toFloat64OrZero(LogAttributes['duration_us'])) / 1000, 2) AS avg_ms,
  round(sum(toFloat64OrZero(LogAttributes['duration_us'])) / 1000000, 2) AS total_s
FROM observability.otel_query_stats
WHERE Timestamp > now() - INTERVAL 15 MINUTE
GROUP BY db, statement
ORDER BY total_s DESC
LIMIT 10
FORMAT JSON
```

Useful `LogAttributes` keys include `db.name`, `db.user`, `db.query.text` (normalized, with `$1` placeholders), `query_id`, `duration_us`, `cpu_user_time_us`, `cpu_sys_time_us`, `rows`, `shared_blks_hit`, `wal_bytes`, `err_message`, and `err_sqlstate`. The cluster that produced a record is identified in `ResourceAttributes`, for example `edb.project.id`.

## Security considerations

- Treat the access key as a secret. The organization endpoint can read the observability data of every project, including log content and normalized SQL statement text.
- Create keys with an expiry that suits the task, and revoke them when you finish.
- Because the endpoint can only run read-only queries against `observability`, it can't change your data or configuration. It does consume ClickHouse resources, so keep queries narrow and time-bounded.

## Related topics

- [Access key](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/interacting_programmatically/access_key/)
- [Using the HM API](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/interacting_programmatically/using_the_hm_api/)
- [Monitoring with Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/)
- [Add custom alert rules](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/custom_alert_rules/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
