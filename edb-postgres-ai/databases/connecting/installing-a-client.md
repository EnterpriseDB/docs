---
title: Installing a Postgres client
description: Install psql on your workstation, or connect without installing a client at all.
product: EDB Postgres AI
url: https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/installing-a-client/
lastModified: 2026-12-22T11:39:55Z
---

# Installing a Postgres client

Install a Postgres client on the machine you connect from. `psql` is the standard command-line client, and the community version from the PostgreSQL Global Development Group (PGDG) works with every EDB Postgres database, wherever it runs. EDB doesn't require its own client.

## Choosing a client

Choose the client that fits the features you need. Both options connect to EDB Postgres databases.

- **Community `psql`.** Use it with all EDB Postgres databases. Some connection features need a minimum client version. See [Securing client-side TLS](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-client-side/).
- **`edb-psql`.** Use this symbolic link to a modified `psql` only for EDB Postgres Advanced Server features it adds. For details, see [Connecting to EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/installing/linux_install_details/managing_an_advanced_server_installation/connecting_to_epas/).

Use a `psql` with the same or a newer major version than the server you connect to. An older `psql` can connect, but it can fail on some meta-commands and connection options.

## Installing psql

Follow the install commands for macOS, Windows, and Linux in [Getting psql installed](https://www.enterprisedb.com/docs/dev-guides/working/psql-for-busy-developers/#getting-psql-installed).

On Debian and Ubuntu, `psql` is a Perl wrapper. If your locale isn't generated, the wrapper prints `perl: warning: Setting locale failed` before the real output. The warning is harmless, but it can hide real errors. Generate the locale with `locale-gen`, or set `LC_ALL=C` for the session.

## Connecting without installing a client

Use one of these options if you can't install software on your workstation:

- Connect from a jump host that has `psql` installed and network access to the database.
- If you're a Kubernetes administrator or Site Reliability Engineer, run `psql` inside a pod with `kubectl exec`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
