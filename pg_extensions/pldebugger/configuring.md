---
title: Configuring pldebugger
description: Describes how to configure pldebugger before use.
product: pldebugger
url: https://www.enterprisedb.com/docs/pg_extensions/pldebugger/configuring/
lastModified: 2026-12-15T11:33:58+05:30
---

# Configuring pldebugger

## Adding the debugger library

Before using the debugger, edit the `postgresql.conf` file (located in the `data` subdirectory of your Postgres home directory). Add `$libdir/plugin_debugger` to the libraries listed in the `shared_preload_libraries` configuration parameter. For example, on EDB Postgres Advanced Server:

```ini
shared_preload_libraries = '$libdir/dbms_pipe,$libdir/edb_gen,$libdir/plugin_debugger'
```

- On Linux, the EDB Postgres Advanced Server `postgresql.conf` file is located in: `/var/lib/edb/as<xx>/data`
- On Windows, the EDB Postgres Advanced Server `postgresql.conf` file is located in: `C:\Program Files\edb\as<xx>\data`

Where `<xx>` is the version of EDB Postgres Advanced Server.

After modifying the `shared_preload_libraries` parameter, restart the database server.

## Creating the extension

In each database where you want to debug programs, create the `pldbgapi` extension:

```sql
CREATE EXTENSION pldbgapi;
```

## Granting access to the debugger

Starting with pldebugger 1.11, the `pldbgapi` extension revokes `EXECUTE` on the `pldbg_*` functions from `PUBLIC`. Attaching to a debug session is allowed only for the role being debugged or a superuser. After you update to pldebugger 1.11 or later, run `ALTER EXTENSION pldbgapi UPDATE;` in each database where the extension is installed. Then grant `EXECUTE` on the `pldbg_*` functions to the roles that need to use the debugger. Until you do, roles that aren't superusers can't use the debugger. For security details, see [CVE-2026-145349](https://www.enterprisedb.com/docs/security/advisories/cve2026145349/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
