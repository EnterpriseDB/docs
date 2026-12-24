---
title: Connecting an EDB Postgres AI database
description: For database administrators preparing a Postgres database that runs the aidb extension so its AI agent telemetry appears in EDB Agent Governance — enabling telemetry, creating the viewer role, and registering the database as an instance.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/
lastModified: 2026-12-24T08:29:31Z
---

# Connecting an EDB Postgres AI database

Connect EDB Agent Governance to a Postgres database that runs the `aidb` extension so the viewer can read its AI agent telemetry directly. With telemetry enabled, `aidb` stores spans and log records in the `aidb_otel` schema. The viewer groups recorded activity into sessions, shows each step, and highlights governance decisions. No log pipeline, Hybrid Manager, or Loki is involved. See [Understanding what the dashboard shows](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/#understanding-what-the-dashboard-shows) for the data the viewer uses.

Connect the database in this order:

1. Meet the [prerequisites](#prerequisites).
2. [Enable telemetry](#enabling-telemetry-on-the-source-database) on the source database.
3. [Create the viewer role](#creating-the-viewer-role).
4. [Register the database](#registering-the-database-as-an-instance) as an instance.
5. [Troubleshoot](#troubleshooting) any connection messages.

## Prerequisites

Before you register a database:

- Install and run the EDB Agent Governance viewer. See [Installing](https://www.enterprisedb.com/docs/agent-governance/latest/installing/).

- Install and configure EDB Postgres AI (`aidb` extension) [7.7.0](https://www.enterprisedb.com/docs/aidb/latest/release-notes/7/aidb_7.7.0_rel_notes/) or later on the source database. See [Installing AIDB](https://www.enterprisedb.com/docs/aidb/latest/install/) and [Configuring AIDB](https://www.enterprisedb.com/docs/aidb/latest/install/configure/).

  - Add `aidb` to `shared_preload_libraries`.

  - Run `CREATE EXTENSION aidb CASCADE` in the database the agents use.

  - Don't use an earlier version. Earlier versions store telemetry in a different `aidb_otel` layout that the viewer doesn't read, and the viewer reports them as Unsupported aidb\_otel schema. See [Troubleshooting](#troubleshooting).

- Allow network connectivity from the viewer's backend to the Postgres server. Source databases usually use private addresses, so the `bff.aidbBlockPrivate` chart value is `false` by default. See [Controlling private network egress](https://www.enterprisedb.com/docs/agent-governance/latest/administration/#controlling-private-network-egress) and [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

- Enable TLS on the Postgres server with a certificate valid for the host name in the connection string. Use `sslmode=verify-ca` or `sslmode=verify-full` in the connection string; the viewer accepts no other values. See [Protecting the network](https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/#protecting-the-network).

- Get superuser access to the source database to run the one-time steps in [Enabling telemetry on the source database](#enabling-telemetry-on-the-source-database) and [Creating the viewer role](#creating-the-viewer-role). The viewer itself never needs these rights.

### Choosing an aidb version

Check which features your `aidb` version supports and which Postgres versions it runs on. For the full compatibility matrix, see [Compatibility](https://www.enterprisedb.com/docs/aidb/latest/compatibility/) in the AIDB documentation. Upgrade to get the features you need:

| `aidb` version  | Supported Postgres versions                                                                  | What it enables                                                                                                                                                                                                                                                                                                                                                                                       | Without it                                                                                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7.9.0 or later  | 14–18. Version 7.9.x works with server versions released before 12 Nov 2026.                 | Governance evidence for each statement: the referenced database objects and, when PostgreSQL refused the statement for lack of privileges, the Denial Class, Denial Message, and SQLSTATE. Source filtering: the viewer shows only the records `aidb` marks as internal and excludes telemetry ingested from outside. Records that predate the upgrade stay visible, but their origin isn't verified. | On 7.7 and 7.8, the session page doesn't show the evidence fields. The viewer shows everything in the database, and the audit report's `provenance_note` says it can't verify the source of its records. |
| 7.10.0 or later | 14–18, on server minor versions 18.7+, 17.12+, 16.16+, 15.20+, or 14.25+.                    | Token usage per agent on the Behavior tab.                                                                                                                                                                                                                                                                                                                                                            | The Tokens in / out column stays empty, because earlier versions don't record token counts.                                                                                                              |
| 7.11.0 or later | The same as 7.10.0.                                                                          | Schema-qualified names in Objects in Denied Queries, and agent statistics read from columns that `aidb` maintains.                                                                                                                                                                                                                                                                                    | The viewer uses the earlier method, which it also uses for any period that includes rows written before the upgrade.                                                                                     |
| 7.11.0 or later | 18 only: PostgreSQL 18, EDB Postgres Advanced Server 18, or EDB Postgres Extended Server 18. | Auditing external agents. See [Auditing external agents](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-external-agents).                                                                                                                                                                                                                                                 | The viewer can't audit external agents.                                                                                                                                                                  |

## Enabling telemetry on the source database

Set the `aidb.otel_client` parameter to `database` so that `aidb` writes spans. The default is `noop`, which writes nothing.

1. Turn on telemetry for the server:

   ```sql
   ALTER SYSTEM SET aidb.otel_client = 'database';
   SELECT pg_reload_conf();
   ```

   To enable it for one database only, use `ALTER DATABASE <db> SET aidb.otel_client = 'database';` instead.

2. Recycle the agent backends. The parameter is captured once per Postgres backend at its first instrumented call. Reconnect the applications that run agents, or recycle their connection pool, so new sessions pick up the value. Backends that were already running keep the old value.

> **Note**
>
> The parameter is `SUSET`: a superuser, or a role granted `SET` on the parameter, can change it. Like the other `aidb.*` parameters, set it in `postgresql.conf` or with `ALTER SYSTEM`, and no restart is required. The full list of OpenTelemetry parameters is in [Configuring AIDB — OpenTelemetry tracing](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#opentelemetry-tracing).

> **Note**
>
> Don't set client roles to read-only if MCP clients call your agents. `aidb` doesn't store telemetry for read-only client roles. See [Auditing agents called over MCP](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-agents-called-over-mcp).

> **Note**
>
> `aidb` also ships two optional background workers, both off by default: an [exporter](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#exporter-background-worker) that forwards stored rows to an external OTLP collector, and a [cleaner](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#cleaner-background-worker) that deletes rows older than a retention window. Neither changes what the viewer reads. Turn on the cleaner if you don't want telemetry to grow without bound; the viewer handles rows disappearing between page loads.

### Enabling the telemetry collector for external agents

Turn on the `aidb` telemetry collector if you audit external agents. `aidb` rolls back a call it refuses, so the refusal's governance decision is stored only by the collector. Without it, the viewer shows an external agent's allowed calls and none of its denials. The collector needs:

- `aidb` in `shared_preload_libraries`.
- `aidb.otel_collector_slots` above 0. The default is 0, and changing it requires a restart.
- `aidb.otel_collector_enabled` set to `on` for the database.

See [Auditing external agents](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-external-agents) and [Understanding the unrecorded external denials warning](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#understanding-the-unrecorded-external-denials-warning).

## Creating the viewer role

Create a dedicated login role named `governance_viewer` with [read-only access to `aidb_otel.traces` and `aidb_otel.logs`](#granting-access-to-telemetry). To use the **Roster** tab, also [grant the role read access to the `aidb` agent catalog](#granting-access-for-the-roster-tab) and, for external agents, to the external registrations. Then [query the telemetry tables as the role](#verifying-the-viewer-role) to confirm that the grants work.

### Granting access to telemetry

Create a dedicated login role with read-only access to `aidb_otel.traces` and `aidb_otel.logs`. Add the catalog grants below if you use the Agents roster. Don't use a superuser, the `aidb` owner, or the role agents run as. The backend stores the connection string and any client certificate server-side. Grant only the access listed below.

Run this in the database the agents use, replacing `<db>` with its name. Set the password interactively with `\password` so it doesn't end up in a script or shell history:

```sql
CREATE ROLE governance_viewer LOGIN;
\password governance_viewer
GRANT CONNECT ON DATABASE <db> TO governance_viewer;
GRANT USAGE ON SCHEMA aidb_otel TO governance_viewer;
GRANT SELECT ON aidb_otel.traces, aidb_otel.logs TO governance_viewer;
```

Don't grant this role `aidb_users`, `aidb_governance`, write privileges, or administration rights. `aidb_governance` also allows retention cleanup and purpose management (see [Managing audit access with the aidb\_governance role](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#managing-audit-access-with-the-aidb_governance-role)), which is more than the viewer needs. If your database has extra grants to `PUBLIC` or inherited roles, review them too.

### Granting access for the Roster tab

Grant read access to the catalog columns the **Roster** tab needs. The grants above cover the dashboard, Activity, session pages, and the **Behavior** tab.

```sql
GRANT USAGE ON SCHEMA aidb TO governance_viewer;
GRANT SELECT (id, name, purpose, created_at) ON aidb.agents TO governance_viewer;
GRANT SELECT (name, role, deleted_at) ON aidb.purpose_registry TO governance_viewer;
```

Without these grants, the roster can't list internal agents, and everything else works. If the role can't read the external registrations either, the **Roster** tab shows Agent registry unavailable. Without the `aidb.purpose_registry` grant, the roster lists agents but not their roles or permissions.

On `aidb` 7.10.0 or later, also grant read access to the token budget columns, so Agent Details can show per-run token budgets. See [Reading Agent Details](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#reading-agent-details):

```sql
GRANT SELECT (input_token_budget, output_token_budget) ON aidb.agents TO governance_viewer;
```

The columns don't exist on earlier versions, so the statement fails there. Without this grant, the roster works but Agent Details doesn't show the budgets.

If your `aidb` version provides `aidb_otel.read_unused_permissions`, grant `EXECUTE` on it to show which granted tables an agent hasn't used:

```sql
GRANT EXECUTE ON FUNCTION aidb_otel.read_unused_permissions(uuid, timestamptz, timestamptz) TO governance_viewer;
```

Without it, Permissions lists the grants and reports usage as unavailable.

On `aidb` 7.11.0 or later, grant the viewer role read access to the external registrations, so the **Roster** tab can list external agents. See [Viewing external agents on the Roster tab](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#viewing-external-agents-on-the-roster-tab):

```sql
GRANT USAGE ON SCHEMA aidb_endpoint TO governance_viewer;
GRANT SELECT (id, name, purpose, created_at, deleted_at)
  ON aidb_endpoint.external_agents TO governance_viewer;
```

Without these grants, the roster lists internal agents only and reports no error.

Run the grants again after you drop and recreate the `aidb` extension, and check the roster after each upgrade of `aidb` or Agent Governance. The grants survive `pg_dump` and `pg_restore` unless you restore with `--no-acl`.

If you use `aidb_governance` membership instead of the grants above, be aware that it isn't read-only: a member can run the telemetry retention cleanup, create, change, and delete purposes, and change or delete external agent registrations. The membership must be inherited. With `GRANT ... WITH INHERIT FALSE`, or a viewer role created with `NOINHERIT`, the roster lists internal agents only.

### Verifying the viewer role

Connect as `governance_viewer` and run:

```sql
SELECT session_user, current_database();
SELECT id, recorded_at FROM aidb_otel.traces ORDER BY id DESC LIMIT 1;
SELECT id, recorded_at FROM aidb_otel.logs ORDER BY id DESC LIMIT 1;
```

An empty result is fine: it means no agent calls have been recorded yet, or retention has removed them. A permission error means a grant is missing.

A role that can read `traces` but not `logs` is accepted: sessions and steps appear, log records don't, and the instance's health status asks for `SELECT` on `aidb_otel.logs`. A role that can't read `traces` fails the health check.

If you granted access to the external registrations, also run:

```sql
SELECT has_schema_privilege('aidb_endpoint', 'USAGE')
   AND has_column_privilege('aidb_endpoint.external_agents', 'deleted_at', 'SELECT');
```

## Registering the database as an instance

Register the database on the Configure Instances page.

1. Select **Connect a Data Source** on the Get Started page. Otherwise, select the cluster name at the top of the sidebar, then **Configure Instances**.

2. Select **Add Instance**. When no instance exists yet, the button reads **Configure Instance**.

3. Complete the form:
   - **Type** — Postgres (aidb\_otel).
   - **Name** — A descriptive label, for example `Production aidb`.
   - **DSN** — The connection string for the viewer role, for example `postgres://governance_viewer:<password>@db.example.com:5432/<db>?sslmode=verify-full`.
     - Set `sslmode` to `verify-ca` or `verify-full`. Prefer `verify-full`, which also checks the host name.
     - Use only `sslmode` and `application_name` as query parameters.
     - URL-encode special characters in the password.
   - **CA certificate (PEM)** — The CA chain that signed the Postgres server certificate. Paste the PEM contents or select **Load from file**. Leave it empty if the server certificate is signed by a publicly trusted CA; `verify-ca` always needs it. Use this field instead of `sslrootcert` or other file paths in the DSN.
   - **Client certificate (PEM) and Client key (PEM)** — Optional, for certificate authentication. Provide both or neither.

4. Select **Add Instance**.

### Verifying the connection

Check the result below the instance list. The backend opens a read-only connection and checks the `aidb_otel` layout, columns, and privileges. Connection verified means everything is in place. Otherwise, a warning or error with the reason appears. To run the check again later, use the **Verify the stored connection** action on the instance row.

Each database appears as one cluster in the cluster menu. Select it to open the cluster's [Dashboard](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/). Agent activity appears within seconds of the first agent call.

### Rotating credentials

Credentials are encrypted at rest and never returned to the browser. To rotate them, update the password or certificates on the source database, then use the **Edit connection credentials** action on the instance row and enter the new values. Certificate fields left empty keep the stored certificates. **Edit Connection** can also rename the instance. Leave the connection string empty to keep the stored one. Verify the connection again afterward.

### Configuring notifications

To be notified when an agent's denial pattern changes, configure a webhook for the instance. See [Receiving notifications](https://www.enterprisedb.com/docs/agent-governance/latest/notifications/).

## Troubleshooting

Resolve the messages the viewer shows when it can't read an `aidb` database with these causes and fixes:

| Message                                                        | Cause                                                                                                                                                                                                                        | Fix                                                                                                         |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Add failed: dsn sslmode must be verify-ca or verify-full       | The DSN uses `disable`, `require`, or `prefer`                                                                                                                                                                               | Use `verify-full` and provide the CA certificate.                                                           |
| aidb\_otel.traces not found                                    | `aidb` isn't installed in this database, or the DSN points at a different database                                                                                                                                           | Run `CREATE EXTENSION aidb CASCADE` in the database the agents use, or fix the database name in the DSN.    |
| Telemetry role cannot read aidb\_otel                          | The role lacks `USAGE` on schema `aidb_otel` or `SELECT` on `aidb_otel.traces`                                                                                                                                               | Grant the role as described in [Creating the viewer role](#creating-the-viewer-role).                       |
| Telemetry database unreachable                                 | The backend can't open the connection: DNS, routing, firewall, Postgres down, authentication, or a certificate or host-name mismatch                                                                                         | Fix the cause, then select Retry or Re-check.                                                               |
| Instance connection configuration is invalid                   | The DSN has an unsupported query parameter, or only one of client certificate and key is set                                                                                                                                 | Fix the DSN or provide both client certificate fields with Edit connection credentials.                     |
| Unsupported aidb\_otel schema, or Unsupported telemetry schema | The `aidb_otel` tables don't match the 7.7.0 layout, for example on an older or pre-release `aidb` build. The message names the column that differs. Unsupported telemetry schema appears on the Activity and session pages. | Upgrade the extension to 7.7.0 or later.                                                                    |
| Connected, no telemetry rows yet                               | No agent calls recorded yet: `aidb.otel_client` is still `noop`, the agent backends predate the change, or old rows were deleted                                                                                             | Set `aidb.otel_client` to `database` with `ALTER SYSTEM` and reload, then reconnect the agent applications. |
| Connected, no internal telemetry rows yet                      | On `aidb` 7.9.0 or later, the viewer reads only the records `aidb` marks as internal, and none exist yet. The causes are the same as for Connected, no telemetry rows yet.                                                   | Follow the fix for Connected, no telemetry rows yet.                                                        |
| Connection verified, with "log records are not readable"       | The role can read `aidb_otel.traces` but not `aidb_otel.logs`                                                                                                                                                                | `GRANT SELECT ON TABLE aidb_otel.logs TO governance_viewer;`                                                |

The same titles appear on the [Activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/) and [session](https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/) pages when a query fails there, together with a hint and a **Retry** button.

## Handling retention and missing data

Account for retention when you read results: the viewer shows only what is still in `aidb_otel`. If retention deletes part of a call, the remaining steps still appear, but the viewer doesn't reconstruct the deleted part. A call deleted completely no longer opens. The session summary reads at most 1,000 traces, 5,000 spans, and 5,000 log records. The Actions list on the session page isn't limited this way: it loads in pages. See [Storing telemetry in the source database](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/#storing-telemetry-in-the-source-database) for retention planning.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
