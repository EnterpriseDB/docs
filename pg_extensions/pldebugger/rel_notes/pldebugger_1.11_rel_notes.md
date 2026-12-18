---
title: Release notes for pldebugger version 1.11
product: pldebugger
url: https://www.enterprisedb.com/docs/pg_extensions/pldebugger/rel_notes/pldebugger_1.11_rel_notes/
lastModified: 2026-12-15T11:33:58+05:30
---

# Release notes for pldebugger version 1.11

This release of pldebugger includes:

| Type         | Description                                                                                                                                                                                                                                                                                                                                                                                                        | Addresses                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Security fix | Attaching to a debug session now requires that the caller is the role being debugged or a superuser. Version 1.2 of the `pldbgapi` extension also revokes `EXECUTE` on the `pldbg_*` functions from `PUBLIC`. After updating, run `ALTER EXTENSION pldbgapi UPDATE;` in each database where the extension is installed, and grant `EXECUTE` on the `pldbg_*` functions to the roles that need to use the debugger. | [CVE-2026-145349](https://www.enterprisedb.com/docs/security/advisories/cve2026145349/) |
| Enhancement  | Fixed compilation failures against PostgreSQL 19.                                                                                                                                                                                                                                                                                                                                                                  |                                                                                         |
| Enhancement  | Added the `/std:c17` compiler flag to the Windows build.                                                                                                                                                                                                                                                                                                                                                           |                                                                                         |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
