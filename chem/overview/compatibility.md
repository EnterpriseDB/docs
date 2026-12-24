---
title: Compatibility
description: Provides information for determining the platform support and network ports for Enterprise Manager for ClickHouse.
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/overview/compatibility/
lastModified: 2026-12-16T11:16:45Z
---

# Compatibility

Check which operating systems and components Enterprise Manager for ClickHouse® (CHEM) supports, which host agent version it requires, and which network ports it uses, before you install it.

## Supported platforms

| Component                              | Supported operating systems        |
| -------------------------------------- | ---------------------------------- |
| CHEM                                   | RHEL 8, RHEL 9, RHEL 10 (`x86_64`) |
| Host agent and OpenTelemetry collector | RHEL 8, RHEL 9, RHEL 10 (`x86_64`) |

## ClickHouse compatibility

CHEM is EDB software that monitors and administers an existing ClickHouse server or cluster, which you install separately. It works with open-source ClickHouse software, such as the builds that [Server Builds](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/) provides. See [ClickHouse compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/overview/compatibility/) for the supported platforms and architectures of ClickHouse.

## Host agent compatibility

CHEM requires the following host agent version:

| CHEM version | Host agent version |
| ------------ | ------------------ |
| 1.0.0        | 1.3.0 or later     |

> **Note**
>
> The host agent requires a virtual machine or bare metal host with `systemd`. It doesn't support containers. CHEM can still monitor those deployments, but it shows no host metrics for them. See [Viewing host metrics](https://www.enterprisedb.com/docs/chem/cluster-health/#viewing-host-metrics).

## Network ports

CHEM uses the following TCP ports. You can change the ports of the web console and the agent relay in `chem.conf`. See [Configuration parameters](https://www.enterprisedb.com/docs/chem/reference/).

| Port             | Used for                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `8080`           | The CHEM web console and API. Set by `CHEM_LISTEN_ADDR`.                                                                                                 |
| `8081`           | The agent relay on the CHEM host, where host agents connect. The default is the listen port plus 1. Set by `CHEM_AGENT_PORT`.                            |
| `7233`           | The bundled Temporal server, on `127.0.0.1` only. Host agents don't connect to it directly, they reach it through the agent relay.                       |
| `9093`           | The bundled Alertmanager, on `127.0.0.1` only. CHEM uses the next free port if `9093` is taken.                                                          |
| `9000` or `9440` | The ClickHouse native protocol. `9000` is without TLS and `9440` is with TLS. CHEM uses it to connect to the monitored cluster and to the metrics store. |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
