---
title: Connecting Hybrid Manager or Loki
description: Register an EDB Hybrid Manager or standalone Loki instance — the legacy, log-based sources — so the AI agent sessions reconstructed from their Postgres query logs appear in EDB Agent Governance.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/
lastModified: 2026-12-24T08:29:31Z
---

# Connecting Hybrid Manager or Loki

> **Note**
>
> For new deployments, connect a Postgres database that runs the `aidb` extension. See [Connecting an EDB Postgres AI database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/). Hybrid Manager and Loki are legacy sources for agents that reach Postgres through Airman MCP. Only the `aidb` connection reads the governance decisions and agent registrations that `aidb` records.

Register an EDB Hybrid Manager (HM) deployment or a standalone Grafana Loki endpoint — the legacy sources — to see AI agent sessions reconstructed from their Postgres query logs. On this path the viewer doesn't read `aidb` telemetry, so it shows the SQL each session ran but no governance decisions. The viewer identifies agents by database role and declared purpose, and infers denials from PostgreSQL permission errors in the logs. HM and Loki sources don't read the `aidb` agent registry, and a Loki dashboard names participants by their Postgres role. See [Tracing the legacy data path](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/#tracing-the-legacy-data-path-hybrid-manager-and-loki) and [Legacy terms](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#legacy-terms-hybrid-manager-and-loki).

The viewer can connect to multiple instances at the same time, aggregating clusters and sessions across all of them. Instance configuration, including access keys, is stored server-side and never sent to the browser. See [Instance](https://www.enterprisedb.com/docs/agent-governance/latest/concepts/#instance) for the definition.

## Understanding instance types

Choose the instance type that matches your source:

| Type                  | Description                                             | Authentication                                                          | Discovery                                                                                                                                          |
| --------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| HM (Hybrid Manager)   | EDB Hybrid Manager dataplane                            | Machine user API key, sent in the `x-access-key` header                 | Auto-discovers projects and clusters                                                                                                               |
| Non-HM (Loki Direct)  | Direct Loki log store                                   | Optional `Authorization` header                                         | Creates a single stub project and cluster automatically                                                                                            |
| Postgres (aidb\_otel) | A Postgres database running the `aidb` extension 7.7.0+ | Connection string for a dedicated viewer role, TLS with CA verification | One cluster per database. See [Connecting an EDB Postgres AI database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/) |

## Opening the Configure Instances page

Open the Configure Instances page: select the cluster name at the top of the sidebar, then **Configure Instances**. On a new installation, use the **Connect a Data Source** step on the Get Started page instead. See [Opening a dashboard](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#opening-a-dashboard).

Search the instance list by name, type, or base URL, filter the list by Instance Type, and sort the list by name.

## Adding an HM instance

Before you add an HM instance, prepare the environment:

- Enable Postgres statement logging on the target clusters (`log_statement = 'all'` or `log_min_duration_statement = 0`).
- Allow network access from the viewer's backend to the clusters.
- Run AI agent workloads through Airman MCP with a declared purpose, so that activity is tagged and discoverable. See [Configuring Airman MCP for governance](https://www.enterprisedb.com/docs/agent-governance/latest/configuring_airman_mcp/) for how to set up purpose labels, access modes, and the Postgres roles that enforce governance boundaries.

Create the machine user API key in the HM admin portal. The viewer stores it server-side and never returns it to the browser. For more on credential handling, see [Authenticating upstream sources](https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/#authenticating-upstream-sources).

1. Open the [Configure Instances](#opening-the-configure-instances-page) page.
2. Select **Add Instance**. When no instance exists yet, the button reads **Configure Instance**.
3. Complete the form:
   - **Type** — HM (Hybrid Manager).
   - **Name** — A descriptive label, for example `Production EU`.
   - **Base URL** — The HM API endpoint, for example `https://hm.example.com:8443`.
   - **Access Key (PAT)** — The machine user API key. These keys typically start with `hmak_` or `baak_`.
4. Select **Add Instance**.
5. Select at least one cluster when the viewer asks which clusters to sync, then select **Save & Sync**.

To change the selection later, use the cluster selection button on the instance row. The synced clusters appear in the cluster menu, and each opens on Sessions. See [Reading the list for an HM cluster](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/#reading-the-list-for-an-hm-cluster).

## Adding a Loki instance

Add a standalone Loki endpoint:

1. Open the [Configure Instances](#opening-the-configure-instances-page) page.
2. Select **Add Instance**. When no instance exists yet, the button reads **Configure Instance**.
3. Complete the form:
   - **Type** — Non-HM (Loki Direct).
   - **Name** — A descriptive label, for example `Dev Loki`.
   - **Base URL** — The Loki HTTP endpoint, for example `http://loki.internal:3100`.
   - **Authorization Header (optional)** — A bearer token or other authorization header value, if your Loki endpoint requires one.
4. Select **Add Instance**.

> **Note**
>
> The viewer creates a single stub project and cluster for a Loki instance, and all Loki sessions appear under that cluster. See [Reading the dashboard for a Loki source](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#reading-the-dashboard-for-a-loki-source) and [Browsing activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/).

## Removing an instance

Remove an instance:

1. Open the [Configure Instances](#opening-the-configure-instances-page) page.
2. Select **Remove** on the instance row. A confirmation popover appears.
3. Confirm the removal.

On confirmation, the viewer removes the instance record, its cached session data, and its sync watermarks.

> **Important**
>
> Removal is irreversible. Re-adding the instance requires resyncing its history from upstream.

## Resyncing an instance

Force a full resync when upstream data was corrected or backfilled, when the cache looks inconsistent, or when the cache database was lost. The backend caches session summaries for fast retrieval.

1. Open the [Configure Instances](#opening-the-configure-instances-page) page and locate the instance row.
2. Select **Resync** to read the logs again.

The backend clears the instance's cached data and begins a full background sync. The page shows Syncing…, then Sync complete with the number of sessions, or Sync failed. The resync runs in the background, so you can continue using the viewer while it completes. For details on how syncing works, see [Syncing and caching sessions](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/#syncing-and-caching-sessions).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
