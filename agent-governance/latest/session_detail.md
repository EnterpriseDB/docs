---
title: Inspecting a session
description: Inspect a single AI agent session step by step, including the governance decision and SQL for each step, in EDB Agent Governance.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/
lastModified: 2026-12-24T08:29:31Z
---

# Inspecting a session

Use the session page to see what an agent did in one session, connection, conversation, or trace, step by step. Open it by selecting an identifier on the [Activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/) page. The breadcrumb shows Activity › Activity Details. Select Activity to go back to the list.

The page has an Activity Overview card at the top and two tabs: **Reconstruction** and **Participating Agents**.

## Reading the Activity Overview card

Read the Activity Overview card to see where the activity came from.

| Source                             | Fields                                                                                                                                                                                                                                                                                                            |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb` database                    | The Activity Overview card shows Identifier, Type, Grouping, Purpose, Agents, Recorded Steps, Tool and Agent Execution, Duration, and Started. See [Reading the columns for an aidb database](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/#reading-the-columns-for-an-aidb-database). |
| Hybrid Manager (HM) or Loki source | Session ID, Started, Database Role, Declared Purpose, Database, PostgreSQL Connection ID, and Application Name.                                                                                                                                                                                                   |

## Stepping through the reconstruction

Use the **Reconstruction** tab to inspect the session. The Actions list is on the left, and the selected action's details are on the right.

Use **Search actions** to find an action. Select **Filter actions** to narrow the list by date, agent, or decision. Available filters depend on the recorded data.

### Reading the action list for an aidb database

Review the Actions list to see every action with a governance decision, plus agent runs and SQL tool calls that recorded no decision. Other recorded spans aren't listed, so Recorded Steps on the overview card can be higher than the number of actions.

Read the following on each action:

- Its [decision](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#governance-decision): Approved, Denied, or No decision recorded
- The reason
- The time

Check for Execution error on an action that failed while running. That's separate from the decision: a failed action wasn't necessarily denied. An action made by an [external agent](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-external-agents) shows an External badge. Other actions have no badge.

Actions are in time order. An action is indented when the action that started it's in the group of rows directly above it. There's one level of indentation. While a search or a **Decision** filter is in use, the list isn't indented.

To narrow the list, select **Filter actions** and pick a **Decision** to show only those actions. Pick **No Decision Recorded** to find agent runs and SQL tool calls without a decision. Long sessions load in pages. Select **Load More Actions** to read further.

### Reading the action list for an HM or Loki source

Review the SQL statements the agent executed. Transaction control, session setup, and Parse and Bind lines are hidden. Select **Verbose** to show them. Use **Filter actions** to filter by the **Recorded**, **Error**, and **Denied** chips to show or hide statements by outcome.

### Reading action details

Select an action to open Action Details, which shows the action's name and time. Fields below appear only when the source records them, grouped as follows.

**SQL Query**

Select **Copy query** to copy the SQL recorded for the action.

- For an `aidb` database, the query is the Drafted SQL the agent submitted with the action, whatever the decision — a recorded query doesn't mean it was allowed or executed.
- For an HM or Loki source, the query is the SQL statement that ran.

**Governance Context**

Check the decision, reason, purpose, and role behind the action.

- **Decision** — Approved, Denied, or No decision recorded.
- **Reason**, **Purpose**, and **Agent Role** — Shown when recorded.
- For an `aidb` database running [7.9.0 or later](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#choosing-an-aidb-version) (older versions don't show these fields):
  - **Denial Message** — the PostgreSQL error message, shown when PostgreSQL itself refused the statement for lack of privileges. A statement that governance blocked before it reached the database has no Denial Message, because there was no database error.
  - **Referenced Database Objects** — the tables, views, and other objects the statement named. The list can be cut short (the page says how many names were left out), and it doesn't single out the object a denial was about, so it isn't a complete access audit.
- For an HM or Loki source: the Postgres Message, Detail, Database Role, and Declared Purpose.

**Trace Diagnostics**

Use the identifiers and execution metadata to correlate the action with other records.

- **Decision ID** — Correlate the action with the same decision in `aidb`, or with the **Decision ID** filter on the Activity page. See [Filtering](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/#filtering).
- **Span ID** and **Trace ID**, and **Connection ID** when the action used a single connection.
- For an `aidb` database running [7.9.0 or later](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#choosing-an-aidb-version) (older versions don't show these fields): **Interaction Point**, **Denial Class**, and **SQLSTATE**.
  - Denial Class and SQLSTATE appear only when PostgreSQL itself refused the statement. A statement governance blocked before it reached the database has neither.
- For an HM or Loki source: SQLSTATE, PostgreSQL Connection ID, PostgreSQL PID, Query ID, Database, Application Name, and Severity.

## Reviewing participating agents

Open the **Participating Agents** tab to see the agents that took part.

- For an `aidb` database, the tab lists Agent, Decisions, and Recorded Steps, five agents per page. Use the search field and the **Agent** and **Decision** filters to narrow the list. A registered agent's name links to the **Roster** tab. See [Browsing the roster](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#browsing-the-roster). A count shows Unavailable when it can't be read.
- For an HM or Loki source, review each agent's purpose and steps. Use **Search by agent or purpose** to filter the list.

## Troubleshooting a session that doesn't load

If the session can't be read, the page shows Couldn't load session, or one of the connection messages described in [Troubleshooting](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#troubleshooting) in Connecting an EDB Postgres AI database. Select **Retry** to read the session again. If some stored records can't be decoded, the Actions list says how many were skipped.

Check your retention settings if steps are missing from an `aidb` session. Retention can remove steps from a session over time. See [Handling retention and missing data](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#handling-retention-and-missing-data).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
