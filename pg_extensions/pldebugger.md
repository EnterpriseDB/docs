---
title: pldebugger
product: pldebugger
url: https://www.enterprisedb.com/docs/pg_extensions/pldebugger/
lastModified: 2026-12-15T11:33:58+05:30
---

# pldebugger

`pldebugger` is a server-side debugger for PL/pgSQL functions and, on [EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/) (EPAS), for [SPL](https://www.enterprisedb.com/docs/epas/latest/application_programming/epas_compat_spl/) stored procedures, functions, triggers, and packages. It's implemented as the `plugin_debugger` shared library and the `pldbgapi` SQL extension. A client such as pgAdmin 4 or EDB Postgres Enterprise Manager (PEM) provides the user interface.

`pldebugger` is a separate extension, not part of the core database server. EDB ships it as a package for [EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/), [EDB Postgres Extended Server](https://www.enterprisedb.com/docs/pge/latest/), and PostgreSQL. On Windows, it's bundled with the EDB installers for EDB Postgres Advanced Server and PostgreSQL. It has its own installation steps, release notes, and security fixes.

You can use the debugger in two ways:

- **Standalone debugging** — Use the debugger to start the program to test. Supply any input parameter values required by the program. You can immediately observe and step through the code of the program.
- **In-context debugging** — The program to test is started by an application other than the debugger. You set a global breakpoint on the program. When the application calls the program, it suspends execution and the debugger takes control.

For more information, see:

- [Release notes](https://www.enterprisedb.com/docs/pg_extensions/pldebugger/rel_notes/)
- [Installing pldebugger](https://www.enterprisedb.com/docs/pg_extensions/pldebugger/installing/)
- [Configuring pldebugger](https://www.enterprisedb.com/docs/pg_extensions/pldebugger/configuring/)
- [Debugging programs](https://www.enterprisedb.com/docs/pg_extensions/pldebugger/using/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
