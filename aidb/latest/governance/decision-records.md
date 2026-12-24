---
title: Decision records
description: What AIDB records every time a purpose-scoped tool call is allowed or denied, and how to find a record from a denial.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/
lastModified: 2026-12-22T13:23:26+01:00
---

# Decision records

With telemetry enabled, AIDB records whether an agent's purpose-scoped SQL action was allowed or denied. Tool calls made by agents with no purpose don't produce decision records.

## Turning records on

Set the following options to store every decision record, including the records of denied calls. Decision records are emitted as OpenTelemetry spans, and by default no exporter is active.

Each database that records decisions needs its own collector slot, so set `aidb.otel_collector_slots` to the number of such databases. The example reserves one slot, for a single database. Each slot reserves `aidb.otel_collector_slot_size` of shared memory, 8 MB by default, so don't set it much higher than you need. The default of 0 slots turns the collector off. Restart Postgres after you change it. `aidb` must also be in `shared_preload_libraries`:

```sql
ALTER SYSTEM SET aidb.otel_collector_slots = 1;
```

Then, in each database:

```sql
ALTER DATABASE your_database SET aidb.otel_client = 'database';
ALTER DATABASE your_database SET aidb.otel_collector_enabled = on;
```

With `aidb.otel_client = 'database'` alone, AIDB stores each record in the transaction of the call that produced it. A denied call raises an error and rolls back, so its record rolls back too, and AIDB can't store records in a read-only transaction. The internal collector stores them in a transaction of its own. See [Storing telemetry through the collector](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#storing-telemetry-through-the-collector) for the collector's slots, modes, and counters.

AIDB reads `aidb.otel_client` and `aidb.otel_collector_enabled` once, when a backend first records telemetry, so a change reaches new sessions only. Set `aidb.otel_collector_enabled` for the database or the instance, because a session-level setting doesn't start a collector.

Only the `database` exporter writes records into `aidb_otel.traces`, where you can query them in SQL. The other exporter choices, `noop` (the default, which discards everything), `stdout`, and `log`, send the same spans elsewhere or nowhere.

The same `aidb.otel_client` setting also controls the other OpenTelemetry spans AIDB emits for agent and tool activity. This page covers only purpose decision records.

## Reading records

Reading `aidb_otel.traces` requires the `aidb_governance` role or an explicit grant:

```sql
GRANT aidb_governance TO your_admin;
```

`aidb_users` has no privileges on the `aidb_otel` schema, so it can't read any table in it. AIDB writes telemetry as the extension owner.

For EDB Agent Governance, use a dedicated read-only role with explicit grants instead. The `aidb_governance` role also allows purpose management and retention cleanup, which the dashboard doesn't need. See [Creating the viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role).

## What's in a record

Each record is a span named `purpose_decision`, carrying these attributes:

| Attribute                               | Description                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.agent.decision.decision_id`       | A UUID minted for this decision. Appears in a [denial's error message](#finding-the-record-from-a-denial).                                                                                                                                                                                                                                         |
| `aidb.agent.decision.action_status`     | `allowed` or `denied`.                                                                                                                                                                                                                                                                                                                             |
| `aidb.agent.decision.interaction_point` | Always `sql_exec`.                                                                                                                                                                                                                                                                                                                                 |
| `aidb.agent.decision.principal`         | The calling user's Postgres identity, captured before switching to the purpose's role.                                                                                                                                                                                                                                                             |
| `aidb.agent.decision.agent_role`        | The role the purpose resolved to.                                                                                                                                                                                                                                                                                                                  |
| `aidb.agent.decision.purpose_version`   | The version of the effective purpose that resolved to `agent_role`. See [Finding the role a purpose had at decision time](#finding-the-role-a-purpose-had-at-decision-time).                                                                                                                                                                       |
| `aidb.agent.kind`                       | `internal` for an agent that AIDB runs, or `external` for a registered external agent.                                                                                                                                                                                                                                                             |
| `gen_ai.agent.id`                       | The agent's ID. For an external agent, the `id` of its registration.                                                                                                                                                                                                                                                                               |
| `gen_ai.agent.name`                     | The agent's name. For an external agent, the name of its registration.                                                                                                                                                                                                                                                                             |
| `aidb.agent.decision.system_user`       | For an external agent's call, the authenticated identity of the session as `method:identity`, such as an OAuth subject or a certificate name. Several identities can map to one login, so this shows who made the call. Absent when the method that authenticated the session doesn't report an identity, such as a `trust` line in `pg_hba.conf`. |
| `aidb.agent.decision.denial_reason`     | Present only when `action_status = denied`.                                                                                                                                                                                                                                                                                                        |
| `db.query.text`                         | The SQL text the agent's tool call submitted, present whenever that text is known — including on a denial recorded before the statement reached Postgres. See [Seeing the attempted SQL](#seeing-the-attempted-sql).                                                                                                                               |

`denial_reason` is one of:

| Value                     | Meaning                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `role_not_found`          | The purpose's role doesn't exist — for example, it was dropped after the purpose was registered against it.                                                                                                                                                                                                                                             |
| `not_role_member`         | The caller of `agent_converse` isn't a member of the resolved role.                                                                                                                                                                                                                                                                                     |
| `engine_privilege_denied` | Postgres blocked execution with a privilege error (`42501`), such as a missing object grant or a row-level security restriction.                                                                                                                                                                                                                        |
| `escalation_blocked`      | A privilege-escalation attempt was blocked — either by the engine after the role was assumed (`RESET ROLE`, `SET ROLE`, `SET SESSION AUTHORIZATION`, or any other privilege-gated GUC without a `pg_parameter_acl` grant), or pre-execution, before the statement ever reached Postgres (a bare `RESET ROLE`, `RESET ALL`, or `DISCARD ALL` tool body). |
| `pre_execution_rejected`  | The SQL provided to the tool failed pre-execution validation.                                                                                                                                                                                                                                                                                           |

A call by an external agent can also be denied for the reasons that the [External agents reference](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/#understanding-refusals) lists, such as `registration_revoked` or `purpose_role_not_allowed`. These calls record `aidb.agent.kind` as `external`, and the error returned to the caller names the `decision_id`.

The denial reason is set based on whichever error actually stopped the statement, not everything the statement attempted. Postgres executes a statement single-pass and halts at the first error it raises, so an escalation attempt nested inside a function call, subquery, or `DO` block is never reached if something else in the same statement fails first:

- If the earlier failure is itself SQLSTATE `42501` from an ordinary object-ACL check, the decision is recorded as `engine_privilege_denied`, not `escalation_blocked`.
- If the earlier failure is a pre-execution rejection, the decision is recorded as `pre_execution_rejected` unless the rejected statement contains an identity-switch attempt at the top level, in which case the decision is recorded as `escalation_blocked`.

In both cases, use the recorded SQL in `db.query.text` to inspect what the agent attempted.

### Effective purpose, relations, and purpose version

A decision record names the effective purpose used for the decision. This can differ from the agent's configured purpose when a delegated agent runs under its caller's purpose.

A record also lists the relations referenced by the SQL statement and gives detail about PostgreSQL privilege errors. See [Relation and denial attributes](#relation-and-denial-attributes).

A record names the version of the effective purpose. Each purpose change is stored in [`aidb.purpose_history`](https://www.enterprisedb.com/docs/aidb/latest/reference/purposes/#aidbpurpose_history), and a decision's `purpose_version` identifies which version it ran under.

AIDB resolves the role once per agent run, so every decision in a run names the same version, even if the purpose changes during the run. Separate calls in one conversation resolve the role again and can name different versions.

A record keeps the fields it was written with. A record without `purpose_version` can't show which version of the purpose applied to it. For field names, limits, and availability, see [Decision attributes](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#recording-purpose-enforcement-decisions).

## Finding the role a purpose had at decision time

A decision record names a purpose and the version of that purpose. Join the purpose name and version to `aidb.purpose_history` to see the role, description, and change details in force for that decision:

```sql
SELECT t.decision_id, h.role, h.description, h.valid_from, h.valid_to, h.changed_by
FROM aidb_otel.traces t
CROSS JOIN LATERAL (
    SELECT max(a->'value'->>'stringValue') FILTER (WHERE a->>'key' = 'aidb.agent.decision.effective_purpose') AS purpose,
           max(a->'value'->>'intValue')    FILTER (WHERE a->>'key' = 'aidb.agent.decision.purpose_version')   AS version
    FROM jsonb_array_elements(t.payload_json->'resourceSpans'->0->'scopeSpans'->0->'spans'->0->'attributes') a
) s
JOIN aidb.purpose_history h ON h.name = s.purpose AND h.version = s.version::int
WHERE t.decision_id = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  AND t.source = 'internal';
```

Keep these points in mind when you use the query:

- OTLP JSON stores 64-bit integers as strings, so the query reads `intValue` as text and casts it to `int`.
- The query reads `payload_json`. With `aidb.otel_client_storage_format = 'binary'`, `payload_json` is `NULL` and the query returns no rows. To resolve decisions in SQL, use `'json'` or `'both'`.
- The query returns no rows for a record that has no `purpose_version`.
- The result shows the role the purpose resolved to, not the privileges that role held at decision time. To establish what a decision could access, combine the result with a log of `GRANT` and `REVOKE` statements, for example from pgAudit or EDB Audit. See [Understanding what the history records](https://www.enterprisedb.com/docs/aidb/latest/reference/purposes/#understanding-what-the-history-records).

## Finding unused permissions

`aidb_otel.read_unused_permissions()` lists the tables and views that an agent's purpose role can access but that none of the agent's allowed decisions referenced in a time window. Use the list to find grants that the role might not need. EDB Agent Governance shows the same list.

The function checks the agent's current purpose and role, and the role's privileges now, including privileges it inherits and column privileges. A table counts as used only when a decision referenced it directly. It's available to members of `aidb_governance`, and it runs with the caller's privileges.

| Parameter         | Type        | Description                                                     |
| ----------------- | ----------- | --------------------------------------------------------------- |
| `requested_agent` | UUID        | The agent's `id` from `aidb.agents`.                            |
| `window_from`     | TIMESTAMPTZ | Start of the window, inclusive.                                 |
| `window_to`       | TIMESTAMPTZ | End of the window, exclusive. Must be later than `window_from`. |

The function returns one row with two columns:

- `objects` — The unused tables and views, as schema-qualified names.
- `reason` — `NULL` when the list is complete. Otherwise, `objects` is empty and `reason` says why:
  - `purpose_unavailable` — The agent's purpose or its role doesn't exist.
  - `attribution_unavailable` — AIDB can't match the agent's decision records to the agent.
  - `incomplete_evidence` — Some decisions in the window don't record every referenced table.

The function returns no rows when no agent has that ID.

```sql
SELECT reason, objects
FROM aidb_otel.read_unused_permissions(
    (SELECT id FROM aidb.agents WHERE name = 'billing_agent'),
    now() - interval '7 days',
    now()
);
```

```output title="Output"
 reason |              objects
--------+-----------------------------------
        | {public.invoices,public.receipts}
(1 row)
```

## Relation and denial attributes

Decision records carry two groups of attributes that help explain a decision. Each attribute is listed in [Decision attributes](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#recording-purpose-enforcement-decisions).

- The relation attributes (`referenced_relations` and `referenced_relations_total`) describe the statement, and appear on allowed and denied decisions.

- The denial attributes (`denial_class`, `denial_funcname`, `denial_message`, and `db.response.status_code`) describe the PostgreSQL error, and appear only on a denial that PostgreSQL raises.

A denial that AIDB itself rejects before the statement reaches PostgreSQL (`role_not_found`, `not_role_member`, `pre_execution_rejected`, and an `escalation_blocked` found by AIDB's validator) carries neither group, because PostgreSQL never analyzed or executed the statement.

An allowed decision carries the relation attributes and no denial attributes, including when the call failed for a reason other than a privilege check.

### Referenced relations

`referenced_relations` lists the relations the statement named, after PostgreSQL resolved the names for the agent's role and `search_path`. Each entry is a schema-qualified name, quoted where SQL requires it. Relations are listed once even if the statement uses them several times, and the order is not part of the contract.

The list includes tables, partitioned tables, views, materialized views, foreign tables, and sequences read as relations. It includes relations in subqueries, `UNION` branches, CTEs, `EXPLAIN`, and expressions such as `WHERE x IN (SELECT ...)`. Temporary relations appear under their `pg_temp_N` schema. Relations in `pg_catalog` and `information_schema` are listed like any other relation.

> **Important**
>
> The list records only the relations named in the statement. It is not a list of everything the agent read during the statement, and it does not say which relation PostgreSQL denied access to. To see what was refused, read `denial_message`.

An empty array means the statement was analyzed and named no relations, for example `SELECT 1`. If the attribute is missing, no analysis exists for the statement, which is different from naming no relations. See [Limitations](#limitations).

On EDB Postgres Advanced Server, a synonym is recorded as its target table. Oracle compatibility objects appear under the `sys` schema, for example `sys.dual`.

The array is cut by whole names so that it stays valid JSON and fits in 5 KB. When the array has fewer entries than `referenced_relations_total`, the array is partial.

### Limiting what an agent can submit

Use [custom SQL tools](https://www.enterprisedb.com/docs/aidb/latest/tools/custom-sql-tools/) instead of `run_sql_query`. A custom SQL tool runs a stored query with typed parameters, and the role needs no privileges on functions in the `aidb` schema.

### Denial class

`denial_class` is the category of a denial, derived from the name of the PostgreSQL C function that raised the error. `denial_funcname` holds the function name itself.

| `denial_class`         | `denial_funcname`                                                                                             | Meaning                                                                                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `object_privilege`     | `aclcheck_error`, `aclcheck_error_col`                                                                        | An ACL or ownership check denied access.                                                                                                                                                                                                   |
| `sequence_privilege`   | `nextval_internal`, `currval_oid`, `lastval`, `do_setval`, `pg_sequence_parameters`, `pg_sequence_last_value` | A sequence function denied access. `pg_sequence_last_value` raises on PostgreSQL 14 to 17 only.                                                                                                                                            |
| `rls_policy`           | `ExecWithCheckOptions`                                                                                        | A row failed a row-level security policy expression.                                                                                                                                                                                       |
| `rls_setting`          | `check_enable_rls`                                                                                            | `row_security` is off while a policy applies. No policy refused anything.                                                                                                                                                                  |
| `raised_by_user_code`  | `exec_stmt_raise`                                                                                             | A PL/pgSQL or SPL `RAISE` statement. A function the agent called wrote the message.                                                                                                                                                        |
| `rebuilt_by_pl`        | `PLy_elog_impl`                                                                                               | PL/Python rebuilt the error and the original site is lost.                                                                                                                                                                                 |
| `escalation`           | `set_config_option`, `set_config_option_ext`, `set_config_with_handle`, `call_string_check_hook`              | An attempt to change a setting that the agent's role may not change. The decision's `denial_reason` is `escalation_blocked` for the `set_config_*` functions. A denial raised by `call_string_check_hook` keeps `engine_privilege_denied`. |
| `restricted_operation` | `CheckRestrictedOperation`, `PerformCursorOpen`                                                               | AIDB's restricted execution context refused a command such as `PREPARE`, `LISTEN`, `DISCARD`, or `DECLARE ... WITH HOLD`. The decision's `denial_reason` stays `engine_privilege_denied`.                                                  |
| `other`                | any other function                                                                                            | Includes large-object, `COPY`, backend-signalling and DDL-only checks.                                                                                                                                                                     |

A function name that is not in the table has class `other`. If PostgreSQL reports no function name, `denial_funcname` is absent and the class is `other`.

> **Note**
>
> The function that raises a `set_config_option` denial differs by version: `set_config_option` itself on PostgreSQL 14, `set_config_option_ext` on PostgreSQL 15 and 16, and `set_config_with_handle` on PostgreSQL 17 and 18. The class is the same.

### Error message and SQLSTATE

`denial_message` is the primary message of the PostgreSQL error, as PostgreSQL wrote it, in the server's `lc_messages` language. It is cut from the end at 5 KB, like `db.query.text`. It does not include the `[decision_id=...]` marker that the caller sees. It names at most one object, without a schema.

`db.response.status_code` is `42501` for every denial that carries the denial attributes, including a `42501` that a user function itself raised.

When `denial_class` is `raised_by_user_code`, a function the agent called wrote the message, and `denial_funcname` is not a PostgreSQL privilege check.

> **Warning**
>
> `denial_message` is PostgreSQL's text and can contain row data if a user function or PostgreSQL extension includes row values in the message. Anyone who can read `aidb_otel.traces` can read it, such as a holder of the `aidb_governance` role or a read-only viewer role. The agent also receives the same message content.

## Limitations

The relation and denial attributes describe what PostgreSQL reports. They don't always give a complete picture of what happened, for the reasons described in this section.

### Permission errors in functions that are not recorded as denials

In the following two cases, the agent's statement can be refused access to an object but the decision record does not show a denial:

- If a function catches the denial and continues, the error never reaches AIDB, so the decision is recorded as `allowed`.

- PL/Perl and PL/Tcl convert a denial to SQLSTATE `38000`. The call fails and the error does reach AIDB, but AIDB doesn't see a privilege error (`42501`). The decision is `allowed` with a failed call.

### Queried objects that are missing from `referenced_relations`

`referenced_relations` lists the relations the top-level statement named. It is not a record of everything the statement read, and it does not say which relation PostgreSQL refused. The following objects are never included in `referenced_relations`:

- Relations used inside functions that the statement calls.

- Relations read by SQL that is built and run while the statement executes, for example `query_to_xml('SELECT * FROM t', true, false, '')`, `ts_stat`, `ts_rewrite`, `EXECUTE` in a PL/pgSQL function, and a call to `aidb.run_sql_query` inside the statement.

- Relations passed to functions as arguments, for example `table_to_xml` and `database_to_xml`.

- Relations behind a view. The list only includes the view named in the SQL provided by the agent.

- Partitions and inheritance children. Only the parent the statement named appears.

- Relations in row-level security policy expressions, rule actions, trigger bodies, and foreign-key targets.

- Sequences used through `nextval`, `currval`, and similar functions.

- Functions that the statement calls.

A governed tool call records one decision, so SQL that runs nested inside the statement records no decision of its own. `db.query.text` shows that SQL only if the statement contains it literally and the text fits in 5 KB.

The list is also partial when it is cut to 5 KB. See [Referenced relations](#referenced-relations).

### Missing attributes

Which attributes a decision record carries depends on how far the statement got.

- The relation attributes (`referenced_relations` and `referenced_relations_total`) appear once PostgreSQL has resolved the names in the statement.

- The denial attributes (`denial_class`, `denial_funcname`, `denial_message`, and `db.response.status_code`) appear when PostgreSQL raised a privilege error.

If `referenced_relations` is an empty array, the statement named no relations. If the attribute is missing, AIDB has no relation information for that decision.

The following table shows which attributes each outcome carries, in the order the statement moves through AIDB and PostgreSQL.

| How far the statement got              | Outcome                                                                       | Relation attributes | Denial attributes              |
| -------------------------------------- | ----------------------------------------------------------------------------- | ------------------- | ------------------------------ |
| Rejected before reaching PostgreSQL    | Denied by AIDB                                                                | Absent              | Absent                         |
| Failed while PostgreSQL resolved names | Denied, for example the role lacks `USAGE` on a schema named in the statement | Absent              | Present                        |
| Failed while PostgreSQL resolved names | Allowed, with a failed call, for example the relation does not exist          | Absent              | Absent                         |
| Names resolved                         | Allowed                                                                       | Present             | Absent                         |
| Names resolved                         | Allowed, and the call failed for a reason other than a privilege check        | Present             | Absent, including the SQLSTATE |
| Names resolved                         | Denied by PostgreSQL                                                          | Present             | Present                        |

## Finding the record from a denial

A denied caller's error carries the decision id inline for cross-referencing against governance logs:

```text
Tool error: current user is not a member of role 'sales_tickets_rw'; refusing to switch [decision_id=3fa85f64-5717-4562-b3fc-2c963f66afa6]
```

## Seeing what happened during a denied call

AIDB reports what happens during an operation as log records, not span events, so the `events` array of a span is empty. To see the log records for denied decisions, join `aidb_otel.logs` to `aidb_otel.traces` on `trace_id` and `span_id`:

```sql
SELECT l.recorded_at, l.payload_json
FROM aidb_otel.logs l
JOIN aidb_otel.traces t USING (trace_id, span_id)
WHERE t.decision_status = 'denied'
  AND t.source = 'internal'
ORDER BY l.recorded_at;
```

For why AIDB uses logs instead of span events, see [Schemas](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#schemas).

## Seeing the attempted SQL

A `purpose_decision` record carries the attempted SQL directly, in its own `db.query.text` attribute — including on a denial rejected before execution, such as an `escalation_blocked` or `pre_execution_rejected` case. That text is truncated from the end at 5 KB.

By default, recorded SQL keeps bound parameter placeholders (`$1`, `$2`, ...) without their values. Set `aidb.otel_capture_query_parameters = on` to include bound values in a comment before the SQL:

```sql
SET aidb.otel_capture_query_parameters = on;
```

This setting doesn't redact literal values already written in SQL or sensitive values in database error messages. Those can still be recorded when parameter capture is off.

## Querying aidb\_otel.traces

`aidb_otel.traces` stores one row per span, with a JSON payload, a protobuf payload, or both. The following query uses `payload_json` and therefore requires `aidb.otel_client_storage_format = 'json'` (the default) or `'both'` when the record is written. See [Storage format](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#configuring-storage-format).

```sql
SELECT
    payload_json->'resourceSpans'->0->'scopeSpans'->0->'spans'->0->>'name' AS span_name,
    (
        SELECT attr->'value'->>'stringValue'
        FROM jsonb_array_elements(payload_json->'resourceSpans'->0->'scopeSpans'->0->'spans'->0->'attributes') attr
        WHERE attr->>'key' = 'aidb.agent.decision.denial_reason'
    ) AS denial_reason
FROM aidb_otel.traces
WHERE payload_json->'resourceSpans'->0->'scopeSpans'->0->'spans'->0->>'name' = 'purpose_decision'
ORDER BY id DESC
LIMIT 10;
```

Add `source = 'internal'` to decision queries to exclude decisions reported by external telemetry senders. See [Common columns](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#common-columns).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
