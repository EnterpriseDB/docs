---
title: Registering external agents
description: Register an MCP client's login as an external agent so the MCP server runs its read-only SQL under a purpose role and records every call as a decision.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/
lastModified: 2026-12-22T13:23:26+01:00
---

# Registering external agents

Register an MCP client's login as an external agent to run its read-only SQL under a purpose role and record every call as a decision. An external agent is an outside client, such as an MCP client, that connects to the [MCP server](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/) with its own Postgres login. Once registered, the MCP server runs each call under a purpose role instead of the login, and checks the registration and the roles again on every call. For the registration functions, states, checks, and refusal codes, see the [External agents reference](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/).

> **Note**
>
> External agents work on PostgreSQL 18, EDB Postgres Advanced Server 18, and EDB Postgres Extended Server 18 only.

## Understanding external agents

Review how registered external agents work before you set one up: what they can do, the two roles each one uses, and what AIDB governs.

### Understanding the limits of registered external agents

A registered external agent is read-only and has one tool, `run_sql_query`. It can't write, and it doesn't see catalog tools or AIDB agents. If the registration isn't live, the MCP server refuses `tools/list` as well as every call, with a message that names the login and the registration's state. An unregistered login isn't limited this way. A login that needs more stays unregistered, and whether the MCP server serves it depends on [`aidb.mcp_allow_unregistered_agents`](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#aidbmcp_allow_unregistered_agents).

On builds other than PostgreSQL 18, EDB Postgres Advanced Server 18, and EDB Postgres Extended Server 18, the registration functions fail with `external agents require PostgreSQL 18, EPAS 18 or EDB Postgres Extended 18`, and a login that has a registration has every call refused.

### Understanding the two roles

Provision two Postgres roles for each external agent. Each needs few privileges on its own.

| Role                               | Held by                                   | Holds                                                                                                                                                                                  |
| ---------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The identity login                 | The outside client                        | `LOGIN`, a password, and the `aidb_external_agents` role. It proves who the agent is and can call `aidb.run_tool`. At registration it owns nothing and has no privileges on your data. |
| The purpose role, a `NOLOGIN` role | Nobody. AIDB switches to it for each call | The data privileges the agent needs, `USAGE` on schema `aidb`, and `EXECUTE` on `aidb.run_sql_query(text)`.                                                                            |

The identity login is never a member of the purpose role, and AIDB checks this on every call. For each call, AIDB checks that the login is the one registered, then switches to the purpose role for the duration of the statement.

The login's password also works on a direct connection to Postgres, which doesn't go through the MCP server. Give the login no privileges or objects, and admit it only on the connection the MCP server uses. See [Provisioning the identity login](#provisioning-the-identity-login).

### Understanding what's governed

For a registered login, AIDB does the following on every call:

- Checks that the registration is live, that the purpose still resolves to a role, that the purpose role is still on the allow list, and that the login and the purpose role still pass the checks in [Understanding refusals](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/#understanding-refusals). Roles and grants can change after registration, so most of these checks run again on every call. AIDB checks the login's privileges on tables, views, and other relations at registration only. For when each check runs, see [Understanding what AIDB checks on the login](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/#understanding-what-aidb-checks-on-the-login) and [Understanding what AIDB checks on the purpose role](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/#understanding-what-aidb-checks-on-the-purpose-role).
- Runs the statement under the purpose role, read-only, for the duration of the statement only.
- Records the call as a decision, allowed or denied, with the agent's kind, its name, and the authenticated identity. AIDB stores a decision record only when telemetry is on, and keeps the record of a denied call only with the internal collector on. See [Decision records](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/) and [Turning records on](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/#turning-records-on).

The following aren't governed:

- The data privileges you give the purpose role. AIDB doesn't check them, so they're the limit of what the agent can read.
- Access that doesn't go through `run_tool`: a direct connection with the login, functions and views with definer rights, and job schedulers. AIDB doesn't govern these, so you manage them. This includes table grants made to the login after registration, which AIDB doesn't check again. See [Provisioning the identity login](#provisioning-the-identity-login) and [Provisioning the purpose role](#provisioning-the-purpose-role).
- Unregistered logins. The MCP server serves them according to `aidb.mcp_allow_unregistered_agents`. See [`aidb.mcp_allow_unregistered_agents`](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#aidbmcp_allow_unregistered_agents).

## Setting up external agents

### Registering an external agent

Set up an external agent in five steps. Four people or jobs carry out the steps, and one person can carry out several of them.

| Step | Who does it                                                                           |
| ---- | ------------------------------------------------------------------------------------- |
| 1, 2 | A database administrator who can create roles and grant privileges                    |
| 3    | A role administrator, meaning a role that can `GRANT` the purpose role to other roles |
| 4    | A member of `aidb_governance`                                                         |
| 5    | The MCP client                                                                        |

1. Create the identity login, and grant it `aidb_external_agents` and nothing else. The grant must have exactly these options:

   ```sql
   CREATE ROLE agent_login LOGIN PASSWORD '<password>';
   GRANT aidb_external_agents TO agent_login WITH INHERIT TRUE, SET FALSE, ADMIN FALSE;
   ```

   Then add the `pg_hba.conf` lines that admit the login only from the MCP server. [Provisioning the identity login](#provisioning-the-identity-login) lists what the login must not hold and gives the `pg_hba.conf` lines.

2. Create the purpose role, and give it the privileges the agent needs:

   ```sql
   CREATE ROLE purpose_role NOLOGIN;
   GRANT USAGE ON SCHEMA aidb TO purpose_role;
   GRANT EXECUTE ON FUNCTION aidb.run_sql_query(text) TO purpose_role;
   GRANT USAGE ON SCHEMA demo TO purpose_role;
   GRANT SELECT ON demo.orders TO purpose_role;
   ```

   The last two grants are an example. Grant the purpose role whatever read privileges the agent should have. [Provisioning the purpose role](#provisioning-the-purpose-role) lists what else to check.

3. As a role administrator of the purpose role, allow it for external agents. This adds it to the list of roles that external agents can use. AIDB refuses the call unless the caller can `GRANT` the purpose role.

   ```sql
   SELECT aidb_endpoint.allow_external_role('purpose_role');
   ```

4. As a member of `aidb_governance`, create a purpose for the role and register the agent.

   ```sql
   SELECT aidb.create_purpose('orders_reader', 'purpose_role');
   SELECT aidb.create_external_agent('orders_agent', 'agent_login', 'orders_reader');
   ```

   `run_sql_query` is the only tool an external agent can be registered for, and it's the default. The registration is checked before it's stored, and a refusal names the role or attribute to remove. See [Understanding refusals](https://www.enterprisedb.com/docs/aidb/latest/reference/external-agents/#understanding-refusals).

5. Connect the MCP client to the endpoint with the identity login's username and password. See [Connecting a client](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/). A registered login sees one tool, `run_sql_query`.

### Provisioning the identity login

Give the identity login no privileges or objects, and admit it only on the connection the MCP server uses. The login's credentials work on a direct connection to Postgres as well as through the MCP server. A direct connection doesn't go through `run_tool`, so its statements aren't read-only, don't run under the purpose role, and aren't recorded. Any privilege the login holds, and any database it can connect to, gives it a way in that AIDB doesn't govern.

#### Limiting what the login can hold

The login holds `aidb_external_agents`, granted `WITH INHERIT TRUE, SET FALSE, ADMIN FALSE`, and nothing else. It must not hold any of the following:

- Membership in any other role, directly or through a group. That includes the purpose role and `aidb_users`.
- The `SUPERUSER`, `BYPASSRLS`, `CREATEDB`, `CREATEROLE`, or `REPLICATION` attribute. `aidb_external_agents` must not have these attributes either, and it must not be a member of any role.
- Ownership of any object, including a temporary object, a shared object, or the database. Objects that `aidb_external_agents` owns count too.
- `CREATE` on any schema or on the database, including through `PUBLIC`. A database first created on PostgreSQL 14 or earlier still gives `PUBLIC` `CREATE` on schema `public`. Run `REVOKE CREATE ON SCHEMA public FROM PUBLIC;` before you register the login.
- A privilege on a table, view, sequence, or other relation, including through `PUBLIC`. Relations that extensions create count, except `SELECT` on `pg_stat_statements` and `pg_stat_statements_info`.
- `EXECUTE`, including through `PUBLIC`, on a function that runs with more privileges than the login has, such as a `SECURITY DEFINER` function. See [Provisioning the purpose role](#provisioning-the-purpose-role) for the functions that matter most.
- `USAGE` on schema `cron`, or access to any other extension that runs SQL on a schedule. A pg\_cron job runs as the role that schedules it, outside `run_tool`, and keeps running after you delete the registration.
- `default_transaction_read_only` set to `on`. AIDB refuses a call that comes from a read-only transaction.

#### Restricting where the login can connect

The MCP server always connects from the database host. It uses the first directory in `unix_socket_directories`, or TCP to `127.0.0.1` when that setting is empty. Add lines to `pg_hba.conf` that admit external agent logins only on that connection, and only to the databases where they're registered:

```text
# External agent logins: only from the MCP server, only to the databases where they're registered
local  <databases>  +aidb_external_agents          scram-sha-256
local  all          +aidb_external_agents          reject
host   all          +aidb_external_agents  all     reject
```

- `+aidb_external_agents` matches every member of the role, so the lines cover each new external agent without another edit.
- In place of `<databases>`, list only the databases where the login is registered. AIDB checks the login's privileges only in the database that holds its registration. `PUBLIC` holds `CONNECT` on every database by default, so without this restriction the login can connect to another database and use whatever `PUBLIC` holds there. In another database that the MCP server serves, the login has no registration, and the MCP server treats it as an unregistered login.
- Postgres uses the first line that matches a connection. Put these lines above any line that could also match the login.
- If `unix_socket_directories` is empty, add `host <databases> +aidb_external_agents 127.0.0.1/32 scram-sha-256` above the `host` line that rejects.
- With OAuth, use the `oauth` method and its options in place of `scram-sha-256`. See [Mapping identities to roles](https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/oauth/#mapping-identities-to-roles).
- Don't use `trust` or `peer`. The MCP server refuses a connection that Postgres admitted without checking a password. See [Passwords are always checked](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/configuring-agent-roles/#passwords-are-always-checked).

Run `SELECT pg_reload_conf();` to apply the change. The lines don't stop an operating system user on the database host who has the login's password, or a valid token, from connecting through the Unix socket. They add to the rules in [Limiting what the login can hold](#limiting-what-the-login-can-hold) and don't replace them.

#### Maintaining what AIDB doesn't check

- Don't grant the login, or `PUBLIC`, privileges on tables after you register the login. AIDB checks relation privileges at registration only. After any change to grants, run `aidb.update_external_agent('<name>')` to check the registration again.
- Keep the login away from functions that run with more privileges and from job schedulers, as [Limiting what the login can hold](#limiting-what-the-login-can-hold) describes.
- Keep the `pg_hba.conf` lines in place, and add each database where you register an external agent.

### Provisioning the purpose role

Grant the purpose role the data privileges the agent needs, plus `USAGE` on schema `aidb` and `EXECUTE` on `aidb.run_sql_query(text)`. AIDB switches to this role for each call and doesn't check the data privileges, so they're the limit of what the agent can read.

#### Limiting what the purpose role can be or hold

- A role that can log in.
- The `SUPERUSER`, `BYPASSRLS`, `CREATEDB`, `CREATEROLE`, or `REPLICATION` attribute, on itself or on a role it's a member of.
- One of `aidb_users`, `aidb_admins`, `aidb_governance`, `aidb_otel_writer`, `aidb_external_agents`, the owner of the aidb extension, or a role created when the cluster was initialized, such as `pg_read_all_data`. It must not be a member of any of these roles either.
- `USAGE` on schema `cron`, or access to any other extension that runs SQL on a schedule.

#### Keeping purpose role privileges inside run\_tool

A function or view with definer rights runs with its owner's privileges for anyone who can use it, without membership. If the purpose role owns one that `PUBLIC` can use, the login can call it on a direct connection and act as the purpose role. That path skips `run_tool`, the read-only subtransaction, and the decision record.

- Revoke `EXECUTE` from `PUBLIC` on every function the purpose role owns. PostgreSQL grants `EXECUTE` on a new function to `PUBLIC`.
- Don't grant `SELECT` to `PUBLIC` on a view the purpose role owns, unless you create the view with `security_invoker`.

`allow_external_role` warns about such functions and views when you allow the role, but it can't see objects created later.

#### Keeping the purpose role on the allow list

A role administrator of the purpose role adds it to the allow list with `aidb_endpoint.allow_external_role`. If that administrator later loses the right to `GRANT` the purpose role, AIDB refuses calls under it with `purpose_role_admin_lost` until a current role administrator runs `allow_external_role` again. Running it again also confirms an entry that became unconfirmed after a restore or a rename.

## Using a registered external agent

### Calling run\_sql\_query as an external agent

Pass the SQL statement in the `query` argument of `run_sql_query`. A registered login's `tools/list` shows only this tool:

```json
{"name": "run_sql_query", "arguments": {"query": "SELECT count(*) FROM demo.orders"}}
```

`execute_sql` is the built-in tool for a login that isn't registered, and it takes its statement in `sql`. A registered login that calls `execute_sql` is refused with `tool_not_listed`, and AIDB records the refusal as a decision.

The MCP server sends each call from a registered login to `aidb.run_tool` unchanged, and the call runs under these rules:

- The statement runs as the purpose role, in a read-only subtransaction, with `search_path` set to `pg_catalog, public, pg_temp`. The statement can't write.
- Utility statements are refused, except `SET LOCAL transaction_read_only = on` and `EXPLAIN (FORMAT JSON)` over a `SELECT`. That blocks `SET ROLE`, `RESET ROLE`, `SET SESSION AUTHORIZATION`, DDL, cursors, and transaction control.
- AIDB refuses the call while the login or `aidb_external_agents` owns any object, temporary functions included, or holds `CREATE` on a schema or on the database.
- The result is one JSON array of rows. A result larger than [`aidb.tool_result_max_bytes`](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#aidbtool_result_max_bytes), 8 MB by default, fails with SQLSTATE `54000` and returns no rows.

The call returns a result for a successful statement and an error for a refused or failed one. The error text is the Postgres error, and it has these parts:

- The SQLSTATE, written as `sqlstate` followed by the code.
- A context line that names `aidb.run_tool`, the tool, and the login.
- The error message.
- A `DETAIL` that carries `denial_reason: <code>` when AIDB denied the call, and `decision_id: <id>`, the ID of the decision record.

The MCP server also caps every result at 10 MB. See [MCP server result cap](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#mcp-server-result-cap).

### Revoking an external agent

To stop an agent, delete its registration and take its purpose role off the allow list. A member of `aidb_governance` runs both statements:

```sql
SELECT aidb.delete_external_agent('orders_agent');
SELECT aidb_endpoint.disallow_external_role('purpose_role');
```

The registration stays in the registry, marked revoked, so the name and the login can't be reused by a different registration. Calls from the login are refused with `registration_revoked` and recorded.

To bring the agent back, allow the purpose role again, then restore the registration:

1. As a role administrator of the purpose role, run `aidb_endpoint.allow_external_role`. AIDB refuses the call unless the caller can `GRANT` the purpose role.

   ```sql
   SELECT aidb_endpoint.allow_external_role('purpose_role');
   ```

2. As a member of `aidb_governance`, restore the registration. It checks the registration again, and refuses with `purpose_role_not_allowed` while the purpose role is off the allow list.

   ```sql
   SELECT aidb.update_external_agent('orders_agent');
   ```

Revoking `aidb_external_agents` from a registered login doesn't make it unregistered. It takes the login out of governance, so its calls fail with `permission denied` from `aidb.run_tool` before AIDB runs anything, and nothing is recorded. Grant the role again to resolve it. Deleting the registration doesn't fix it.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
