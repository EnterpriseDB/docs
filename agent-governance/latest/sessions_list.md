---
title: Browsing activity
description: Find and filter the AI agent sessions, connections, conversations, and traces recorded for a cluster in EDB Agent Governance.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/
lastModified: 2026-12-24T08:29:31Z
---

# Browsing activity

Use the Activity page to audit everything AI agents did on a cluster. Select **Activity** in the sidebar. See [Opening a dashboard](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#opening-a-dashboard) for how to open a cluster. An HM cluster has a Sessions page instead of Activity. See [Reading the list for an HM cluster](#reading-the-list-for-an-hm-cluster).

Identify what each row represents. Each row is one group of agent work, and what a group is depends on the source:

- `aidb` database — A session, connection, conversation, or trace, whichever identifier `aidb` recorded for the call. The Grouping column says which. See [Session](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#session).
- HM or Loki source — An Airman MCP session: all the SQL statements an agent executed within one MCP session.

## Using the activity table

Use the page numbers, **Previous**, and **Next** below the table to move between pages. The newest activity comes first, and the table shows five rows per page.

Select a row to open a details panel on the right with a summary of that row. The first row is selected when the page opens. Use the **Toggle details** panel button in the toolbar to show or hide the panel, or press **Esc** to close it. To open the full view of a session, select its identifier, or select **View Full Details** in the details panel. See [Inspecting a session](https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/).

### Reading the columns for an aidb database

Read the columns to identify each group of agent work in an `aidb` database:

| Column         | Description                                                                                                                                                                                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type           | External when at least one recorded decision in the group belongs to a registered external agent. Otherwise Internal, including groups recorded before [`aidb` 7.11.0](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#choosing-an-aidb-version). |
| Grouping       | Session, connection, conversation, or trace.                                                                                                                                                                                                                                 |
| Identifier     | The identifier of the group. Select it to open the session page.                                                                                                                                                                                                             |
| Purpose        | The purposes recorded for the group.                                                                                                                                                                                                                                         |
| Decisions      | Approved and Denied counts of [governance decisions](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#governance-decision). Shows Unavailable when the counts can't be read.                                                                              |
| Agents         | The number of agents that took part.                                                                                                                                                                                                                                         |
| Recorded Steps | The number of recorded spans. See [Step](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#step).                                                                                                                                                          |

Type is a display column. Activity can't be filtered by Type. See [Auditing external agents](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-external-agents).

Check the details panel for the Type and Grouping values, the Approved Actions and Denied Actions badges, Started, Duration, and Tool and Agent Execution. Tool and Agent Execution counts the tool and agent calls that succeeded and failed. It's separate from the governance decision: a call can be approved and still fail. When no outcome was recorded, it reads Execution outcome not recorded.

### Reading the columns for a Loki source

Read the columns to identify each session from a Loki source:

| Column         | Description                                                        |
| -------------- | ------------------------------------------------------------------ |
| Grouping       | Always a session.                                                  |
| Identifier     | The Airman session identifier. Select it to open the session page. |
| Purpose        | The declared purpose from the Airman MCP configuration.            |
| Decisions      | Denied statements, when there are any.                             |
| Agents         | The number of participants.                                        |
| Recorded Steps | The number of SQL statements recorded.                             |

The details panel adds Denied Queries, the error count, and the start and last-activity times.

## Searching

Type in the **Search...** field in the toolbar to narrow the list as you type. The search matches identifiers for an `aidb` database and for a Loki source. To narrow the list further, use the filters described in [Filtering](#filtering).

## Filtering

Select the filter button in the toolbar to open the filters. The button shows when a filter is active.

For an `aidb` database:

| Filter      | Options                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------- |
| Date        | A start and end date, or one of the presets.                                                       |
| Agent       | One or more agents that reported telemetry. Up to 50 agents at a time.                             |
| Grouping    | Session, connection, conversation, or trace.                                                       |
| Status      | OK, Error, or Denied. A group with both a denial and an execution error counts as Denied.          |
| Decision ID | Enter a decision ID from `aidb` and select **Find Decision** to open the session that contains it. |

Decision ID appears only when the chart value `bff.governanceDecisionsEnabled` is `true`, which is the default. See [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

Paste the decision ID from the MCP error into **Decision ID** to open a denied call from an [external agent](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-external-agents). `aidb` stores a denied call's decision only when its telemetry collector is on. Without the collector, the lookup shows "No decision found for" followed by the ID. See [Enabling the telemetry collector for external agents](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#enabling-the-telemetry-collector-for-external-agents).

For a Loki source:

| Filter  | Options                                                                                               |
| ------- | ----------------------------------------------------------------------------------------------------- |
| Purpose | All Purposes (the default, no filter applied), or one of the purposes present in the loaded sessions. |
| Agent   | All Agents, or one of the participants present in the loaded sessions.                                |
| Outcome | All Outcomes, Denied, Errors, or No Errors Recorded.                                                  |

The **Purpose** and **Agent** filters are kept in the page address, so you can bookmark or share the filtered view.

## Reading the list for an HM cluster

Use the Sessions page to review an HM cluster's agent work. It shows 10, 20, or 50 rows per page. To add an HM instance, see [Adding an HM instance](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/#adding-an-hm-instance).

The table shows Session ID, Participating Agents, Purpose, Started, Steps, and Denied Actions. Filter the list with:

| Filter      | Options                    |
| ----------- | -------------------------- |
| Outcome     | OK or Issues.              |
| Escalations | Has pending or No pending. |

## Troubleshooting a list that doesn't load

If the list can't load, the page shows Couldn't load activity, or one of the connection messages described in [Troubleshooting](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#troubleshooting) in Connecting an EDB Postgres AI database. Select **Retry** to load the list again.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
