---
title: Connecting AI agents to ClickHouse®
description: Connect AI clients such as Claude Desktop, Claude Code, and Cursor to the EDB MCP Server, and query ClickHouse in natural language.
product: EDB Postgres AI for ClickHouse® MCP Server
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/connecting_ai_agents/
lastModified: 2026-12-07T17:08:06Z
---

# Connecting AI agents to ClickHouse®

Connect an MCP-compatible AI client, such as Claude Desktop, Claude Code, or Cursor, to your ClickHouse® server through the MCP Server (`edb-clickhouse-mcp`), then ask questions about your data in natural language. This page explains how the pieces fit together, the tools the MCP server provides, and how to configure each supported client.

> **Note: Before you start**
>
> This page assumes you already have an MCP-compatible AI client, such as Claude Desktop, Claude Code, or Cursor.

## Understanding the integration

Three separate pieces come together to answer a natural-language question against ClickHouse, and each one can run on its own machine and its own platform:

![Three moving parts: an AI client such as Claude Desktop, Claude Code, or Cursor, connecting to edb-clickhouse-mcp, which in turn connects to a ClickHouse server.](https://raw.githubusercontent.com/EnterpriseDB/docs/94e1d6fca8a15d45815f1bfe995bae8749b0b597/advocacy_docs/supported-open-source/clickhouse/mcp_server/images/mcp-architecture.svg)

- **AI client**: Claude Desktop, Claude Code, Cursor, or another MCP-compatible client, running on macOS, Windows, or Linux. Configure it in the client's own configuration file, covered in [Connecting an AI client](#connecting-an-ai-client).
- **`edb-clickhouse-mcp`**: the RPM package on a RHEL-compatible Linux host, the DEB package on a Debian 13 host, or the container image on macOS, Windows, or Linux. Configure it in `mcp.env` for the packages, or with environment variables for the container, covered in [Configuration parameters](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/#configuration-parameters).
- **ClickHouse server**: wherever your ClickHouse cluster or node already runs, in Docker, on Linux, or on Kubernetes. Set it up as described in [Installing](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/).

### Setup workflow

Work through these steps in order:

1. [Install `edb-clickhouse-mcp`](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/) as an RPM package, a DEB package, or a container image, on whichever machine you want it to run, not necessarily the same one as your ClickHouse server.
2. Edit `edb-clickhouse-mcp`'s [configuration](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/#configuration-parameters) to point it at your ClickHouse server and give it credentials to authenticate.
3. [Review the available tools](#understanding-the-available-tools) it registers, and turn on the EDB diagnostic tools if you want them.
4. [Connect your AI client](#connecting-an-ai-client) to `edb-clickhouse-mcp`.
5. [Ask it a question](#querying-clickhouse-in-natural-language) in natural language.

## Understanding the available tools

Review the tools `edb-clickhouse-mcp` registers before [connecting your AI client](#connecting-an-ai-client), so you know what an agent can do once it's connected. When a client connects, it discovers the names and descriptions of the tools already registered, and the AI model behind it uses that information to decide when to call each one.

### Default tools

These four tools register by default, regardless of whether the server is installed from a package or the container image:

| Tool             | Description                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| `run_query`      | Runs a SQL query against your ClickHouse server. Read-only unless write access is explicitly enabled. |
| `list_databases` | Lists all databases on the server.                                                                    |
| `list_tables`    | Lists tables in a database, with filtering and pagination.                                            |
| `edb_version`    | Reports the EDB build identity as `<package version>+<edb release>`.                                  |

### EDB diagnostic tools

Set `EDB_MCP_ENABLED=true`, either in `/etc/edb-clickhouse-mcp/mcp.env` for the RPM or DEB package, or passed directly to the container, to register four additional read-only tools that give an agent operational visibility into the server beyond running queries:

| Tool                        | Description                                                                                                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `edb_cluster_health`        | Server version, uptime, database count, a sample of running queries, per-disk free space, and replication delay.                                                                                  |
| `edb_system_table_snapshot` | Every column of one allowlisted `system` table, such as `settings`, `metrics`, or `replication_queue`, for information the health snapshot doesn't cover.                                         |
| `edb_query_stats`           | Aggregated statistics from `system.query_log` over a trailing window: completed and failed counts, duration percentiles, rows and bytes read, and a per-user breakdown. Never returns query text. |
| `edb_resource_metrics`      | Aggregated resource usage from `system.metric_log` over a trailing window: concurrent queries, memory, CPU time, and disk I/O.                                                                    |

#### Tuning the diagnostic tools

Set these variables the same way as the connection settings, either in `mcp.env` for the RPM or DEB package, or passed directly to the container. Restart `edb-clickhouse-mcp` to apply changes, as described in [Configuration parameters](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/#configuration-parameters).

| Variable                        | Default | Description                                                                                                                   |
| ------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `EDB_MCP_ENABLED`               | `false` | Toggle for the [EDB diagnostic tools](#edb-diagnostic-tools).                                                                 |
| `EDB_HEALTH_MAX_QUERIES`        | `50`    | Running queries sampled per `edb_cluster_health` call, from 1 to 1000.                                                        |
| `EDB_HEALTH_INCLUDE_QUERY_TEXT` | `false` | SQL text of running queries in the health snapshot. Query text can carry sensitive values, so it stays off unless you opt in. |
| `EDB_SNAPSHOT_MAX_ROWS`         | `200`   | Row cap for `edb_system_table_snapshot`, from 1 to 10000.                                                                     |
| `EDB_METRICS_WINDOW_MINUTES`    | `15`    | Trailing window for `edb_query_stats` and `edb_resource_metrics`, from 1 to 1440 minutes. A wider window costs a larger scan. |
| `EDB_METRICS_BREAKDOWN_ROWS`    | `10`    | Cap on the error and per-user breakdown lists in `edb_query_stats`, from 1 to 100.                                            |

## Connecting an AI client

Connect your AI client to `edb-clickhouse-mcp` so it can call the tools registered on it. Where the client runs relative to `edb-clickhouse-mcp`, same machine or different, determines the transport, client configuration, and authentication, as shown here:

|                      | Same machine                                  | Different machine                  |
| -------------------- | --------------------------------------------- | ---------------------------------- |
| Transport            | `stdio` (default)                             | `http` or `sse`                    |
| Client configuration | Launches `edb-clickhouse-mcp` as a subprocess | Connects to a URL over the network |
| Authentication       | None needed                                   | Required                           |

### Setting up the remote server

If `edb-clickhouse-mcp` runs on a different machine than your AI client, configure it for network access first, then pick **Connect to a remote server** in [Editing the Claude Desktop configuration](#editing-the-claude-desktop-configuration). If it runs on the same machine as the client, skip this section.

Set the following, either in `/etc/edb-clickhouse-mcp/mcp.env` for the RPM or DEB package, or passed directly to the container:

1. Set the transport, bind address, and allowed hosts:

   - Set `CLICKHOUSE_MCP_SERVER_TRANSPORT` to `http` or `sse`.
   - Set `CLICKHOUSE_MCP_BIND_HOST=0.0.0.0`. `CLICKHOUSE_MCP_BIND_HOST` otherwise defaults to `127.0.0.1` and only accepts connections from the same host.
   - Set `CLICKHOUSE_MCP_ALLOWED_HOSTS` to a comma-separated list of the `Host` header values your clients use to reach the server, including the port, for example `<mcp-host>:8000`. Binding to `0.0.0.0` requires an explicit value. The server rejects requests whose `Host` header isn't on the list with a `421 Misdirected Request` response. You can use `<host>:*` to allow any port for a host.

2. Set up authentication. Startup fails without it, for both transports. Pick one mode:

   | Mode                          | Setting                                                                        | When to use                                                                                                                                     |
   | ----------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
   | Static bearer token           | `CLICKHOUSE_MCP_AUTH_TOKEN`                                                    | Simple or internal deployments. Generate a token with `uuidgen` or `openssl rand -hex 32`.                                                      |
   | OAuth / OpenID Connect (OIDC) | `FASTMCP_SERVER_AUTH` plus provider-specific `FASTMCP_SERVER_AUTH_*` variables | Production deployments behind Azure Entra, Google, GitHub, WorkOS, or another [FastMCP-supported provider](https://gofastmcp.com/servers/auth). |
   | Disabled                      | `CLICKHOUSE_MCP_AUTH_DISABLED=true`                                            | Local development only. Avoid disabling authentication on a server reachable over a network.                                                    |

3. Start `edb-clickhouse-mcp`. For the RPM or DEB package, start the packaged systemd service:

   ```bash
   sudo systemctl enable --now edb-clickhouse-mcp
   ```

   For the container, pass the settings from the previous two steps as `-e` flags, map the bind port, and run it detached:

   ```bash
   docker run -d \
     -p 8000:8000 \
     -e CLICKHOUSE_MCP_SERVER_TRANSPORT=http \
     -e CLICKHOUSE_MCP_BIND_HOST=0.0.0.0 \
     -e CLICKHOUSE_MCP_ALLOWED_HOSTS=<mcp-host>:8000 \
     -e CLICKHOUSE_MCP_AUTH_TOKEN=<token> \
     -e CLICKHOUSE_HOST=<clickhouse-host> \
     -e CLICKHOUSE_USER=<clickhouse-user> \
     -e CLICKHOUSE_PASSWORD=<clickhouse-password> \
     docker.enterprisedb.com/clickhouse/edb-clickhouse-mcp:latest
   ```

4. Also open the corresponding inbound rule for the bind port, such as an EC2 security group or other cloud firewall rule, or your network firewall otherwise.

5. Check the unauthenticated `/health` endpoint, which reports server and connectivity status for load balancers and orchestrator probes:

   ```bash
   curl http://<mcp-host>:8000/health
   ```

   It returns `200 OK` when the server can reach ClickHouse, and `503` otherwise, without version or error details in the body.

### Editing the Claude Desktop configuration

The following steps use Claude Desktop as an example. Other MCP-compatible clients, such as Claude Code or Cursor, need the same configuration, added to their own configuration file instead.

1. Open **Settings > Developer > Edit Config** in Claude Desktop to reach `claude_desktop_config.json` directly:

   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%/Claude/claude_desktop_config.json`

2. Add one of the following configurations to its `mcpServers` object, alongside any servers already listed there, rather than replacing the file. Pick the one that matches your setup.

   > **Tip**
   >
   > Wherever a configuration uses `"command": "docker"`, replace `"docker"` with its full path if Claude Desktop can't find it, since it doesn't always inherit your shell's `PATH`.

   - **Point at your own ClickHouse server**: launches `edb-clickhouse-mcp` as a subprocess on the same machine as the client, over `stdio`, pointed at your ClickHouse instance. This setup covers the everyday case for a laptop or workstation running both the client and the server. The command depends on how you installed `edb-clickhouse-mcp`:

     If you installed the RPM or DEB package, on a Linux host:

     ```json
     {
       "mcpServers": {
         "clickhouse": {
           "command": "/usr/bin/edb-clickhouse-mcp",
           "env": {
             "CLICKHOUSE_HOST": "<clickhouse-host>",
             "CLICKHOUSE_USER": "<clickhouse-user>",
             "CLICKHOUSE_PASSWORD": "<clickhouse-password>"
           }
         }
       }
     }
     ```

     If you installed the Docker container image:

     ```json
     {
       "mcpServers": {
         "clickhouse": {
           "command": "docker",
           "args": [
             "run", "--rm", "-i",
             "-e", "CLICKHOUSE_HOST=<clickhouse-host>",
             "-e", "CLICKHOUSE_USER=<clickhouse-user>",
             "-e", "CLICKHOUSE_PASSWORD=<clickhouse-password>",
             "docker.enterprisedb.com/clickhouse/edb-clickhouse-mcp:latest"
           ]
         }
       }
     }
     ```

   - **Try the ClickHouse SQL Playground**: the same subprocess setup as pointing at your own ClickHouse server, but aimed at ClickHouse's public, read-only [demo instance](https://sql.clickhouse.com/) instead. Use this option to confirm the configuration mechanism works, with no ClickHouse instance of your own needed, before pointing it at real data.

     If you installed the RPM or DEB package, on a Linux host:

     ```json
     {
       "mcpServers": {
         "clickhouse": {
           "command": "/usr/bin/edb-clickhouse-mcp",
           "env": {
             "CLICKHOUSE_HOST": "sql-clickhouse.clickhouse.com",
             "CLICKHOUSE_PORT": "8443",
             "CLICKHOUSE_USER": "demo",
             "CLICKHOUSE_PASSWORD": ""
           }
         }
       }
     }
     ```

     If you installed the Docker container image:

     ```json
     {
       "mcpServers": {
         "clickhouse": {
           "command": "docker",
           "args": [
             "run", "--rm", "-i",
             "-e", "CLICKHOUSE_HOST=sql-clickhouse.clickhouse.com",
             "-e", "CLICKHOUSE_PORT=8443",
             "-e", "CLICKHOUSE_USER=demo",
             "-e", "CLICKHOUSE_PASSWORD=",
             "docker.enterprisedb.com/clickhouse/edb-clickhouse-mcp:latest"
           ]
         }
       }
     }
     ```

   - **Connect to a remote server**: when `edb-clickhouse-mcp` runs on a different machine than the client, such as your ClickHouse server. Claude Desktop's `mcpServers` only supports launching local subprocesses, not connecting to a URL directly, so this configuration launches [`mcp-remote`](https://www.npmjs.com/package/mcp-remote) as a bridge instead, which forwards requests over the network with a bearer token. Requires the [remote server setup](#setting-up-the-remote-server) above.

     ```json
     {
       "mcpServers": {
         "clickhouse": {
           "command": "npx",
           "args": [
             "-y",
             "mcp-remote",
             "http://<mcp-host>:8000/mcp",
             "--header",
             "Authorization: Bearer <token>"
           ]
         }
       }
     }
     ```

     Where `<mcp-host>` is the host running `edb-clickhouse-mcp`, and `<token>` is the value of `CLICKHOUSE_MCP_AUTH_TOKEN`. `-y` lets `npx` install `mcp-remote` without prompting, since Claude Desktop launches it with no terminal attached to answer one.

3. Restart Claude Desktop to apply the configuration.

## Querying ClickHouse® in natural language

Ask the AI agent a plain-language question once your client connects to `edb-clickhouse-mcp`:

1. When the client connects to `edb-clickhouse-mcp`, it fetches the full list of [registered tools](#understanding-the-available-tools), along with each tool's description.
2. Ask a question, for example "What databases are on my ClickHouse server?"
3. The agent matches your question against the tool descriptions and calls the relevant one itself. For this question, that's `list_databases`.
4. `edb-clickhouse-mcp` runs the equivalent of `SHOW DATABASES` against your server and returns the result.
5. The agent turns that into an answer, such as "Your server has these databases: default, system, analytics." Most clients, including Claude Desktop, show somewhere in the conversation that a tool was called.

## Next steps

- [ClickHouse server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/): configure and use the server your agents query.
- [Kubernetes Operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/): run ClickHouse on Kubernetes.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
