---
title: Serving multiple databases
description: Serve several databases from one endpoint for MCP and OTLP telemetry, route clients by URL, and control who can reach each one.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/serving-multiple-databases/
lastModified: 2026-12-22T13:23:26+01:00
---

# Serving multiple databases

One endpoint process can serve several databases, for both MCP and the [OTLP receiver](https://www.enterprisedb.com/docs/aidb/latest/otlp-server/). List them in `edb.endpoints_database` and the URL path picks the database. To give MCP a different list, set `edb.endpoints_mcp_database`. The OTLP receiver has no list of its own and always uses `edb.endpoints_database`. Without a list, the endpoint serves one database, `postgres` by default.

```ini
edb.endpoints_database = 'sales, support'
```

The value is an identifier list, written like `search_path`. Each database you list must exist for calls to succeed, and each needs AIDB installed to serve any tool. Run `SELECT pg_reload_conf();` to apply a change.

## Writing database names

The endpoint matches names exactly and case-sensitively, against the names as Postgres folds them, for MCP and OTLP alike. Quote a name the same way you would in SQL:

| In the list | Served at                      |
| ----------- | ------------------------------ |
| `Sales`     | `/mcp/sales` and `/otlp/sales` |
| `"Sales"`   | `/mcp/Sales` and `/otlp/Sales` |

- Unquoted names fold to lowercase. The supervisor logs a warning when a name folds.
- Double-quote a name to keep its case, or to include a space, a comma, or a non-ASCII letter. An unquoted non-ASCII name is refused, because the supervisor has no database encoding to fold it with.
- A list that doesn't parse, is empty, or repeats a name idles the supervisor with a warning until the next `pg_reload_conf()`.

If you launch `edb-endpoints` yourself, you pass database names with command-line flags instead. See [Launching `edb-endpoints` yourself](https://www.enterprisedb.com/docs/aidb/latest/edb-endpoints/operating-the-endpoint/#launching-edb-endpoints-yourself).

## How clients pick a database

For MCP:

| URL                              | Database                                                    |
| -------------------------------- | ----------------------------------------------------------- |
| `/mcp` and `/mcp/`               | The first database in the list, the default                 |
| `/mcp/<name>` and `/mcp/<name>/` | The named database. The endpoint percent-decodes `<name>`.  |
| Any other name                   | `404` with the body `unknown database`, whatever the method |

For example, with the list above, `http://<mcp-host>:8765/mcp/support` serves `support`, and `http://<mcp-host>:8765/mcp` serves `sales`.

Each database has its own MCP sessions. A session opened on one path is unknown on another. The exception is the default database: `/mcp`, `/mcp/`, and the first entry's own path share one set of sessions.

When a request reaches bare `/mcp`, the `initialize` response names the default database in its instructions, so a client knows which one it's talking to.

For the OTLP receiver, the database is always part of the URL, as `/otlp/<name>/v1/<signal>`. There is no default database, so telemetry is never written to a database the sender didn't name. A name that isn't in `edb.endpoints_database` gets `404` with the body `unknown database`. See [Sending telemetry](https://www.enterprisedb.com/docs/aidb/latest/otlp-server/#sending-telemetry).

## Unavailable databases

- A listed database without the AIDB extension lists no tools and refuses every call with `the aidb extension is not installed in this database`.
- A listed database that doesn't exist, or that is dropped or renamed while the endpoint runs, is still served. `initialize` succeeds, and each call fails with `database "<name>" does not exist`. When the database exists again, the next call works without a reload.

## Controlling access to each database

Being on the list only makes a database reachable. Who may use it stays with Postgres: the `CONNECT` privilege and `pg_hba.conf`. To keep a database away from MCP clients and telemetry senders entirely, leave it off the list. Because MCP and OTLP share `edb.endpoints_database`, a database is reachable by senders only if it's in that list, even if you set a different `edb.endpoints_mcp_database` for MCP. A name that isn't listed can never be reached.

To restrict who can use a listed database, revoke `CONNECT` from `PUBLIC` first, then grant it to the roles that need it:

```sql
REVOKE CONNECT ON DATABASE support FROM PUBLIC;
GRANT CONNECT ON DATABASE support TO agent_alice;
```

The endpoint connects over the server's Unix socket, so `local` lines in `pg_hba.conf` apply. When `unix_socket_directories` is empty, it falls back to TCP on `127.0.0.1`, and `host` lines for that address apply instead. Whichever lines apply must check a password. See [Passwords are always checked](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/configuring-agent-roles/#passwords-are-always-checked).

Whether a database is listed is visible before authentication. An unlisted name returns the `404`, and a listed one gets an MCP response. The bare `/mcp` `initialize` response also names the default database without credentials.

For the OTLP receiver, a role that sends telemetry also needs to be a member of `aidb_otel_writer`. Role membership is cluster-wide, so one `GRANT aidb_otel_writer` applies in every database where the extension is installed. To limit a sender to some databases, revoke `CONNECT` on the others.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
