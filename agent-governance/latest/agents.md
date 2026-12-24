---
title: Reviewing agents
description: Review the AI agents registered in an aidb database, their permissions, and how often governance denies them, in EDB Agent Governance.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/agents/
lastModified: 2026-12-24T08:29:31Z
---

# Reviewing agents

Use the Agents page to see which AI agents are registered in an `aidb` database, what they're allowed to access, and how often governance denies their actions. Select **Agents** in the cluster sidebar to open it. The page is available only for `aidb` databases; Hybrid Manager (HM) and Loki sources don't record agent identities. See [Connecting Hybrid Manager or Loki](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/).

The page has two tabs: Roster and Behavior. Work through these topics:

1. Browse the [roster](#browsing-the-roster) to see which agents are registered.
2. Review [agent behavior](#reviewing-agent-behavior) to find agents that keep being denied.
3. Audit [agents called over MCP](#auditing-agents-called-over-mcp).
4. Audit [external agents](#auditing-external-agents).

## Browsing the roster

Use the **Roster** tab to see the agents registered in `aidb`, five per page. The table shows Agent, Type, Purpose, Warning, Mapped Role, and Last Decision. Use **Search...** to find an agent, or **Filter agents** to narrow the table by agent, purpose, warning, mapped role, or last decision.

Read the Warning column to see why an agent needs attention:

| Warning                | Meaning                                                                 |
| ---------------------- | ----------------------------------------------------------------------- |
| No Purpose             | The agent has no declared purpose, so its SQL runs as the calling role. |
| Purpose Removed        | The agent's purpose was removed from the purpose registry.              |
| Purpose Not Registered | The agent names a purpose that isn't in the purpose registry.           |
| Write Access           | The role mapped to the agent's purpose holds write privileges.          |
| No Decision Data       | No decision for the agent is left in the retained telemetry.            |
| Data Unavailable       | The viewer couldn't read the telemetry needed to tell.                  |

The tab also shows a warning while unregistered MCP logins can run SQL, and another while denied calls from external agents aren't recorded. See [Understanding the unregistered MCP logins warning](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#understanding-the-unregistered-mcp-logins-warning) and [Understanding the unrecorded external denials warning](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#understanding-the-unrecorded-external-denials-warning).

The viewer connects read-only. Change an agent's permissions in the database.

Grant the viewer role read access to the `aidb` agent registry and the external registrations. If the role can read only one, the roster lists that kind only. If it can read neither, the tab shows Agent registry unavailable. See [Creating the viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role).

### Reading Agent Details

Select a row to open Agent Details on the right, with the agent's name and declared [purpose](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#purpose), its Permissions, and its Recent Activity. The Permissions section uses Postgres catalogs to show current grants for the role mapped to the agent's purpose. It isn't a history of what the agent accessed.

Check Unused in Permissions to find tables or views that no approved decision named in the selected period. The period is 30 days by default, with 7 days as the alternative. Unused describes the table or view as a whole. It doesn't say that an individual privilege on it went unused. Usage needs an extra grant for the viewer role. See [Creating the viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role).

When the agent has a per-run token budget set in `aidb`, Agent Details also shows Input token budget and Output token budget. An agent without a budget shows neither row.

Review the agent's warnings, its Last Recorded Decision with the time it was read (As Of), and two sections about recording. Select the information icon on the decision recording line (Recording details) to see what the viewer can read:

- **Decision Coverage** — Up to 20 recent runs of the agent, and whether each SQL tool call in them recorded a [governance decision](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#governance-decision).
- **Recorded Events** — The agent and purpose function calls that `aidb` recorded. A call that was rolled back isn't listed.

Use Recent Activity to see the agent's latest sessions with their start time. Select an identifier to open one. See [Inspecting a session](https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/). Select **View Agent Activity** to open [Activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/) filtered to that agent.

## Reviewing agent behavior

Use the **Behavior** tab to see, for each agent, its governed actions and denied decisions over the last 7 days. It's a first look at which agents keep being denied, not a verdict. The Governed Actions card shows the period. A period other than the default also shows as a chip above the table. To look at another period, choose a date range of up to 31 days in **Filter agents**.

If the chart value `bff.governanceDecisionsEnabled` is `false`, the table shows only Agent, Groups, Spans, and Tokens in / out, without decision columns or signals. See [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

The cards at the top count Agents Observed, Governed Actions, agents that Needs Attention, and Denied Actions. The table lists each agent's Actions, Denied Actions, Denial Rate, Denials Per Day, Last Denied date, Tokens in / out, and a Signal.

Tokens in / out counts the model tokens the agent's runs consumed in the period, input and output, as reported by the model provider. The column needs `aidb` 7.10.0 or later. On earlier versions, and until a run reports a count, the cell shows —. Sorting by the column puts agents without a count last.

**Filter agents** also narrows the table by agent, by a range of denial rates, and by signal.

### Reading behavior signals

Read the Signal column to see how often governance denied each agent:

| Signal                       | Meaning, with the default thresholds                                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| No Decisions                 | No allowed or denied decision was recorded for the agent.                                                                                      |
| Not Enough Data              | Fewer than 10 governed actions, too few to judge.                                                                                              |
| OK                           | Less than 5% of actions denied.                                                                                                                |
| Occasional                   | From 5% to less than 20% denied.                                                                                                               |
| Repeated                     | 20% or more denied.                                                                                                                            |
| Privilege Escalation Blocked | `aidb` refused at least one attempt to switch role, for example `SET ROLE` or `set_config('role', ...)`. Shown ahead of the rate-based signal. |

The table is sorted by signal, so the agents denied most often come first. The Needs Attention card counts agents with Repeated or Privilege Escalation Blocked. A signal says what happened, not why: a high denial rate can mean an agent asks for more than its purpose allows, or that the grants for its purpose are too narrow for legitimate work. Check the denied steps in [Reading action details](https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/#reading-action-details) before acting. To receive a notification when an agent shows the Repeated or Privilege Escalation Blocked signal, see [Receiving notifications](https://www.enterprisedb.com/docs/agent-governance/latest/notifications/).

### Adjusting signal thresholds

Adjust the thresholds on the **Behavior** tab:

- To change them for this instance, select the thresholds button. **Save for This Instance** keeps your values, and **Use the Defaults** goes back to the defaults.
- To set the defaults for all instances, use **Denial Pattern Defaults** in the cluster menu. See [Moving around a cluster](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#moving-around-a-cluster).

The thresholds are stored in your browser, so they apply only to you. They don't change when notifications are sent.

### Reading the Agent Behavior panel

Select a row to change the Agent Behavior panel, which opens on the first agent in the list. The panel shows the agent's purpose, its Decisions (total, approved, and denied actions, and the denial rate), its Denial Reasons, and Objects in Denied Queries. **View Agent Activity** opens Activity filtered to the agent and the same period.

Objects in Denied Queries lists the tables that the agent's denied queries touched, with a count for each. On `aidb` 7.11.0 or later, the names come from the relations `aidb` resolved for the statement and include the schema, for example `hr.payroll`. On earlier versions, and for a denial recorded without that information, the list is read from the query text and can show a name without its schema. In both cases only queries that reference a single table are counted. Queries that reference several tables, or none, aren't counted. If no object can be identified, the section isn't shown.

## Auditing agents called over MCP

Review what the viewer records when an MCP client calls an agent registered in `aidb`. The dashboard shows the activity of the `aidb` agent. The external client's own telemetry isn't recorded in `aidb`.

In `aidb` 7.10.0 or later, the `aidb` MCP endpoint lists each registered agent as a tool, so an MCP client can call an agent directly. The endpoint lists every agent to any client role in `aidb_users`, with no per-agent filter. The endpoint skips agents whose names aren't valid tool names, and a role outside `aidb_users` sees no agents.

### Controlling which agents a client can run

Use Postgres privileges to restrict which agents a client can run. This applies to a client that calls internal agents. A login registered as an external agent can't also hold a purpose role or `aidb_users` membership:

- Withhold membership in `aidb_users` to stop a role from listing or calling agents.
- Grant or withhold membership in a purpose role to control which agents a client can run. An agent with a purpose runs the agent's SQL as the purpose's role. `aidb` refuses the call unless the client role can `SET ROLE` to the purpose's role.
- Limit the client role's own grants for agents without a purpose, because the agents run as the client role.
- Set `CONNECTION LIMIT` on the role to cap simultaneous agent calls. Each agent call holds a connection, and the endpoint has no cap on concurrent calls.
- Use `pg_hba.conf` and database `CONNECT` grants to control who can connect, and to which database.

For setup steps, see [Connecting a client](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/) and [Configuring agent roles](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/configuring-agent-roles/) in the AIDB documentation.

### Finding agent runs started by an MCP client

An agent called over MCP runs the same reasoning loop as one called from SQL. An agent with a purpose records governance decisions, which feed the agent's Signal on the **Behavior** tab. The Signal belongs to the registered agent, whether the client called the agent over MCP or SQL. An agent without a purpose records no decisions, so the agent shows No Decisions.

Open [Activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/) and search for the MCP session ID to find an agent run started by an MCP client. The Recorded Steps column shows the number of recorded steps. Select **View Full Details** to see the governance decisions. See [Inspecting a session](https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/).

### Running SQL directly over MCP

Compare how the endpoint treats each kind of login when SQL runs directly over MCP, which differs from calling an agent. `aidb.mcp_allow_unregistered_agents` has an effect only on PostgreSQL 18, EDB Postgres Advanced Server 18, and EDB Postgres Extended Server 18, with `aidb` 7.11.0 or later. On other builds, the endpoint treats an unregistered login as in the row where the setting is on, whatever the setting says:

| Login                                                      | Tool the endpoint offers                                                                                          | SQL runs as                                                                       | Governance decision                                                                                                            | In the viewer                                                                                                                                                                                                               |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registered as an external agent                            | `run_sql_query` only                                                                                              | Read-only, under the purpose's role. `aidb` checks the registration on each call. | Yes. A call to `execute_sql` or any other tool is denied with the reason `tool_not_listed`, and the denial is also a decision. | Yes. See [Auditing external agents](#auditing-external-agents).                                                                                                                                                             |
| Unregistered, with `aidb.mcp_allow_unregistered_agents` on | `execute_sql`                                                                                                     | The login's own Postgres privileges, with no purpose check                        | No                                                                                                                             | The MCP session can appear on Activity with no agent, but the SQL isn't recorded, and the call doesn't count toward any agent's denials or Signal. The Dashboard and the Roster tab show a warning while the setting is on. |
| Unregistered, with the setting off                         | None. The endpoint refuses `execute_sql` and catalog tools. The login can still call the agents it has access to. | Not applicable                                                                    | No. The refusal goes to the Postgres server log.                                                                               | No                                                                                                                                                                                                                          |

### Avoiding unrecorded calls from read-only roles

> **Note**
>
> Don't set a client role to read-only if you want to audit the role's agent calls. `aidb` doesn't store telemetry in a read-only transaction. The cause doesn't matter. A role or database default (`default_transaction_read_only`), `ALTER SYSTEM`, a session `SET`, `BEGIN READ ONLY`, and a hot standby all count. The agent calls then record no sessions, steps, or decisions, so the calls don't appear in the viewer. The agent also keeps no conversation to resume.
>
> Read-only mode isn't a security boundary, because a role can usually change the role's own default. Use the privileges listed above to restrict the role. See [Enabling telemetry on the source database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#enabling-telemetry-on-the-source-database).

Check the Postgres server log to confirm records weren't stored. For each batch of records not stored, `aidb` writes one `LOG` line:

```text
[telemetry] traces: N record(s) not stored, transaction is read-only (operations={...}, trace_ids={...}, span_ids=[...] +M more)
```

The signal is `traces`, `logs`, or `metrics`. Search the log for `not stored, transaction is read-only`. The line names operations and IDs, not contents.

## Auditing external agents

Review how external agents appear in the viewer. An external agent is a client outside the database, such as an MCP client, whose Postgres login is registered in `aidb`. An agent that `aidb` runs itself is an internal agent. For how MCP clients reach agents and SQL, see [Auditing agents called over MCP](#auditing-agents-called-over-mcp).

`aidb` runs the SQL it permits under the role mapped to the registration's purpose, and records a [governance decision](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#governance-decision) for each call that reaches the governance check, whether allowed or refused.

`aidb` rolls back a refused call, so it stores that decision only when its telemetry collector is on:

- `aidb.otel_collector_slots` is above 0.
- `aidb.otel_collector_enabled` is on.

Both are off by default, and then the viewer shows the agent's allowed calls only. See [Enabling telemetry on the source database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#enabling-telemetry-on-the-source-database) and [Understanding the unrecorded external denials warning](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#understanding-the-unrecorded-external-denials-warning).

External agents need `aidb` 7.11.0 or later on PostgreSQL 18, EDB Postgres Advanced Server 18, or EDB Postgres Extended Server 18. See [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/) in the AIDB documentation.

### Viewing external agents on the Roster tab

The Type column shows Internal for an agent in the `aidb` agent registry and External for an external registration. Agent Details shows the same Type.

The viewer role needs read access to the external registrations. See [Creating the viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role). Without it, the roster lists internal agents only and reports no error.

A deleted registration leaves the roster. Its past activity stays in Activity, and `aidb` keeps recording a refusal for each later call from that login. The roster doesn't show whether a registration is confirmed, so a listed agent isn't necessarily one that can run.

For an external agent, Agent Details differs in three ways:

- Permissions lists the current grants, for example SELECT on `billing.invoices`, and says Usage isn't tracked for external agents.
- Token budgets aren't shown.
- Decision Coverage looks at agent runs. An external agent calls SQL directly, so it can show a Last Recorded Decision while this section says it found no runs of the agent in the newest telemetry rows.

### Finding external agents in Activity and sessions

Find external agents in [Activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/): the Type column shows External when at least one recorded decision in the group belongs to an external agent. On the session page, each action an external agent made shows an External badge. See [Inspecting a session](https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/).

### Tracking external agents in signals, notifications, and reports

Review how external agents count in signals, notifications, and reports. External agents' decisions count the same way as internal ones. They feed the dashboard, the **Behavior** tab and its Signal, and notifications. None of those marks an agent as external, and agents with the same name are counted together. External calls don't use a model, so Tokens in / out stays empty for them. Audit reports include external agents' activity, without a column that marks a row as external.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
