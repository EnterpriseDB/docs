---
title: OTel Collector configuration reference
description: Reference for the OTel Collector configuration file that WEM generates on every WarehousePG node, including which values come from WEM parameters and which you can override.
product: WarehousePG Enterprise Manager
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/otel-collector-config/
lastModified: 2026-12-16T12:03:17Z
---

# OTel Collector configuration reference

WEM generates `/etc/edb/otelcol/config.yaml` on every WarehousePG (WHPG) cluster node. Don't edit this file directly, because WEM overwrites your changes. See [Changing OTel Collector settings](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/configuring/#changing-otel-collector-settings) for how to change a value.

The abbreviated example shows the file on a coordinator node that sends to an external gateway. Comments mark the values that WEM sets and the values you can override. Segment and standby nodes have no `sql_query/whpg` receiver, and gateway nodes also have `clickhouse` and `prometheus` exporters.

```yaml
# config.yaml - rendered by otel-helper. Do not edit manually.
# Host: <hostname>  Role: coordinator

extensions:
  file_storage:
    directory: /var/lib/edb/otelcol/checkpoint
    # ...
  health_check:
    endpoint: "127.0.0.1:13133"

receivers:
  host_metrics:
    collection_interval: 30s      # Set by WEM: Collection Interval setting
    scrapers:
      # ...

  sql_query/whpg:                  # Coordinator only
    driver: postgres
    # Set by WEM: WHPG_* connection parameters
    datasource: "host=127.0.0.1 port=5432 user=gpadmin dbname=<database> sslmode=prefer password='<password>'"
    collection_interval: 30s      # Set by WEM: Database Metrics Interval
    timeout: 30s                  # Set by WEM: Database Query Timeout
    queries: ${file:/etc/edb/otelcol/whpg_db_metrics.yaml}

  file_log:
    include:
      - /data/coordinator/gpseg-1/log/gpdb-*.csv   # Set by WEM, discovered from the cluster
    start_at: beginning           # Can override
    exclude_older_than: 48h       # Set by WEM: Skip Log Files Older Than
    storage: file_storage
    # poll_interval is not set by default. Can override.
    operators:
      # Log parsing operators
      # ...

processors:
  memory_limiter:
    # ...
  batch:
    send_batch_size: 1024         # Can override
    send_batch_max_size: 2048     # Can override
    timeout: 10s                  # Can override
  resource_detection:
    # ...
  attributes/whpg:
    actions:
      - key: whpg_host
        value: "<hostname>"       # Set by WEM, discovered from the cluster
        action: upsert
      - key: cluster_identity
        value: "<cluster ID>"   # Set by WEM: cluster ID
        action: upsert

exporters:
  otlp_grpc/gateway:
    endpoint: "<gateway-host>:4317"   # Set by WEM: OTEL_GATEWAY_ENDPOINT
    # ...

service:
  pipelines:
    metrics:
      receivers: [host_metrics, sql_query/whpg]
      processors: [memory_limiter, resource_detection, attributes/whpg, batch]
      exporters: [otlp_grpc/gateway]
    logs:
      receivers: [file_log]
      processors: [memory_limiter, transform/restore_newlines, resource_detection, attributes/whpg, batch]
      exporters: [otlp_grpc/gateway]
```

## WEM-managed OTel settings

WEM writes these parameters to the key shown in `/etc/edb/otelcol/config.yaml`, on the nodes listed. Change them in the WEM console or in `wem.conf`.

| WEM parameter                                                                                                                                              | Type      | Nodes       | Key in `/etc/edb/otelcol/config.yaml`                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------- | ------------------------------------------------------- |
| [`OTEL_GATEWAY_ENDPOINT`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#otel-collector)                 | Startup   | All         | `exporters.otlp_grpc/gateway.endpoint`                  |
| [**Collection Interval** setting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#runtime-settings)       | Runtime   | All         | `receivers.host_metrics.collection_interval`            |
| [`OTEL_PROMETHEUS_SCRAPE_ENDPOINT`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#otel-collector)       | Startup   | Gateway     | `exporters.prometheus.endpoint`                         |
| [`CLICKHOUSE_URL`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#clickhouse)                            | Startup   | Gateway     | `exporters.clickhouse.endpoint`                         |
| [`CLICKHOUSE_DB`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#clickhouse)                             | Startup   | Gateway     | `exporters.clickhouse.database`                         |
| [`WHPG_*`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#target-cluster)                                | Startup   | Coordinator | `receivers.sql_query/whpg.datasource`                   |
| [Cluster ID](#cluster-id)                                                                                                                                  | Generated | All         | `processors.attributes/whpg`, action `cluster_identity` |
| [**Skip Log Files Older Than** setting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#runtime-settings) | Runtime   | All         | `receivers.file_log.exclude_older_than`                 |
| [**Database Metrics Interval** setting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#runtime-settings) | Runtime   | Coordinator | `receivers.sql_query/whpg.collection_interval`          |
| [**Database Query Timeout** setting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#runtime-settings)    | Runtime   | Coordinator | `receivers.sql_query/whpg.timeout`                      |

### Cluster ID

The cluster ID labels the metrics and logs of the cluster in ClickHouse. The collectors add it to every metric and log as the `cluster_identity` attribute. WEM creates it, and you can't change it. To see it, go to **Management** > **Settings**, and find **Cluster ID** under **Startup Settings** > **OpenTelemetry Collector**.

The ID has the form `<name>-<system identifier>`, for example `brave-otter-7712355191882887397`. WEM generates the name once, or reuses the cluster name when you upgrade a WarehousePG 7 installation that has one. The system identifier comes from the cluster.

The ID doesn't change when you change **Cluster Name** under **Management** > **Settings** > **Runtime Settings** > **Cluster Identity**, restart WEM, fail over a mirror, or promote a disaster recovery cluster. It changes when WEM connects to a different cluster, when you re-initialize the cluster or upgrade it from WarehousePG 6 to 7, and when you restore the WEM database from a backup taken before WEM 1.7. Metrics and logs collected after the change carry the new ID, and the earlier ones keep the old ID.

## Plan history settings

When [**Plan History**](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/configuration/#runtime-settings) is on, WEM adds a receiver, two pipelines, and an exporter for historical query plans to the coordinator and the standby coordinator. The [live query plan extension](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/) sends its exported records to the receiver. WEM sets all of these, so you don't change them. Segments get none of them.

| Key                                                            | Value            | Description                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `receivers.otlp/whpg-lqp.protocols.http.endpoint`              | `127.0.0.1:4319` | Where the receiver listens for the extension's records. It accepts local connections only. Use this address, as `http://127.0.0.1:4319`, for the extension's [`otlp_endpoint`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/live-query-plan-extension/#extension-parameters) parameter. |
| `receivers.otlp/whpg-lqp.protocols.http.max_request_body_size` | `33554432`       | Largest record the receiver accepts, in bytes (32 MiB).                                                                                                                                                                                                                                                                      |
| `service.pipelines.logs/whpg-lqp`                              |                  | Sends the records on. ClickHouse stores them in the `otel_logs_whpg_lqp` table.                                                                                                                                                                                                                                              |
| `service.pipelines.traces/whpg-lqp`                            |                  | Sends the spans on. ClickHouse stores them in the `otel_traces_whpg_lqp` table.                                                                                                                                                                                                                                              |
| `exporters.clickhouse/whpg-lqp`                                |                  | Writes both pipelines to ClickHouse.                                                                                                                                                                                                                                                                                         |

The coordinator and the standby coordinator are the gateway collectors, so each writes its records straight to ClickHouse. If ClickHouse is unreachable, the collector retries for 5 minutes and then drops the records.

See [Plan history tables](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/reference/metrics/#plan-history-tables) for the tables.

## Overridable OTel settings

The host agent's template sets every other value in the file. You can change these values with an override file. See [Overriding other collector settings](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/configuring/#overriding-other-collector-settings).

| Key                                    | Default     | Description                                                                                                                |
| -------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| `processors.batch.send_batch_size`     | `1024`      | Number of items that triggers sending a batch.                                                                             |
| `processors.batch.send_batch_max_size` | `2048`      | Maximum number of items in a batch.                                                                                        |
| `processors.batch.timeout`             | `10s`       | Maximum time the collector waits before sending a batch.                                                                   |
| `receivers.file_log.start_at`          | `beginning` | Where the collector starts reading WHPG log files. Set to `end` to skip log content that exists when the collector starts. |
| `receivers.file_log.poll_interval`     | Not set     | How often the collector checks log files for new content. When unset, the collector uses its own default.                  |

Larger batches can reduce CPU usage, but they can also need more memory, increase delivery latency, and lose more data if the collector crashes or restarts.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
