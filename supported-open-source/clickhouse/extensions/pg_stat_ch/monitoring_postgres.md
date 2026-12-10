---
title: Monitoring Postgres with pg_stat_ch
description: Capture per-query execution telemetry from Postgres and analyze it in ClickHouse using the pg_stat_ch extension.
product: pg_stat_ch
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/monitoring_postgres/
lastModified: 2026-12-07T17:08:06Z
---

# Monitoring Postgres with pg\_stat\_ch

Query the per-query telemetry that pg\_stat\_ch exports to ClickHouse® to find slow queries, diagnose cache and disk-spill pressure, track WAL volume and JIT overhead, attribute load by application, track errors, and spot parallel query starvation. Before you start, [install pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/installing/) and confirm that events are flowing to ClickHouse.

## Understanding the ClickHouse® schema

pg\_stat\_ch exports telemetry to ClickHouse in two layers: raw events in `events_raw`, and materialized views that pre-aggregate those events for faster dashboard queries.

### Understanding events\_raw

Every statement captured on the Postgres side lands as one row in `pg_stat_ch.events_raw` in ClickHouse. Each row carries:

- Identity fields: database, user, application name, client address
- Timing: start timestamp and duration
- Row counts
- Buffer cache activity: shared, local, and temp block hits, reads, and writes
- WAL volume
- CPU and JIT compilation time
- Error details, when the statement failed

Other columns such as `instance_ubid`, `server_role`, and `region` are unpopulated and stay empty for self-hosted deployments. See the [events schema reference](https://pg-stat-ch.clickhouse.com/reference/events-schema) from the pg\_stat\_ch documentation for every column, though it documents an older revision of the schema and uses different column names than the ones on this page.

You can query the raw events directly for ad hoc investigation:

```sql
-- in ClickHouse
SELECT ts, db_operation, duration_us, rows, query_text
FROM pg_stat_ch.events_raw
ORDER BY ts DESC
LIMIT 20;
```

This example pulls the 20 most recent statements, with when each ran, its command type, how long it took, how many rows it touched, and its query text.

> **Note**
>
> pg\_stat\_ch doesn't identify which tables a query references, so it can't answer which queries accessed a given table, the way plan-based tools can. I/O timing fields, such as `shared_blk_read_time_us`, require `track_io_timing` enabled on the Postgres instance. Without it, these fields report zero.

Query text is truncated at a configurable limit (2 KB by default) to bound event size. For longer queries, join on `query_id` against `pg_stat_statements` for the full text.

### Querying pre-aggregated views

Query the materialized views layered on top of `events_raw` for dashboards, rather than recomputing percentiles and rollups from raw events on every query, an approach that grows costly at volume:

- A per-query, time-bucketed view (`query_stats_5m`), giving call counts, average duration, and latency percentiles by query and command type
- A per-application and per-user view (`db_app_user_1m`), for identifying which application or user is generating the most load or errors
- A recent-errors view (`errors_recent`), filtered to failed statements for incident investigation

See the [materialized views reference](https://pg-stat-ch.clickhouse.com/reference/materialized-views) from the pg\_stat\_ch documentation for additional views and analytics patterns.

For example, this query ranks your ten worst-performing query and command type combinations by p99 latency, using the matching `-Merge` function to read the aggregate columns in `query_stats_5m`:

```sql
-- in ClickHouse
SELECT
    query_id,
    db_operation,
    countMerge(calls_state) AS calls,
    round(sumMerge(duration_sum_state) / countMerge(calls_state) / 1000, 2) AS avg_ms,
    round(quantilesTDigestMerge(0.95, 0.99)(duration_q_state)[1] / 1000, 2) AS p95_ms,
    round(quantilesTDigestMerge(0.95, 0.99)(duration_q_state)[2] / 1000, 2) AS p99_ms
FROM pg_stat_ch.query_stats_5m
GROUP BY query_id, db_operation
ORDER BY p99_ms DESC
LIMIT 10;
```

## Monitoring common scenarios

Most performance questions follow the same shape: aggregate from a materialized view to spot the outlier, then drill into `events_raw` for specifics. The [monitoring queries guide](https://pg-stat-ch.clickhouse.com/guides/monitoring-queries) from the pg\_stat\_ch documentation has further recipes along the same lines.

### Finding slow queries

Combine an aggregated view with a drill-down into `events_raw` to go from a slow `query_id` to the exact SQL and application responsible. Take the slowest `query_id` from [the p99 ranking query](#querying-pre-aggregated-views), then pull the matching raw events:

```sql
-- in ClickHouse
SELECT app, query_text, duration_us
FROM pg_stat_ch.events_raw
WHERE query_id = <id from previous query>
ORDER BY ts DESC
LIMIT 5;
```

> **Tip**
>
> This approach, which combines aggregating to find an outlier, then drilling into `events_raw` for detail, extends to other cases as well: buffer cache efficiency, using `shared_blks_hit` and `shared_blks_read`, WAL generation, using `wal_bytes`, and error tracking, using `err_sqlstate` and `err_message`.

### Diagnosing cache and disk-spill pressure

Find individual executions with the most disk reads:

```sql
-- in ClickHouse
SELECT
    ts,
    query_id,
    shared_blks_read,
    shared_blks_hit,
    round(100 * shared_blks_read / (shared_blks_hit + shared_blks_read), 2) AS miss_pct,
    temp_blks_written,
    duration_us / 1000 AS ms,
    substring(query_text, 1, 100) AS query_preview
FROM pg_stat_ch.events_raw
WHERE shared_blks_read > 100
  AND ts > now() - INTERVAL 1 HOUR
ORDER BY shared_blks_read DESC
LIMIT 20;
```

A high `miss_pct` on a row points to a cache miss, the working set no longer fits in memory. A non-zero `temp_blks_written` on that same row points to disk spill instead, a sort or hash operation exceeded `work_mem` and wrote temp file blocks to disk.

### Tracking WAL footprint

Track WAL generation per minute to catch a write-heavy query before it becomes replication lag:

```sql
-- in ClickHouse
SELECT
    toStartOfMinute(ts) AS bucket,
    sum(wal_bytes) AS total_wal_bytes,
    round(sum(wal_bytes) / 1048576, 2) AS wal_mb,
    sum(wal_fpi) AS full_page_images
FROM pg_stat_ch.events_raw
WHERE db_operation IN ('INSERT', 'UPDATE', 'DELETE')
  AND ts > now() - INTERVAL 24 HOUR
GROUP BY bucket
ORDER BY bucket;
```

### Analyzing JIT overhead

Compare JIT compilation time against total execution time to determine whether it improves performance:

```sql
-- in ClickHouse
SELECT
    query_id,
    count() AS executions,
    round(avg(duration_us) / 1000, 2) AS avg_total_ms,
    round(avg(jit_generation_time_us + jit_inlining_time_us +
              jit_optimization_time_us + jit_emission_time_us) / 1000, 2) AS avg_jit_ms,
    round(100 * avg(jit_generation_time_us + jit_inlining_time_us +
                    jit_optimization_time_us + jit_emission_time_us) /
          greatest(avg(duration_us), 1), 1) AS jit_pct_of_total
FROM pg_stat_ch.events_raw
WHERE jit_functions > 0
  AND ts > now() - INTERVAL 24 HOUR
GROUP BY query_id
HAVING avg_jit_ms > 10
ORDER BY jit_pct_of_total DESC
LIMIT 10;
```

If `jit_pct_of_total` runs high for a frequently run query, consider raising `jit_above_cost` to skip JIT for it.

### Attributing load by application

Rank applications by total query time to find the heaviest consumer:

```sql
-- in ClickHouse
SELECT
    app,
    countMerge(calls_state) AS total_queries,
    round(sumMerge(duration_sum_state) / 1000000, 2) AS total_seconds,
    round(quantilesTDigestMerge(0.95, 0.99)(duration_q_state)[2] / 1000, 2) AS p99_ms,
    sumMerge(errors_sum_state) AS errors
FROM pg_stat_ch.db_app_user_1m
WHERE bucket >= now() - INTERVAL 24 HOUR
GROUP BY app
ORDER BY total_seconds DESC;
```

### Tracking errors

Break failed statements down by `SQLSTATE` to spot the most common failure:

```sql
-- in ClickHouse
SELECT
    err_sqlstate,
    count() AS errors,
    uniq(query_id) AS unique_queries,
    any(err_message) AS sample_message
FROM pg_stat_ch.events_raw
WHERE err_elevel >= 21
  AND ts > now() - INTERVAL 24 HOUR
GROUP BY err_sqlstate
ORDER BY errors DESC;
```

`err_elevel` encodes Postgres severity as a number, documented in the [events schema reference](https://pg-stat-ch.clickhouse.com/reference/events-schema#error-level-values) from the pg\_stat\_ch documentation: `19` is `WARNING`, `21` is `ERROR`, `22` is `FATAL`, and `23` is `PANIC`. Filtering on `err_elevel >= 21` excludes warnings and keeps only actual errors.

### Spotting parallel query starvation

Find queries that planned for parallelism but didn't get the workers, available on Postgres 18 and later:

```sql
-- in ClickHouse
SELECT
    query_id,
    db_operation,
    count() AS executions,
    round(avg(parallel_workers_planned), 1) AS avg_planned,
    round(avg(parallel_workers_launched), 1) AS avg_launched,
    round(avg(parallel_workers_planned - parallel_workers_launched), 1) AS avg_missed
FROM pg_stat_ch.events_raw
WHERE parallel_workers_planned > parallel_workers_launched
  AND ts > now() - INTERVAL 24 HOUR
GROUP BY query_id, db_operation
ORDER BY avg_missed DESC
LIMIT 10;
```

If `avg_missed` stays high, consider raising `max_parallel_workers` or `max_worker_processes`.

## Next steps

- [ClickHouse server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/): configure and operate the ClickHouse side.
- [pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/): query ClickHouse tables directly from Postgres.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
