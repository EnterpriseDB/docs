---
title: Ways to connect with Hybrid Manager
description: Compare the console, the API, and edbctl so you can choose the right way to connect with Hybrid Manager.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/ways_to_connect_with_hm/
lastModified: 2026-12-18T15:37:45-05:00
---

# Ways to connect with Hybrid Manager

There are three ways to connect with Hybrid Manager (HM) to provision and manage your resources: the HM console, the HM application programming interface (API), and `edbctl`, the HM command-line interface (CLI). You don't have to pick one — most teams use a mix, depending on the task and who's doing it.

# Control Plane, API powered

HM's Control Plane is everything that manages your resources: provisioning clusters, configuring projects, scheduling backups, and so on. All three ways to reach it run on the same HM API underneath — the console and `edbctl` are both clients built on top of it, so whichever you use, you're making the same API calls.

## HM console

The HM console is a web-based interface for creating and managing Postgres clusters, projects, backups, and more. It's the best starting point if you're new to HM or to Postgres, or you're doing a one-off task: you don't need to know Postgres internals or write any code, and the console guides you through the available options.

See [HM console](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hm_overview/) to get started.

## HM API

The HM API is a REST API for automating HM management tasks, such as provisioning and scaling clusters or managing migrations, from your own scripts, tools, or CI/CD pipelines. Use it when you need to integrate HM into an existing system, or automate tasks that the console handles only one at a time.

See [Interacting programmatically with HM](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/interacting_programmatically/) to get started, including how to create an access key to authenticate your requests.

## edbctl

`edbctl` is the dedicated CLI for HM. It wraps the same underlying API operations as the console, but as commands you run from a terminal rather than requests you build yourself. Use it when you want to automate or script HM tasks without writing directly to the API, or when you prefer a CLI-first workflow.

See [HM CLI - edbctl](https://www.enterprisedb.com/docs/edbctl/latest/) to get started.

# Data Plane, direct PSQL

HM's Data Plane is the actual Postgres databases it provisions for you. Reaching it is different from reaching the Control Plane: instead of going through the HM API, you connect directly, using the Postgres wire protocol — the same way you'd connect to any Postgres database, anywhere.

## Connecting to your Postgres databases

Once a cluster is running, you connect to the Postgres database inside it with a client such as `psql` or pgAdmin, or your application's database driver, using the connection details HM gives you for that cluster. For an introduction to Postgres clients, see the [PostgreSQL documentation](https://www.postgresql.org/docs/current/app-psql.html).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
