---
title: Reading the cluster dashboard
description: Get an overview of AI agent activity and governance decisions for one cluster in EDB Agent Governance.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/
lastModified: 2026-12-24T08:29:31Z
---

# Reading the cluster dashboard

Start at the Dashboard, the first page you see when you open a cluster, to see the cluster's agent activity and governance decisions at a glance. The Dashboard links to the detailed views.

## Opening a dashboard

Sign in to open a cluster. The viewer picks an `aidb` database if one is connected, otherwise a Loki cluster, otherwise an HM cluster. To switch to another cluster, select the cluster name at the top of the sidebar and pick one from the menu.

### Setting up AI Governance

Complete setup on the Get Started page, headed Set Up AI Governance. The viewer opens the page instead of a dashboard when nothing is connected yet or setup is still in progress. The page has three steps:

1. **Connect a Data Source** — Add an `aidb` database, or an HM or Loki source. See [Connecting an EDB Postgres AI database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/) and [Connecting Hybrid Manager or Loki](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/).
2. **See Your First Agent Decision** — Wait for the connected `aidb` database to record its first approved or denied [governance decision](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#governance-decision). The page checks every five seconds. For an HM or Loki source, the step completes when a cluster has synced.
3. **Tune Denial Pattern Thresholds** — Optional. See [Adjusting signal thresholds](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#adjusting-signal-thresholds).

The page shows how far setup is, for example 2 of 3 done. Select **Skip** to leave setup at any time. When the first two steps are done, the page shows You're All Set with an **Open Dashboard** button. Until setup is finished, the sidebar keeps a Get Started entry.

## Moving around a cluster

Use the sidebar on the left to move between pages. It lists:

- **Dashboard** — This overview. Not available for an HM cluster, which opens on Sessions. See [Reading the list for an HM cluster](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/#reading-the-list-for-an-hm-cluster).
- **Activity** — Every session, connection, conversation, or trace recorded for the cluster. See [Browsing activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/).
- **Agents** — The registered agents, their permissions, and their denial profile. Available for `aidb` databases only. See [Reviewing agents](https://www.enterprisedb.com/docs/agent-governance/latest/agents/).

The cluster name at the top of the sidebar opens the cluster menu. Use the menu to switch cluster and to reach the settings pages:

- **Configure Instances** — Add, edit, verify, resync, and remove instances. See [Registering the database as an instance](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#registering-the-database-as-an-instance).
- **Identity Providers** (administrators only) — Manage the identity providers your users sign in through. See [Managing identity providers](https://www.enterprisedb.com/docs/agent-governance/latest/administration/#managing-identity-providers).
- **Denial Pattern Defaults** — Set the default signal thresholds for all instances. See [Adjusting signal thresholds](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#adjusting-signal-thresholds).
- **Verify Audit Report** — Check that an exported audit report is unaltered. See [Verifying an audit report](https://www.enterprisedb.com/docs/agent-governance/latest/exporting_audit_reports/#verifying-an-audit-report).

Select your user name or email at the bottom of the sidebar to open the account menu, which holds **Logout**.

Set up notifications per instance with the bell button on Configure Instances (administrators only). Notifications aren't in the sidebar. See [Receiving notifications](https://www.enterprisedb.com/docs/agent-governance/latest/notifications/).

Select the button at the bottom of the sidebar to switch between light and dark mode. On narrow screens, select **Open navigation** to show the sidebar.

## Reading the dashboard for an aidb database

Read the cards to see the activity and governance decisions for an `aidb` database at a glance. The counts come from the telemetry that `aidb` records. See [Recording telemetry with the aidb extension](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/#recording-telemetry-with-the-aidb-extension).

| Card             | What it counts                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Total Events     | Sessions, connections, conversations, and traces recorded in `aidb_otel`.                                                       |
| Total Actions    | Approved and denied governance actions combined. When decision counts aren't available, this card shows the span count instead. |
| Approved Actions | Governance actions that were allowed, with their share of total actions.                                                        |
| Denied Actions   | Governance actions that were blocked, with their share of total actions.                                                        |

These counters cover the last 24 hours; rows removed by retention no longer count. If the chart value `bff.governanceDecisionsEnabled` is `false`, the decision cards show a dash. See [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

Review the four sections below the cards:

- **Needs Attention** — Denied actions, [roster warnings](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#browsing-the-roster), and [behavior signals](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#reading-behavior-signals) in one list, newest first. Use the search field and the **Severity** and **Type** filters to narrow it.
- **Decisions Over Time** — Approved and denied decisions per day for the last 7 days. Select a day to open [Activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/) for that day.
- **Top Agents** — Up to five agents with the most recorded decisions in the last 24 hours, each with a bar that shows the share of approved and denied decisions. Hover over a bar to see the two counts. Selecting a registered agent opens it on the **Roster** tab. Selecting any other agent opens Activity filtered to that agent. See [Reviewing agents](https://www.enterprisedb.com/docs/agent-governance/latest/agents/).
- **Denial Reasons** — Each denial reason recorded in the last 7 days with its count, and a line such as "12 denials across 9 agents". Expand a reason to see the agents behind it. Selecting an agent opens the [Behavior tab](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#reviewing-agent-behavior) for the same period.

Top Agents covers the last 24 hours, like the cards. Decisions Over Time and Denial Reasons cover the last 7 days, counted in UTC and including today, so their totals differ from the cards.

If Couldn't load some alerts. appears below Needs Attention, check the viewer role's grants. When one of the sources behind Needs Attention can't be read, the section lists the alerts it can load. This happens, for example, when the viewer role can't read the agent catalogs and the **Roster** tab shows Agent registry unavailable: the roster warnings are missing, and the denied actions are still listed. See [Creating the viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role).

Check the warnings below if the Dashboard or the **Roster** tab shows one.

### Understanding the unregistered MCP logins warning

If you see Unregistered MCP logins can run SQL, check the `aidb.mcp_allow_unregistered_agents` setting. The Dashboard and the **Roster** tab show this warning when the setting is on for the database. While the setting is on, an MCP login that isn't a registered external agent can run SQL with its own Postgres privileges. Those queries aren't checked against a purpose and record no governance decision, and the viewer doesn't show their SQL.

A new `aidb` 7.11.0 installation has the setting off. An upgrade from 7.10.1 turns it on. `aidb.mcp_allow_unregistered_agents` has an effect only on PostgreSQL 18, EDB Postgres Advanced Server 18, and EDB Postgres Extended Server 18, with `aidb` 7.11.0 or later. On other builds, unregistered MCP logins can run SQL whatever the setting says, so the absence of this warning doesn't mean they can't. The warning reads the database-wide value and doesn't account for per-role overrides. See [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/) in the AIDB documentation.

### Understanding the unrecorded external denials warning

If you see Denied calls from external agents aren't recorded, turn on the `aidb` telemetry collector: set `aidb.otel_collector_slots` above 0, which requires a restart, and then run `ALTER DATABASE <database_name> SET aidb.otel_collector_enabled = on;`. See [Enabling the telemetry collector for external agents](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#enabling-the-telemetry-collector-for-external-agents).

The Dashboard and the **Roster** tab show this warning when an external agent is registered, `aidb.otel_client` is `database` for the database, and the `aidb` telemetry collector is off for the database. While the collector is off, `aidb` doesn't store the decision of a call it refuses, so the viewer shows an external agent's allowed calls and none of its denials. The warning reads the database-wide values. When a setting for a single role changes the collector for that role's sessions, the viewer can't tell whether denials are stored and shows no warning. See [Auditing external agents](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-external-agents).

## Reading the dashboard for a Loki source

Read the cards to see the session activity for a Loki source at a glance:

| Card              | What it counts                                         |
| ----------------- | ------------------------------------------------------ |
| Sessions Observed | Airman MCP sessions recorded in the Postgres logs.     |
| Recorded Steps    | Postgres log records that belong to those sessions.    |
| Errors            | Statements that recorded an error, including denials.  |
| Denied Queries    | Statements the database refused with an access denial. |

Below the cards, Recent Activity lists the most recently active sessions, and Top Agents lists the participants with the most steps. A participant is named by its Postgres role, or by its purpose when no role was recorded. See [Browsing activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/).

Select **Retry** if the dashboard can't load. The page shows Couldn't load dashboard with a **Retry** button.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
