---
title: Model Context Protocol (MCP) server
description: Serve AIDB's tool catalog to external MCP clients over streamable HTTP, and receive OpenTelemetry data from external agents.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/
lastModified: 2026-12-22T13:23:26+01:00
---

# Model Context Protocol (MCP) server

The Model Context Protocol (MCP) server lets agents outside the database call AIDB's [tools](https://www.enterprisedb.com/docs/aidb/latest/tools/) over the [Model Context Protocol](https://modelcontextprotocol.io). The MCP server consists of an HTTP server, `edb-endpoints`, shipped in the AIDB package, and a Postgres background worker, known as the supervisor, that starts and supervises it. By default the endpoint only accepts connections from the database host itself. See [Serving remote clients](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/#serving-remote-clients) to serve clients on other hosts. The same server can also receive OpenTelemetry data from external agents. See [OTLP receiver](https://www.enterprisedb.com/docs/aidb/latest/otlp-server/).

The endpoint classifies each login that connects. A login with an external agent registration is a registered external agent: its calls run under a purpose role that you choose, the endpoint and AIDB check the registration and the roles on every call, and every call is recorded as a decision. A login with no registration is unregistered, and its calls run as the Postgres role it authenticated with, so Postgres grants decide what it can run.

On PostgreSQL 18, EDB Postgres Advanced Server 18, and EDB Postgres Extended Server 18, whether the endpoint serves an unregistered login's `execute_sql` and catalog tool calls depends on the [`aidb.mcp_allow_unregistered_agents`](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#aidbmcp_allow_unregistered_agents) setting.

Registering the login as an external agent is the governed way to use the endpoint. A registered external agent is read-only and has the single tool `run_sql_query`. See [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/) to set one up. Provisioning an unregistered login is ordinary Postgres administration: create a login role, allow it in `pg_hba.conf`, and grant it the profile roles and tools it needs. See [Configuring your agent role](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/configuring-agent-roles/) for what each of those steps involves, and [Provisioning example](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/provisioning-example/) for an end-to-end worked example that creates two agent roles with different grants and the tools they call.

> **Note**
>
> The MCP agent works in the reverse direction from [MCP tools](https://www.enterprisedb.com/docs/aidb/latest/tools/mcp-tools/). `aidb.import_mcp_tools()` brings tools from an external MCP server into AIDB for in-database agents to call, while the MCP server exposes AIDB's own catalog to external MCP clients.

## How it works

The MCP server has two components: `edb-endpoints`, an HTTP server that speaks MCP, and the supervisor, a Postgres background worker that starts it, restarts it if it exits, and shuts it down with Postgres.

Each request authenticates with a Postgres username and password, or with a bearer token from your identity provider (see [Authenticating with OAuth](https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/oauth/)), over its own database connection. By default the endpoint reaches Postgres through the server's Unix socket, falling back to TCP on `127.0.0.1` when no Unix socket is configured. For an unregistered login, Postgres grants decide what the agent can list and run, and the endpoint has no separate permission system. For a registered external agent, the purpose role's grants and the registration decide. Because every request connects fresh, `current_user` inside a tool of an unregistered login is the login's own role, and that role shows up in `pg_stat_activity` and the Postgres log like any other connection. The endpoint refuses a connection that `pg_hba.conf` admitted without checking a password, such as `trust` or `peer`. See [Passwords are always checked](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/configuring-agent-roles/#passwords-are-always-checked).

Postgres errors pass through to the client unchanged. A wrong password, a missing grant, or an unknown tool all surface as ordinary Postgres or MCP errors. See [Connecting a client](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/) for the exact error text.

### What tools the endpoint surfaces

For a registered external agent, the MCP server provides one tool, `run_sql_query`, and it doesn't list catalog tools or AIDB agents. See [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/). For an unregistered login, the MCP server provides three kinds of tools:

- The tool catalog: every tool in `aidb.tools`. `tools/list` shows what exists, not what the caller is allowed to run — Postgres decides that when the tool is actually called. Listing requires `EXECUTE` on `aidb.get_mcp_tools()`, which membership in `aidb_users` provides. A role without it gets the Postgres permission error as a `tools/list` error. There's no cache, so a tool registered with `aidb.create_sql_tool()` or `aidb.import_mcp_tools()` appears on the client's next `tools/list`. See [Tools](https://www.enterprisedb.com/docs/aidb/latest/tools/) for the full catalog and how each kind of tool is registered.

- `execute_sql`, a built-in tool that lets an unregistered login run any SQL statement directly, as itself, without registering a custom tool first. See [Connecting a client](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/) for how to call it and what it returns.

- AIDB agents: every agent in `aidb.agents`, for a member of `aidb_users`, listed after the catalog tools. Calling one runs the agent through `aidb.agent_converse()` as the caller. For the arguments and result of an agent call, see [Calling agents as tools](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/#calling-agents-as-tools).

The MCP server caps every result at 10 MB. See [MCP server result cap](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#mcp-server-result-cap). For how the endpoint renders each Postgres type, see [Result encoding for `execute_sql`](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/#result-encoding-for-execute_sql).

You can register a tool named `execute_sql`, but the endpoint ignores it: the built-in keeps the name in both `tools/list` and `tools/call`, and the collision is logged. Duplicate catalog names keep their first row.

A database that doesn't have the aidb extension installed lists no tools, and the endpoint refuses every call with `the aidb extension is not installed in this database`.

## Documentation map

| Page                                                                                                                  | What it covers                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Enabling the endpoint](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/enabling-the-endpoint/)            | Turning on `edb.endpoints_mcp_enabled`, picking the database it serves, and confirming it's up                                                                        |
| [Configuring your agent role](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/configuring-agent-roles/)    | What a Postgres role needs to act as an agent, the password check, and revoking access                                                                                |
| [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/)            | Registering an MCP client's login as an external agent, the two roles it uses, the registration functions, and every refusal                                          |
| [Connecting a client](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/)                | The MCP wire protocol over curl, what an agent's grants let it do, calling `execute_sql`, catalog tools, and AIDB agents, result encoding, and serving remote clients |
| [Authenticating with OAuth](https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/oauth/)                       | Signing in MCP clients through your identity provider, authenticating OTLP senders with bearer tokens, and mapping token identities to roles                          |
| [Configuring the endpoint](https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/configuring-the-endpoint/)     | Every `edb.endpoints_*` parameter, what the supervisor derives on its own, and what a reload does                                                                     |
| [Operating the endpoint](https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/operating-the-endpoint/)         | Health checks, logging, the restart budget, configuration rejections, restarting or stopping it, launching it yourself, and troubleshooting                           |
| [Serving multiple databases](https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/serving-multiple-databases/) | Listing several databases, routing clients by URL, and controlling access to each                                                                                     |
| [OTLP receiver](https://www.enterprisedb.com/docs/aidb/latest/otlp-server/)                                           | Accepting OpenTelemetry traces, logs, and metrics from external agents into `aidb_otel`, and authenticating senders                                                   |
| [Provisioning example](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/provisioning-example/)              | An end-to-end worked example provisioning two agents with different grants on the same table                                                                          |

- [Enabling the endpoint](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/enabling-the-endpoint/): Turn on the MCP server and confirm it's serving.
- [Configuring agent roles](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/configuring-agent-roles/): What a Postgres role needs to act as an MCP agent, and how to revoke it.
- [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/): Register an MCP client's login as an external agent so the MCP server runs its read-only SQL under a purpose role and records every call as a decision.
- [Connecting a client](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/connecting-a-client/): The MCP wire protocol over curl, what an agent's grants let it do, what execute\_sql returns, calling AIDB agents as tools, and reaching the endpoint from another host.
- [Provisioning example](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/provisioning-example/): A worked example that provisions two MCP agents with different grants on the same table.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
