---
title: Observability reference
description: "Reference for AIDB's built-in OpenTelemetry tracing: the aidb_otel schema, who can read it, storage format, functions, background workers, and every attribute AIDB emits."
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/reference/observability/
lastModified: 2026-12-22T13:23:26+01:00
---

# Observability reference

AIDB emits OpenTelemetry (OTel) traces, logs, and metrics for its own function calls, background workers, and SQL query execution. AIDB records nothing by default. When you set `aidb.otel_client` to `database`, it stores the data in your own database, where a member of the `aidb_governance` role can query it or retrieve it for other tools. For the GUCs that turn this feature on and configure it, see [OpenTelemetry tracing](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#opentelemetry-tracing).

## Schemas

When `aidb.otel_client = 'database'`, AIDB writes traces, logs, and metrics into three tables in the `aidb_otel` schema:

- `aidb_otel.traces` — one row per span.
- `aidb_otel.logs` — one row per log record.
- `aidb_otel.metrics` — one row per batch of metric readings, such as a periodic collection of instrument values.

AIDB also keeps `aidb_otel.cleanup_log`, which records retention cleanups instead of telemetry. See [Auditing retention cleanups](#auditing-retention-cleanups).

A span describes an operation and its timing. AIDB stores log messages as separate OTel log records, not as events embedded inside spans. A log record can link to its span through the `trace_id` and `span_id` columns. Governance decisions are spans named `purpose_decision` in `aidb_otel.traces`.

This follows OpenTelemetry's recommendation to record new events as logs correlated with spans. The [Span Events API is being deprecated](https://opentelemetry.io/blog/2026/deprecating-span-events/); this doesn't remove span events from the OTel data model or invalidate existing data. Because AIDB doesn't use span events, the `events` array of every span in `payload_json` is empty. To see what happened during a span, query `aidb_otel.logs` by the same `trace_id` and `span_id`. For an example, see [Seeing what happened during a denied call](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/#seeing-what-happened-during-a-denied-call).

[EDB Agent Governance](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/) reads spans and log records directly from the database. It doesn't require an OTLP collector and doesn't display all AIDB telemetry. Export to an external monitoring system is configured separately through the [exporter worker](#exporting-traces-logs-and-metrics).

By default, AIDB grants read access to these tables to `aidb_governance`, not to `aidb_users`. Administrators can grant a separate login role read access to the tables it needs. For the dashboard, use the [dedicated viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role): membership in `aidb_governance` also permits retention cleanup and purpose management. To grant read access, see [Managing audit access with the aidb\_governance role](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#managing-audit-access-with-the-aidb_governance-role).

All three tables share a common set of columns, plus a few columns specific to each.

### Common columns

Every row in all three tables carries these columns:

| Column                   | Type        | Description                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                     | bigint      | Row identity.                                                                                                                                                                                                                                                                                                                                                                         |
| `recorded_at`            | timestamptz | When the row was written.                                                                                                                                                                                                                                                                                                                                                             |
| `payload_json`           | jsonb       | The item as an OTLP protojson `Export{Metrics,Logs,Trace}ServiceRequest`. Populated when `aidb.otel_client_storage_format` is `json` or `both`. Rows from [external senders](#receiving-telemetry-from-external-agents) keep the format they were sent in. A NUL character in a string or key becomes U+FFFD, because `jsonb` can't store it. `payload_binary` keeps the exact bytes. |
| `payload_binary`         | bytea       | The same item as raw OTLP protobuf wire bytes. Populated when `aidb.otel_client_storage_format` is `binary` or `both`.                                                                                                                                                                                                                                                                |
| `export_status`          | text        | `pending`, `exported`, or `failed`. Only meaningful when the [exporter worker](#exporting-traces-logs-and-metrics) is enabled — stays `pending` forever otherwise.                                                                                                                                                                                                                    |
| `export_attempts`        | integer     | Number of export attempts made so far.                                                                                                                                                                                                                                                                                                                                                |
| `next_export_attempt_at` | timestamptz | Earliest time the exporter retries this row. `NULL` once exported or permanently failed.                                                                                                                                                                                                                                                                                              |
| `export_claimed_until`   | timestamptz | Set by the exporter while it holds the row for a delivery, to when the claim lapses. `NULL` otherwise.                                                                                                                                                                                                                                                                                |
| `last_export_error`      | text        | Error message from the most recent failed export attempt.                                                                                                                                                                                                                                                                                                                             |
| `source`                 | text        | `internal` for telemetry emitted by AIDB itself; `external` for telemetry submitted by other callers.                                                                                                                                                                                                                                                                                 |
| `principal`              | text        | The database login (`session_user`) that wrote the row, for both internal and external telemetry. Behind a shared login or a connection pooler, the column names the login, not the person. The column is separate from the calling user recorded in a governance decision.                                                                                                           |

At least one of `payload_json`/`payload_binary` is always populated — see [Storage format](#configuring-storage-format).

Use `source` to distinguish AIDB's own decisions from decisions reported by external senders.

A span is stored once per writer: `aidb_otel.traces` is unique on `(trace_id, span_id, source, principal)`, so a span sent twice by the same writer is not duplicated.

### `aidb_otel.traces` — additional columns

Each row is exactly one span. The identifier and attribute columns are stored separately from the payload, so you can query them without parsing JSON or protobuf.

| Column                     | Type        | Description                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trace_id`                 | text        | 32-character lowercase hex trace ID. Indexed (`traces_trace_id_idx`).                                                                                                                                                                                                                                                                                                                                                                   |
| `span_id`                  | text        | 16-character lowercase hex span ID.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `parent_span_id`           | text        | 16-character lowercase hex parent span ID. `NULL` for a root span.                                                                                                                                                                                                                                                                                                                                                                      |
| `pg_session_id`            | text        | The `db.postgresql.session_id` attribute, when present. Partial index excluding `NULL` (`traces_pg_session_id_idx`).                                                                                                                                                                                                                                                                                                                    |
| `gen_ai_conversation_id`   | text        | The `gen_ai.conversation.id` attribute, when present. Partial index excluding `NULL` (`traces_gen_ai_conversation_id_idx`).                                                                                                                                                                                                                                                                                                             |
| `mcp_session_id`           | text        | The `mcp.session.id` attribute, when present. Partial index excluding `NULL` (`traces_mcp_session_id_idx`).                                                                                                                                                                                                                                                                                                                             |
| `decision_status`          | text        | The `aidb.agent.decision.action_status` attribute (`allowed` or `denied`), when present — only the one `purpose_decision` span per enforcement decision carries it. Partial index excluding `NULL` (`traces_decision_status_idx`). Lets a per-agent allowed/denied rollup over a time window use an index range scan instead of scanning `payload_json`. See [Purpose-enforcement decisions](#recording-purpose-enforcement-decisions). |
| `decision_id`              | text        | The `aidb.agent.decision.decision_id` attribute, when present. Links a denied call to its decision record.                                                                                                                                                                                                                                                                                                                              |
| `agent_name`               | text        | The `gen_ai.agent.name` attribute, when present.                                                                                                                                                                                                                                                                                                                                                                                        |
| `span_status_code`         | integer     | OTel span status: `0` (unset), `1` (OK), or `2` (error). This is separate from the governance decision's allowed/denied status.                                                                                                                                                                                                                                                                                                         |
| `span_start_time`          | timestamptz | When the span started, from the span's own start time. `NULL` when the writer sent no start time, or one before 1970. AIDB fills it for its own spans and for external spans.                                                                                                                                                                                                                                                           |
| `span_end_time`            | timestamptz | When the span ended, with the same rules as `span_start_time`.                                                                                                                                                                                                                                                                                                                                                                          |
| `span_name`                | text        | The name of the span, such as `agent_converse` or `purpose_decision`.                                                                                                                                                                                                                                                                                                                                                                   |
| `agent_id`                 | text        | The `gen_ai.agent.id` attribute, when present. `NULL` when the value is longer than 256 bytes.                                                                                                                                                                                                                                                                                                                                          |
| `agent_task_id`            | text        | The `aidb.agent.task.id` attribute, when present.                                                                                                                                                                                                                                                                                                                                                                                       |
| `effective_purpose`        | text        | The purpose enforced for the span. On a `purpose_decision` span, it's the decision's `aidb.agent.decision.effective_purpose`, so it pairs with `decision_purpose_version`. On other spans of an agent run, it's the run's `aidb.agent.effective_purpose`.                                                                                                                                                                               |
| `decision_principal`       | text        | The `aidb.agent.decision.principal` attribute, when present.                                                                                                                                                                                                                                                                                                                                                                            |
| `decision_agent_role`      | text        | The `aidb.agent.decision.agent_role` attribute, when present.                                                                                                                                                                                                                                                                                                                                                                           |
| `decision_purpose_version` | integer     | The `aidb.agent.decision.purpose_version` attribute, when present.                                                                                                                                                                                                                                                                                                                                                                      |
| `decision_denial_reason`   | text        | The `aidb.agent.decision.denial_reason` attribute, when present.                                                                                                                                                                                                                                                                                                                                                                        |
| `decision_denial_class`    | text        | The `aidb.agent.decision.denial_class` attribute, when present.                                                                                                                                                                                                                                                                                                                                                                         |
| `decision_relations`       | text\[]     | The relations of the `aidb.agent.decision.referenced_relations` attribute, in the order of the attribute. AIDB cuts the list by whole names to fit the size limit of the attribute. An empty list is stored as an empty array, not `NULL`.                                                                                                                                                                                              |
| `decision_relations_total` | integer     | The `aidb.agent.decision.referenced_relations_total` attribute, when present.                                                                                                                                                                                                                                                                                                                                                           |
| `input_tokens`             | bigint      | The `gen_ai.usage.input_tokens` attribute of an `agent_converse` span. `NULL` when the model provider reported no usage.                                                                                                                                                                                                                                                                                                                |
| `output_tokens`            | bigint      | The `gen_ai.usage.output_tokens` attribute of an `agent_converse` span, with the same rules as `input_tokens`.                                                                                                                                                                                                                                                                                                                          |

`recorded_at` is the time the row was stored, which can be later than the operation itself. Use the span's start and end times to measure its duration.

The attribute columns help you report on agent activity, such as the denied calls or the tokens of each agent over a time window, without parsing `payload_json`. AIDB fills them when it writes a row. A value that doesn't fit its column type is stored as `NULL`, so a bad attribute never makes the write fail.

Two more indexes serve queries over a time window. `traces_agent_span_time_idx` on `(agent_id, span_start_time)` serves per-agent statistics over a time window. `traces_source_span_time_idx` on `(source, span_start_time)` serves a list of the spans of one source by time.

`trace_id`/`span_id`/`parent_span_id` are lowercase hex, the same representation `payload_json`'s own `traceId`/`spanId`/`parentSpanId` fields use — the two match as strings, so you can look up a row by either. (This isn't the same as `payload_binary`'s raw OTLP protobuf `bytes` fields, which aren't hex or text at all.)

### `aidb_otel.logs` — additional columns

Each row is one log record, with two columns linking it back to the span it was emitted under, and one column for its time:

| Column     | Type        | Description                                                                                                                       |
| ---------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `trace_id` | text        | Trace ID of the span this log record was emitted under. `NULL` if emitted outside any active span. Indexed (`logs_trace_id_idx`). |
| `span_id`  | text        | Span ID of the span this log record was emitted under. `NULL` under the same condition as `trace_id`.                             |
| `log_time` | timestamptz | When the log record happened, from the record's own time.                                                                         |

## Configuring storage format

The `aidb.otel_client_storage_format` GUC controls which payload column the `database` client (one of the `aidb.otel_client` destinations — see [Configuring AIDB parameters](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#opentelemetry-tracing)) writes to: `payload_json`, `payload_binary`, or both — the two columns described under [Common columns](#common-columns). Values:

| Value    | `payload_json` | `payload_binary` | Notes                                                                                          |
| -------- | :------------: | :--------------: | ---------------------------------------------------------------------------------------------- |
| `json`   |        ✅       |         —        | Default. Human-readable, directly queryable with standard `jsonb` operators.                   |
| `binary` |        —       |         ✅        | Raw OTLP protobuf. Cheaper to produce (no intermediate JSON tree), but not directly queryable. |
| `both`   |        ✅       |         ✅        | Both populated from the same underlying data. Roughly doubles storage and write cost.          |

`aidb.otel_client_storage_format` only affects the `database` client (`aidb.otel_client = 'database'`). It has no effect on `noop` (nothing is written), `stdout` or `grpc` (both always emit the full OTLP payload directly, not through these columns), or `log`, which always writes `payload_json` regardless of this setting, since a server log line is a human-readable debugging aid, not storage a collector later forwards.

When exporting a row that has both payloads populated (`storage_format = both`), the [exporter worker](#exporting-traces-logs-and-metrics) sends only `payload_binary`, since it's cheaper to have produced.

Telemetry ingested from external senders retains the format received: JSON or protobuf. `aidb.otel_client_storage_format` controls AIDB's own telemetry, not these incoming records.

## Storing telemetry through the collector

By default, the `database` client stores each backend's telemetry in the transaction of the call that produced it. If that transaction rolls back, the spans roll back with it. A read-only transaction can't store them at all. The spans of a failed or denied call are often the ones you most want to keep.

The internal collector avoids this. It's a background worker, one for each database, that stores telemetry in a transaction of its own. A backend hands its buffered telemetry to the collector through a ring in shared memory, and the collector inserts the rows into `aidb_otel`. With the collector on, AIDB stores the spans of rolled-back, rolled-back-to-savepoint, failing, and read-only transactions. The collector is off by default. It isn't available on WarehousePG.

### Enabling the collector

1. In `postgresql.conf`, make sure `aidb` is in `shared_preload_libraries`, and set the number of slots. Each database with the collector on uses one slot, and each slot reserves `aidb.otel_collector_slot_size` of shared memory:

   ```ini
   shared_preload_libraries = 'aidb'
   aidb.otel_collector_slots = 4
   ```

2. Restart Postgres. The server reserves the memory at startup.

3. For each database, set `aidb.otel_client` to `database` and turn the collector on:

   ```sql
   ALTER DATABASE mydb SET aidb.otel_client = 'database';
   ALTER DATABASE mydb SET aidb.otel_collector_enabled = on;
   ```

   The collector starts within about 10 seconds. New sessions use it. Sessions that already recorded telemetry keep storing directly.

4. Optionally set `aidb.otel_collector_mode`. See [Choosing a mode](#choosing-a-mode).

To check that a collector runs, look for its process:

```sql
SELECT pid, backend_type FROM pg_stat_activity WHERE backend_type LIKE 'aidb otel collector%';
```

For the parameters, see [Collector background worker](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#collector-background-worker).

### Choosing a mode

`aidb.otel_collector_mode` sets how long a backend waits after it hands telemetry to the collector:

| Mode    | The call returns                                    | Use it when                                                                             |
| ------- | --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `sync`  | After the collector stores the backend's telemetry. | You read `aidb_otel` right after a call, as tests and dashboards often do. The default. |
| `async` | After the queue has space for the telemetry.        | You want the lowest cost for the call. The collector stores the rows shortly after.     |

In `sync` mode, a call waits for the collector's commit while it holds the caller's transaction open. A caller that holds a lock the collector needs, such as `LOCK TABLE aidb_otel.traces`, waits up to 2 seconds, and later calls in the session then skip the wait for 5 seconds. `statement_timeout` and a query cancel end the wait, and AIDB keeps the telemetry that it had already handed over.

"Stored" in `sync` mode means that the collector finished with the entries. A record that the database rejects for a data error is dropped and counted in `records_dropped`. See [Reading the collector's counters](#reading-the-collectors-counters).

### Understanding when AIDB stores telemetry directly

If the collector can't take telemetry, the backend stores it directly, as with the plain `database` client, so telemetry isn't lost. The first time this happens in a session, AIDB writes a line to the server log that gives the reason. The reasons are:

- `aidb` isn't in `shared_preload_libraries`.
- No slot is free, because more databases than `aidb.otel_collector_slots` use the collector.
- The session turned `aidb.otel_collector_enabled` on, but the database didn't.
- The ring is full, or a single span, log record, or metric data point is larger than `aidb.otel_collector_slot_size`.
- No collector process is running, for example while it restarts.

Background workers always store directly. A backend stores directly only at the outermost AIDB call, never in the middle of one.

A direct write lives in the caller's transaction, so a rollback removes it. To make the loss visible, AIDB logs a summary each time a transaction, or a savepoint, rolls back rows that it stored directly. The summary has the signal, the number of records, and the trace IDs, and one line for each lost `purpose_decision` span with its trace and span IDs, `decision_id`, status, agent, principal, and denial class. It never logs the payload. See [Reading the collector's log lines](#reading-the-collectors-log-lines).

### Reading the collector's counters

Members of `aidb_admins` and superusers can read the counters of the current database's collector with `aidb.otel_collector_stats()`:

```sql
SELECT jsonb_pretty(aidb.otel_collector_stats());
```

The function returns a `jsonb` object. The counters cover the time since the server started:

| Key                                                                                                   | Description                                                                                       |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `available`                                                                                           | Whether `aidb` is preloaded with slots, so the shared memory exists.                              |
| `slot_claimed`                                                                                        | Whether a slot serves this database.                                                              |
| `slot_size_bytes`                                                                                     | The size of the slot.                                                                             |
| `collector_pid`                                                                                       | The process ID of the collector, or `null` when none runs.                                        |
| `queued_entries`, `queued_bytes`                                                                      | The entries and bytes that backends handed over and the collector hasn't stored.                  |
| `lag_seconds`                                                                                         | The age of the oldest entry that isn't stored yet, or `null` when the queue is empty.             |
| `entries_handed_off`, `bytes_handed_off`                                                              | The entries and bytes that backends handed over.                                                  |
| `entries_stored`                                                                                      | The entries that the collector stored.                                                            |
| `entries_skipped`                                                                                     | The entries that a backend never completed, for example because it exited while it wrote one.     |
| `entries_malformed`                                                                                   | The entries that the collector couldn't decode.                                                   |
| `entries_reset`                                                                                       | The entries that the collector discarded when it reset a broken ring.                             |
| `entries_discarded`                                                                                   | The entries that AIDB discarded because the database or the extension was dropped.                |
| `entries_abandoned`                                                                                   | The entries that the collector gave up on after repeated failures at the same position.           |
| `records_dropped`                                                                                     | The records that the database rejected with a data error. The collector logs their IDs.           |
| `offers_taken`, `offers_kept`                                                                         | The times that a backend's periodic offer of buffered telemetry was taken, or left in the buffer. |
| `fallbacks_ring_full`, `fallbacks_too_large`, `fallbacks_no_collector`, `fallbacks_database_disabled` | The times that a backend stored directly, by reason.                                              |

`entries_handed_off` equals `entries_stored`, `entries_skipped`, `entries_malformed`, `entries_reset`, `entries_discarded`, `entries_abandoned`, and `queued_entries` added together.

To wait until the collector stores everything that backends queued so far, call `aidb.otel_collector_flush()`. It first flushes the telemetry that the current session buffered:

```sql
SELECT aidb.otel_collector_flush(timeout_ms => 5000);
```

```output title="Output"
        otel_collector_flush
-------------------------------------
 {"finished": true, "waited_entries": 3}
(1 row)
```

`finished` is `false` when the timeout passed before the collector stored the entries. `timeout_ms` defaults to `5000` and can't be negative. Both functions are granted to `aidb_admins` only, and raise an error on WarehousePG.

### Reading the collector's log lines

The collector and the backends log in fixed formats, so you can match them in log tools. Lines that a backend writes use the level `LOG_SERVER_ONLY`, which never reaches the client.

| Message starts with                                                                                          | Level             | Meaning                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb otel collector: started for database`, `stopped for database ... on shutdown`                          | `LOG`             | The collector started, or finished its 5-second drain at shutdown. The second line gives the bytes still queued.                                                              |
| `aidb bgworker: otel collector for db_name(...) stopped, N time(s) in a row`                                 | `WARNING`         | The collector stopped while the database still has it on. AIDB waits longer before each restart, up to 120 seconds.                                                           |
| `aidb bgworker: otel collector for db_name(...) could not start: no free background worker slot`             | `WARNING`         | Raise `max_worker_processes`.                                                                                                                                                 |
| `aidb otel collector: dropped a <signal> record of principal "..." that failed to store`                     | `LOG_SERVER_ONLY` | A record failed with a data error. The line names the IDs, never the payload.                                                                                                 |
| `aidb otel collector: skipped entry`, `the ring was broken at position`, `aidb is not installed in database` | `LOG_SERVER_ONLY` | An entry that couldn't be decoded, a reset ring, or queued data discarded after `DROP EXTENSION`.                                                                             |
| `aidb: the internal OTel collector is unavailable in this session`                                           | `LOG_SERVER_ONLY` | Once for each backend: it stores directly, and the line gives the reason.                                                                                                     |
| `aidb otel loss: signal=... writes=... count=...`, `aidb otel loss decision: ...`                            | `LOG_SERVER_ONLY` | A transaction or savepoint rolled back telemetry that was stored directly. One line for each signal and savepoint, then one for each lost `purpose_decision` span, up to 100. |

### Sizing and operating the collector

- **Worker processes.** Each database with the collector on runs one more background worker. Make sure `max_worker_processes` covers them, together with the other AIDB workers and any parallel query workers. See [Default footprint](https://www.enterprisedb.com/docs/aidb/latest/install/default-footprint/#background-workers).
- **Memory.** The server reserves `aidb.otel_collector_slots` times `aidb.otel_collector_slot_size` at startup whenever `aidb` is preloaded with slots above 0. Without huge pages, an unused ring commits little memory. With `huge_pages = on`, the server commits it all at startup.
- **Large records.** A single span, log record, or metric data point larger than the slot size is stored directly, and a rollback loses it. Raise `aidb.otel_collector_slot_size` to keep such records on the collector path.
- **What the collector can lose.** Queued telemetry survives a backend's error, `FATAL`, normal exit, or `pg_terminate_backend()`, and a collector error followed by a restart. A server process that dies from a signal, such as a segmentation fault, `kill -9`, or the out-of-memory killer, restarts the cluster and loses what was queued. In containers with tight memory limits, the out-of-memory killer is the most common cause. A shutdown loses what the collector can't store in its 5-second drain. In `sync` mode, a call that returned has its telemetry stored.
- **Data errors.** The collector isolates a record that the database rejects, drops only that record, and stores the rest. A failure that keeps recurring at one position, after three attempts, is retried one entry at a time, and then the collector abandons the entry.
- **Dropped databases and extensions.** AIDB discards the queued data of a dropped database or a dropped `aidb` extension, and frees the slot, so a later `CREATE EXTENSION` never receives old entries.
- **Rows and principals.** Each row keeps the `principal` of the login that produced it, not the collector's role.

On a test server with one instrumented call in each transaction, `async` mode raised throughput from 1,035 to 1,767 transactions per second with 8 clients, and halved the latency of a single call, from 5.6 ms to 3.1 ms. `sync` mode matched the plain `database` client with one client and was 21% slower with 8. Your results depend on your hardware and workload.

## Receiving telemetry from external agents

Agents outside AIDB can write their own OTLP telemetry into the same tables, so one audit trail covers both. Six functions accept it, one per signal and format:

| Signal  | JSON                                     | Binary protobuf                            |
| ------- | ---------------------------------------- | ------------------------------------------ |
| Traces  | `aidb_otel.ingest_traces_json(jsonb[])`  | `aidb_otel.ingest_traces_binary(bytea[])`  |
| Logs    | `aidb_otel.ingest_logs_json(jsonb[])`    | `aidb_otel.ingest_logs_binary(bytea[])`    |
| Metrics | `aidb_otel.ingest_metrics_json(jsonb[])` | `aidb_otel.ingest_metrics_binary(bytea[])` |

Each array element is one complete OTLP request, and each function returns the number of rows it stored. Most senders reach these functions through the [OTLP/HTTP receiver](https://www.enterprisedb.com/docs/aidb/latest/otlp-server/), which calls them for you. Only members of the `aidb_otel_writer` role can run them. For the grant, and for how the functions store what they receive, see [How AIDB stores received telemetry](https://www.enterprisedb.com/docs/aidb/latest/otlp-server/#how-aidb-stores-received-telemetry).

## Protecting telemetry from direct changes

AIDB protects the `aidb_otel` tables from direct changes. Only a superuser, or a role holding the table owner's privileges, can change data in the tables directly. AIDB's own telemetry writer, the `ingest_*` functions, and the cleanup function run as the table owner. The exporter and cleaner workers run as a superuser. The protections don't apply to the functions or the workers.

Table privileges alone don't stop a role granted write access by mistake, or a member of `pg_write_all_data`, which bypasses table privileges. AIDB therefore enforces the protection in three ways:

- AIDB revokes every privilege except `SELECT` from every role except the owner, including `PUBLIC`. The revoke covers the `aidb_otel` tables, their columns, and their `id` sequences. `SELECT` stays with `aidb_governance` and with each role granted `SELECT` by `aidb_governance`.
- A `deny_direct_write` trigger on each table refuses `INSERT`, `UPDATE`, `DELETE`, and `TRUNCATE` from any other role with an `insufficient_privilege` error naming the role and the statement. The trigger is always enabled, so setting `session_replication_role` doesn't skip the trigger. On WarehousePG the triggers aren't created.
- AIDB writes its own telemetry through one writer inside the extension, and no SQL function reaches that writer. So only AIDB can write a row with `source = 'internal'`. Every row from `ingest_*` is `external`.

The protections guard against other roles. The data still isn't tamper-evident: a superuser can change anything without a trace.

A member of `pg_write_all_data` can still make writes fail without changing a row. The member can set an `id` sequence to the maximum value or hold a lock on a table. Only withholding the role prevents the failure.

To recover, connect as the owner or a superuser and fix whichever cause applies:

- Sequence at the maximum value: reset each sequence.

  ```sql
  SELECT pg_catalog.setval(
      pg_catalog.pg_get_serial_sequence('aidb_otel.traces', 'id'),
      (SELECT pg_catalog.max(id) FROM aidb_otel.traces)
  );
  ```

  Repeat for `metrics`, `logs`, and `cleanup_log`. On an empty table, use `setval(..., 1, false)`.

- Lock held on a table: find the lock holder in `pg_locks`, and end the holder's session with `pg_terminate_backend()`.

## Triggering retention cleanup

The cleaner background worker deletes old rows automatically (see [Running background workers](#running-background-workers)), but this function lets you trigger a cleanup pass immediately instead of waiting for its next tick.

### `aidb.run_otel_retention_cleanup()`

Manually triggers a full retention cleanup pass, deleting rows older than `aidb.otel_cleaner_retention_days` from all three `aidb_otel` tables, in the same bounded batches the [cleaner background worker](#cleaning-up-expired-rows) uses. Runs immediately, regardless of `aidb.otel_cleaner_enabled` — useful for an ops task or a test that shouldn't wait for the worker's own wake-up interval.

Requires the `aidb_governance` role (see [Managing audit access](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#managing-audit-access-with-the-aidb_governance-role)) — `aidb_users` has no `EXECUTE` on this function.

Each call writes one row to [`aidb_otel.cleanup_log`](#auditing-retention-cleanups). The cleanup uses the configured value of `aidb.otel_cleaner_retention_days` and ignores any value set in a session with `SET` or `SET LOCAL`. If the session's value differs, AIDB raises a `WARNING` naming both values, and the call uses the configured value. A manual cleanup fails in a session connected with an option such as `PGOPTIONS` or `options=-c`. Reconnect without the option.

Per-database retention still takes effect through `ALTER DATABASE ... SET` for sessions starting afterward. Postgres trusts a value set with `ALTER ROLE ... SET` the same way, so granting a role `SET` on `aidb.otel_cleaner_retention_days` lets the role control retention for the cleanups the role runs.

Takes no arguments and returns `void`. Safe to call while the cleaner background worker is running — the two don't compete over the same rows.

```sql
SELECT aidb.run_otel_retention_cleanup();
```

To ask the exporter for a pass instead, see [Triggering an export](#triggering-an-export).

Internally, the `database` client and the `ingest_*` functions use the same writer, which stores the rows as the table owner. No SQL function writes AIDB's own telemetry. `aidb_users` has no privileges on the `aidb_otel` schema, and has no `SELECT` on the tables.

## Triggering an export

The exporter background worker forwards stored telemetry on its own tick (see [Exporting traces, logs, and metrics](#exporting-traces-logs-and-metrics)). A row that failed to deliver waits out a retry backoff before the exporter tries it again. Use `aidb.request_otel_export()` to make those rows eligible and wake the worker now, for example after you fix the collector or its network path.

### `aidb.request_otel_export()`

Asks the exporter worker for an out-of-cycle pass. The function delivers nothing and makes no request to the collector itself. A call runs inside your transaction, and a rollback after a delivery would send the same row again on retry. Instead, the function:

1. Clears the retry backoff of every `pending` row, so the row is due immediately. It skips a row that the exporter holds for a delivery in progress.
2. Optionally resets `failed` rows to `pending`, with no attempts, when you pass `include_failed`.
3. Wakes the exporter worker when your transaction commits. The worker's own loop then delivers the rows.

A call that rolls back changes no row and wakes no worker.

Requires the `aidb_governance` role (see [Managing audit access](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#managing-audit-access-with-the-aidb_governance-role)). `aidb_users` has no `EXECUTE` on this function. The exporter worker must be running for the database, which needs `aidb.otel_exporter_enabled` and an endpoint. See [Configuring AIDB parameters](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#opentelemetry-tracing).

#### Parameters

| Parameter        | Type | Default        | Description                                                                                                                                                                                              |
| ---------------- | ---- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requeue_failed` | TEXT | `pending_only` | `pending_only` clears the backoff of `pending` rows only. `include_failed` also resets rows with `export_status = 'failed'` to `pending`, so the exporter tries them again. Any other value is an error. |

#### Returns

One row:

| Column          | Description                                                                                                                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `outcome`       | `signaled` when the call woke the worker. `no_worker` when no exporter worker is running for the database, so the rows wait for one. `throttled` when the same session called the function less than 5 seconds ago, and nothing changed. |
| `worker_pid`    | The process ID of the worker that the call woke. `NULL` when the outcome isn't `signaled`.                                                                                                                                               |
| `rows_made_due` | The number of `pending` rows whose backoff the call cleared.                                                                                                                                                                             |
| `rows_requeued` | The number of `failed` rows that the call reset to `pending`. Always `0` for `pending_only`.                                                                                                                                             |

The throttle applies to each session, so another session isn't throttled. The function writes no audit row.

```sql
SELECT * FROM aidb.request_otel_export('include_failed');
```

```output title="Output"
 outcome  | worker_pid | rows_made_due | rows_requeued
----------+------------+---------------+---------------
 signaled |      41827 |             3 |             12
(1 row)
```

A reset row keeps the failure message in `last_export_error` until the next attempt replaces it. If the collector is still unreachable, the exporter marks the row `failed` again after `aidb.otel_exporter_max_retries` attempts.

## Running background workers

Up to three background workers run per database: the exporter and the cleaner, described in this section, and the optional [internal collector](#storing-telemetry-through-the-collector). Each starts only when enabled for that database. See [Configuring AIDB parameters](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#opentelemetry-tracing) for the governing GUCs.

### Exporting traces, logs, and metrics

Export is disabled by default. Enable `aidb.otel_exporter_enabled` and configure `aidb.otel_exporter_endpoint` to forward stored telemetry. EDB Agent Governance reads the database directly and doesn't need this worker.

Forwards pending, due rows from `aidb_otel.{traces,logs,metrics}` to the OTLP/HTTP collector at `aidb.otel_exporter_endpoint`, on a 15-second tick. `payload_json` rows are sent as OTLP/HTTP+JSON. `payload_binary` rows are sent as OTLP/HTTP+protobuf (`Content-Type: application/x-protobuf`) — a real OTel Collector's HTTP receiver dispatches on that header, so both formats share the same endpoint. Every outbound request goes through AIDB's [egress allowlist](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#network-egress).

Failed deliveries back off per row (not per tick), so one row's retry schedule never blocks the rest of the batch. After `aidb.otel_exporter_max_retries` attempts, a row is marked `export_status = 'failed'` and stops being retried automatically — find these with:

```sql
SELECT * FROM aidb_otel.traces WHERE export_status = 'failed';
```

### Exporting to Langfuse

To view agent runs in [Langfuse](https://langfuse.com), set `aidb.otel_exporter_langfuse_endpoint` to the OTLP/HTTP base URL of Langfuse. The exporter then sends traces to Langfuse instead of to `aidb.otel_exporter_endpoint`. Logs and metrics, which Langfuse doesn't ingest, still go to the general endpoint. A signal with no destination stays `pending` until the cleaner deletes the signal by age.

To set up the export:

1. Enable the exporter and set the Langfuse endpoint:

   ```sql
   ALTER SYSTEM SET aidb.otel_exporter_enabled = on;
   ALTER SYSTEM SET aidb.otel_exporter_langfuse_endpoint = 'http://langfuse:3000/api/public/otel';
   ```

2. Put the authentication headers in the `AIDB_OTEL_EXPORTER_LANGFUSE_HEADERS` environment variable of the Postgres server:

   ```sh
   AIDB_OTEL_EXPORTER_LANGFUSE_HEADERS="Authorization=Basic <base64 of public_key:secret_key>,x-langfuse-ingestion-version=4"
   ```

3. Restart Postgres. The server reads the environment at startup, and enabling the exporter with `ALTER SYSTEM` also needs a restart.

For the header format and rules, and for the variable for the general endpoint, see [Exporter headers](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#exporter-headers). AIDB also adds attributes for Langfuse to group and classify spans. See [Recording Langfuse attributes](#recording-langfuse-attributes).

Every outbound request goes through AIDB's [egress allowlist](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#network-egress).

### Cleaning up expired rows

Deletes rows older than `aidb.otel_cleaner_retention_days` from all three tables, in batches of `aidb.otel_cleaner_batch_size`, on an hourly tick. Set `aidb.otel_cleaner_retention_days = 0` to disable cleanup entirely without stopping the worker itself.

The cleaner doesn't touch [`aidb.purpose_history`](https://www.enterprisedb.com/docs/aidb/latest/reference/purposes/#aidbpurpose_history). See [`aidb.prune_purpose_history`](https://www.enterprisedb.com/docs/aidb/latest/reference/purposes/#aidbprune_purpose_history).

AIDB records each batch with deleted rows in `aidb_otel.cleanup_log`. See [Auditing retention cleanups](#auditing-retention-cleanups).

## Auditing retention cleanups

Query `aidb_otel.cleanup_log` to see who ran each retention cleanup, what the cleanup deleted, and why. AIDB records every retention cleanup in the log. AIDB inserts each row in the same transaction as the `DELETE`, so a deletion always has a row, and a rolled-back cleanup leaves none. `aidb_governance` can read the log, and the cleaner never deletes from the log. `pg_dump` includes the log, though not the telemetry tables, so the record survives a restore. A restore writes the log through the `deny_direct_write` trigger, so the restore must run as a superuser or the table owner.

`aidb.run_otel_retention_cleanup()` writes one row per call, even when the call deleted nothing. The cleaner worker writes one row per batch with deleted rows, and none for an empty hourly pass.

| Column                                                | Description                                                                                                                                                                                                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `trigger_kind`                                        | `manual` for a call to `aidb.run_otel_retention_cleanup()`, or `worker`.                                                                                                                                                                                                 |
| `worker_name`                                         | The cleaner worker's name. `NULL` for a manual call.                                                                                                                                                                                                                     |
| `caller`                                              | The `session_user` who ran a manual cleanup. A `SECURITY DEFINER` function doesn't change the value.                                                                                                                                                                     |
| `pg_session_id`, `backend_pid`, `client_addr`, `txid` | Which session ran the cleanup. `pg_session_id` has the same value as the `db.postgresql.session_id` span attribute and the `%c` log prefix.                                                                                                                              |
| `started_at`, `finished_at`                           | When the cleanup started and finished.                                                                                                                                                                                                                                   |
| `retention_days`, `batch_size`, `cutoff`              | The retention, the batch size, and the cutoff time the cleanup used.                                                                                                                                                                                                     |
| `retention_source`, `retention_source_file`           | Where the retention value came from.                                                                                                                                                                                                                                     |
| `ignored_session_retention_days`                      | A different value set in the session with `SET` and ignored by the cleanup. When the column has a value, `retention_source` is `NULL`.                                                                                                                                   |
| `outcome`                                             | `completed`, `nothing_eligible`, or `retention_disabled`.                                                                                                                                                                                                                |
| `metrics_*`, `logs_*`, `traces_*`                     | Per table, the rows deleted (`_deleted`) and the number of deleted rows never marked `exported` (`_not_exported`). `_not_exported` counts every row when the exporter doesn't run. The `_oldest` and `_newest` columns hold the oldest and newest `recorded_at` deleted. |

A failed manual call writes no row, because the row rolls back with the error. The call writes a `LOG` line naming the caller's `session_user` instead.

## Traced attributes

AIDB records attributes automatically when telemetry is enabled. It follows [OpenTelemetry semantic conventions](https://opentelemetry.io/docs/specs/semconv/) where applicable (`gen_ai.*`, `db.*`, `error.type`), with custom `aidb.*` attributes for other AIDB concepts. The reference below covers the attributes emitted by AIDB on spans, logs, and metrics. Each section identifies where they appear; an attribute can be absent when it doesn't apply to the operation.

The `aidb.otel_schema_version` resource attribute identifies the telemetry structure and changes independently of the AIDB release number. Stored records keep the attributes they were written with. These fields are available in the stored telemetry; the [dashboard displays a subset](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/#understanding-what-the-dashboard-shows).

Some tables include a Carrier column, which shows the kind of OpenTelemetry record an attribute is set on, such as a span or a metric. An attribute with two carriers has the same meaning on both.

### Setting resource attributes

Set once per process, shared by every signal (traces, logs, and metrics):

| Attribute                  | Description                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------- |
| `service.version`          | The AIDB extension version that produced the data.                                            |
| `service.name`             | Always `aidb`. Identifies AIDB when a monitoring system receives data from multiple services. |
| `aidb.otel_schema_version` | The telemetry schema version, `4`.                                                            |
| `aidb.database.name`       | Name of the database the backend is connected to.                                             |
| `aidb.database.oid`        | OID of that database.                                                                         |

### Setting root-span attribute

Set on the root span of each trace:

| Attribute                  | Carrier | Type   | Description                                                                                                                                                                   |
| -------------------------- | ------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `db.postgresql.session_id` | span    | string | Correlates a trace with the Postgres server log lines from the same backend. Set on the root span of a trace and on every span that starts while an agent run is in progress. |

`db.postgresql.session_id` uses the format `<start_time_hex>.<pid_hex>`, matching Postgres's own `%c` log\_line\_prefix escape. It's per-connection, so AIDB sets it only on each trace's root span and on the spans of an agent run, not as a resource attribute, since sharing it with the metrics pipeline would inflate metric cardinality. It's promoted to the indexed `pg_session_id` column on `aidb_otel.traces`.

### Recording Agent Hub attributes

Set on spans for agent conversations, tasks, and messages, and on the failure log record:

| Attribute                        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gen_ai.operation.name`          | Static operation label on agent conversation spans.                                                                                                                                                                                                                                                                                                                                                                                          |
| `gen_ai.agent.name`              | Agent name. On every span that starts while an agent run is in progress.                                                                                                                                                                                                                                                                                                                                                                     |
| `gen_ai.agent.id`                | Agent ID. On every span that starts while an agent run is in progress. On an external agent's decision span, the `id` of its registration. Promoted to the `agent_id` column on `aidb_otel.traces`.                                                                                                                                                                                                                                          |
| `gen_ai.conversation.id`         | Conversation ID. On every span that starts while an agent run is in progress, once the run has a conversation. Promoted to the indexed `gen_ai_conversation_id` column on `aidb_otel.traces`.                                                                                                                                                                                                                                                |
| `gen_ai.request.model`           | The registered AIDB model name the agent runs on, not the provider's model ID. Set on the conversation span only. A delegate's span carries the delegate's model.                                                                                                                                                                                                                                                                            |
| `gen_ai.usage.input_tokens`      | Input tokens reported by the model provider, summed over every model call of the run. AIDB enforces the agent's `input_token_budget` against the same numbers. Set on the conversation span only, and absent when no call reported usage. A delegate's usage is on the delegate's own span.                                                                                                                                                  |
| `gen_ai.usage.output_tokens`     | Output tokens reported by the provider, with the same rules as `gen_ai.usage.input_tokens`.                                                                                                                                                                                                                                                                                                                                                  |
| `aidb.agent.model`               | Model used by the agent.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `aidb.agent.decision.count`      | On a conversation span, the number of `purpose_decision` spans the run recorded directly, allowed and denied, not counting the decisions of delegate agents. Compare the count with the stored decisions of the run to find missing decisions. Absent when the run ended before the reasoning loop started.                                                                                                                                  |
| `aidb.agent.purpose`             | The agent's declared purpose (see [Permissions](https://www.enterprisedb.com/docs/aidb/latest/agents/creating-agents/#permissions)).                                                                                                                                                                                                                                                                                                         |
| `aidb.agent.effective_purpose`   | The purpose that AIDB enforces for the run: the agent's own purpose, or its caller's purpose when the agent runs as a delegate. A run that starts through SQL inside another run, and has no purpose of its own, keeps the outer run's purpose. On every span that starts while an agent run is in progress, including the run's own span. Absent when no purpose applies. Promoted to the `effective_purpose` column on `aidb_otel.traces`. |
| `aidb.agent.parent.id`           | The ID of the agent whose run started this run: the caller that delegated to it, or the agent whose SQL tool called `aidb.agent_converse()`. It records who started the run, and doesn't tell a delegation from a SQL call. On the nested run's span and on every span that starts while it runs. Absent on a run that no agent started.                                                                                                     |
| `aidb.agent.status`              | Outcome of the agent call: `COMPLETE`, `TIMEOUT`, or `ERROR`.                                                                                                                                                                                                                                                                                                                                                                                |
| `aidb.agent.task.id`             | ID of one agent invocation, distinct from the conversation ID. Absent for read-only calls.                                                                                                                                                                                                                                                                                                                                                   |
| `aidb.agent.message.id`          | ID of the message requested by a `get_message` lookup.                                                                                                                                                                                                                                                                                                                                                                                       |
| `aidb.agent.system_prompt.chars` | Character count of the system prompt, including agent instructions and attached plugins.                                                                                                                                                                                                                                                                                                                                                     |
| `aidb.agent.plugin.count`        | Number of plugins attached to the agent.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `aidb.read_only`                 | Whether the call was read-only. Shared with Tools Hub — not agent-exclusive.                                                                                                                                                                                                                                                                                                                                                                 |
| `error.type`                     | Error classification on a failed call: `timeout` or `_OTHER`. The error message is recorded separately in logs.                                                                                                                                                                                                                                                                                                                              |

AIDB sets the agent's identity (`gen_ai.agent.id`, `gen_ai.agent.name`, `db.postgresql.session_id`, and `aidb.agent.effective_purpose`, plus `gen_ai.conversation.id` once the run has a conversation) on every span that starts while an agent run is in progress. You can group any span by agent without walking up to the run's own span. A delegate's spans carry the delegate's identity, not its caller's. A span's own value for an attribute takes precedence.

A nested run starts with its caller's agent ID, conversation, and parent hidden, so a run that fails before AIDB loads its agent, such as a call to an agent that doesn't exist, carries only its own name, its caller as `aidb.agent.parent.id`, and the inherited purpose and session. A read-only run has no conversation of its own, so its spans carry the conversation of the run that started it.

Token counts are the provider's figures and are recorded once per run, not per model call. A run that returned a cached response or hit an error before the first model call carries no usage attributes.

### Recording Langfuse attributes

Set on agent spans while `aidb.otel_exporter_langfuse_endpoint` is set or `aidb.otel_langfuse_attributes_enabled` is `on`, so Langfuse can group and classify the spans. With neither setting, AIDB records no Langfuse attributes, so the attributes don't appear in the `aidb_otel` tables or reach other OTLP receivers:

| Attribute                   | Description                                                                                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `langfuse.session.id`       | The conversation ID, on every span of an agent conversation. Langfuse groups traces into a session by the ID. A delegate keeps the ID of the calling agent.                           |
| `langfuse.user.id`          | The database user (`session_user`) who ran the conversation, on every span of the conversation. A read-only run has no conversation ID, so only `langfuse.user.id` is set on the run. |
| `langfuse.observation.type` | `agent` on the conversation span and `tool` on native, SQL, and MCP tool spans, so Langfuse's agent and tool views count the spans.                                                   |

### Recording Tools Hub attributes

Set on spans for tool calls, including those imported from an MCP server:

| Attribute              | Description                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `gen_ai.tool.name`     | Tool name.                                                                                                                  |
| `aidb.mcp.server_name` | Name of the MCP server a tool was imported from.                                                                            |
| `aidb.mcp.url`         | MCP server URL. Recorded as-is, without redaction; restrict read access to telemetry accordingly.                           |
| `aidb.mcp.transport`   | MCP transport: `streamable_http` or `sse`.                                                                                  |
| `aidb.tool.call_count` | Number of tool calls in a batch invocation.                                                                                 |
| `aidb.sleep.seconds`   | Requested duration, in seconds, of a native pause/sleep tool call.                                                          |
| `mcp.session.id`       | MCP session ID, when a tool call happens within one. Promoted to the indexed `mcp_session_id` column on `aidb_otel.traces`. |

### Recording purpose-enforcement decisions

With telemetry enabled, purpose-scoped tool SQL produces `purpose_decision` spans with these attributes. Agents without a purpose don't produce these decision records.

| Attribute                                        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.agent.decision.decision_id`                | Unique ID for this decision. Also embedded in the error message text when the action is denied, so an error can be linked back to its decision record.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `aidb.agent.decision.action_status`              | `allowed` or `denied` — the only two values. Promoted to the indexed `decision_status` column on `aidb_otel.traces`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `aidb.agent.decision.interaction_point`          | The kind of interaction being decided. Always `sql_exec` (SQL execution by a tool).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `aidb.agent.decision.principal`                  | The calling user's Postgres identity, captured before switching to the purpose's role.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `aidb.agent.decision.agent_role`                 | The purpose-resolved Postgres role the action ran (or would have run) as.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `aidb.agent.decision.denial_reason`              | Present only when denied. One of `role_not_found` (the purpose's role doesn't exist), `not_role_member` (the caller isn't a member of the purpose's role), `escalation_blocked` (the SQL tried to change the running role with `SET ROLE`, `RESET ROLE`, or `SET SESSION AUTHORIZATION`, or to change a privilege-restricted setting), `engine_privilege_denied` (Postgres rejected the SQL with a `42501` permission error), or `pre_execution_rejected` (the tool SQL failed validation before execution). A call by an external agent can also be denied for the reasons in [Understanding refusals](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/#understanding-refusals). Promoted to the `decision_denial_reason` column on `aidb_otel.traces`. |
| `aidb.agent.kind`                                | `internal` for an agent that AIDB runs, or `external` for a registered external agent. Set on every decision span. See [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `aidb.agent.decision.system_user`                | For an external agent's call, the authenticated identity of the session at call time, as `method:identity`, such as an OAuth subject or a certificate name. Several identities can map to one login, so this shows who made the call. Absent when the session wasn't authenticated by a method that reports an identity, such as a connection that a `trust` line in `pg_hba.conf` admitted.                                                                                                                                                                                                                                                                                                                                                                                     |
| `aidb.agent.decision.effective_purpose`          | The purpose actually enforced for the decision. It can differ from the agent's configured purpose when a delegated agent runs under its caller's purpose.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `aidb.agent.decision.purpose_version`            | The version of `effective_purpose` from which AIDB resolved `agent_role`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `aidb.agent.decision.referenced_relations`       | A JSON array stored as a string, listing distinct schema-qualified relations named by the SQL statement after parsing and analysis. The list is limited to 5 KiB. See [Referenced relations](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/#referenced-relations) and its [limitations](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/#limitations).                                                                                                                                                                                                                                                                                                                                                                     |
| `aidb.agent.decision.referenced_relations_total` | The number of distinct relations before the list is shortened to fit the limit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `aidb.agent.decision.denial_class`               | A category for a PostgreSQL privilege error, such as `object_privilege`, `sequence_privilege`, or `rls_policy`. See [Denial class](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/#denial-class).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `aidb.agent.decision.denial_funcname`            | The PostgreSQL function reported as the source of the error, when available. Useful when investigating a denial.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `aidb.agent.decision.denial_message`             | The database's error message, limited to 5 KiB. It can contain sensitive data. See [Error message and SQLSTATE](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/#error-message-and-sqlstate).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `db.response.status_code`                        | The PostgreSQL SQLSTATE. On a decision span, this is `42501` for a PostgreSQL privilege error.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Referenced relations describe the submitted statement, including relations in joins and subqueries. They aren't a complete record of indirect access through functions or views, and they don't identify the object that caused a denial. An absent attribute means relation information wasn't captured. An empty list means the captured statement named no relations.

The denial class, function name, message, and SQLSTATE apply to PostgreSQL privilege errors. They aren't recorded for decisions rejected before execution, such as a missing purpose role or a caller who isn't a member of that role. See [Decision records](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/) for interpreting the outcome.

### Tracing SQL queries

Set on any span that executes SQL:

| Attribute                 | Carrier | Type   | Description                                                                                                                                                                                      |
| ------------------------- | ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `db.query.text`           | span    | string | The SQL text a span ran, captured when the span starts, or set explicitly on a decision span when the denied or allowed query text is available. Truncated past a fixed byte ceiling.            |
| `db.response.status_code` | span    | string | SQLSTATE of the Postgres error, 5 characters. On the decision span it's set only on a Postgres-raised privilege denial (42501), under the same conditions as `aidb.agent.decision.denial_class`. |

Bound parameter values are included in `db.query.text` only when `aidb.otel_capture_query_parameters` is on (see [Configuring AIDB parameters](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#opentelemetry-tracing)).

### Recording agent memory attributes

Set on spans for agent memory sessions. `aidb.memory.operation` and `aidb.memory.outcome` are metric attributes, carried on the `aidb.memory.session.operations` counter and the `aidb.memory.session.operation.duration` histogram. `aidb.memory.compacting` is carried on both spans and metrics.

| Attribute                       | Carrier      | Type                                                | Description                                                                                                                                                                                                                               |
| ------------------------------- | ------------ | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.memory.name`              | span         | string                                              | The named memory instance a call targets.                                                                                                                                                                                                 |
| `aidb.memory.provider`          | span         | string                                              | The configured memory runtime's name, only set when a memory runtime is actually configured.                                                                                                                                              |
| `aidb.memory.namespace`         | span         | string                                              | The memory namespace a session/message operation is scoped to.                                                                                                                                                                            |
| `aidb.memory.actor_id`          | span         | string                                              | The actor (end user or agent identity) a memory session belongs to.                                                                                                                                                                       |
| `aidb.memory.session_id`        | span         | string                                              | The memory session id an operation reads or writes.                                                                                                                                                                                       |
| `aidb.memory.session_closed`    | span         | boolean                                             | Whether a session-end call found the session already closed (an idempotent close) rather than closing it now.                                                                                                                             |
| `aidb.memory.turns`             | span         | integer                                             | Number of conversation turns in a memory session at init/read time.                                                                                                                                                                       |
| `aidb.memory.limit`             | span         | integer                                             | The configured item or character limit applied to a memory session read.                                                                                                                                                                  |
| `aidb.memory.items`             | span         | integer                                             | Number of items returned by a memory session read.                                                                                                                                                                                        |
| `aidb.memory.overflow_chars`    | span         | integer                                             | How many characters were trimmed because a memory read exceeded its character budget.                                                                                                                                                     |
| `aidb.memory.compacted_entries` | span         | integer                                             | Number of entries folded into a compaction summary during a session read or end.                                                                                                                                                          |
| `aidb.memory.warnings`          | span         | integer                                             | Number of non-fatal warnings raised during a memory session read, for example, a compaction the underlying model couldn't produce.                                                                                                        |
| `aidb.memory.compacting`        | span, metric | boolean                                             | Whether this session read triggered a compaction model call. Same key, same meaning on both carriers; absent (not false) on the metric carrier for operations where the distinction is meaningless, such as opening or closing a session. |
| `aidb.memory.operation`         | metric       | enum: `session_get`, `session_start`, `session_end` | Always present on every memory-session-operation data point.                                                                                                                                                                              |
| `aidb.memory.outcome`           | metric       | enum: `ok`, `warning`                               | Always present alongside `aidb.memory.operation`. No `error` value; a failed operation isn't counted at all.                                                                                                                              |

### Tracing pipelines, semantic KBs, and models

These spans cover pipeline operations, semantic search, model inference and maintenance, data processing, and volume access.

| Attribute                  | Description                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `aidb.pipeline.name`       | Pipeline name, on pipeline CRUD and execution spans.                                    |
| `aidb.pipeline.id`         | Pipeline ID, on background worker batch-processing spans.                               |
| `aidb.semantic_kb.name`    | Semantic knowledge base name.                                                           |
| `aidb.model.name`          | Model name, on model inference and maintenance spans.                                   |
| `aidb.model.provider`      | The model provider or adapter used for the call.                                        |
| `aidb.hcp.model_name`      | Model name used by the remote service. It can differ from AIDB's registered model name. |
| `aidb.semantic_alias.name` | Named alias over one or more semantic knowledge bases.                                  |
| `aidb.search.top_k`        | Requested result count for a semantic knowledge base search.                            |
| `aidb.search.max_results`  | Requested result count for a memory-search tool call.                                   |
| `aidb.volume.name`         | Volume targeted by a file operation.                                                    |
| `aidb.volume.file_name`    | File targeted by a read, write, or delete operation within the volume.                  |

### Recording memory activity

Set on spans for memory and memory-session operations:

| Attribute                       | Description                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `aidb.memory.name`              | Named memory instance used by the call.                                                                              |
| `aidb.memory.provider`          | Configured memory runtime, when one is configured.                                                                   |
| `aidb.memory.namespace`         | Namespace for a memory session or message operation.                                                                 |
| `aidb.memory.actor_id`          | User or agent identity associated with the memory session.                                                           |
| `aidb.memory.session_id`        | Memory session read or written by the operation.                                                                     |
| `aidb.memory.session_closed`    | Whether the session was already closed when a close operation was requested.                                         |
| `aidb.memory.turns`             | Number of conversation turns in the memory session at initialization or read time.                                   |
| `aidb.memory.limit`             | Item or character limit applied to a session read.                                                                   |
| `aidb.memory.items`             | Number of items returned by a session read.                                                                          |
| `aidb.memory.overflow_chars`    | Number of characters removed to stay within the read's character limit.                                              |
| `aidb.memory.compacted_entries` | Number of entries combined into a summary during a session read or close.                                            |
| `aidb.memory.warnings`          | Number of non-fatal warnings during a session read.                                                                  |
| `aidb.memory.compacting`        | Whether the session read triggered a model call to summarize memory. Also appears on memory metrics when applicable. |

### Recording memory metrics

The `aidb.memory.session.operations` counter counts completed memory operations. The `aidb.memory.session.operation.duration` histogram records their duration in seconds. Their data points carry these attributes:

| Attribute                | Description                                                                                                                                              |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.memory.operation`  | `session_get`, `session_start`, or `session_end`.                                                                                                        |
| `aidb.memory.outcome`    | `ok` or `warning`. Failed operations aren't included in these metrics.                                                                                   |
| `aidb.memory.compacting` | Whether a session read triggered a model call to summarize memory. Absent for operations where this doesn't apply, such as opening or closing a session. |

### Recording registry and catalog activity

Set on spans for catalog discovery and purpose or plugin management:

| Attribute                  | Description                                                   |
| -------------------------- | ------------------------------------------------------------- |
| `aidb.catalog.name`        | Name of the catalog object being inspected.                   |
| `aidb.catalog.schema`      | Schema searched by the catalog discovery call.                |
| `aidb.catalog.object_type` | Type of object, such as a table, view, function, or sequence. |
| `aidb.purpose.name`        | Purpose being created or read.                                |
| `aidb.purpose.role`        | Postgres role assigned to a purpose when it is created.       |
| `aidb.agent_plugin.name`   | Agent plugin being created, updated, or deleted.              |

### Recording failures as logs

Failure log records can carry an `error` attribute containing the error text. This is separate from the span's `error.type` classification. When the log is emitted within a span, its trace and span IDs link it to that operation. Error text can contain sensitive data; restrict read access to the telemetry accordingly.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
