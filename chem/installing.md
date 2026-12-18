---
title: Installing Enterprise Manager
description: Install Enterprise Manager for ClickHouse (CHEM) and the host agent.
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/installing/
lastModified: 2026-12-16T11:16:45Z
---

# Installing Enterprise Manager

To install Enterprise Manager for ClickHouse® (CHEM), [install CHEM](https://www.enterprisedb.com/docs/chem/installing/chem/) on its own host, which can reach your ClickHouse server or cluster, and sign in to the web console. You don't install anything on your ClickHouse hosts for CHEM to monitor them.

Optionally, to add the **Host CPU** and **Host Memory** charts to the dashboard, [install the host agent](https://www.enterprisedb.com/docs/chem/installing/host_metrics/) on each ClickHouse host that you want to chart, and set up the metrics store. Without the host agent and the metrics store, these two charts show no data. The **Server CPU** and **Server Memory** charts don't depend on them.

See [Architecture](https://www.enterprisedb.com/docs/chem/overview/architecture/) for an overview of the components and [Compatibility](https://www.enterprisedb.com/docs/chem/overview/compatibility/#network-ports) for the ports they use.

- [Installing CHEM](https://www.enterprisedb.com/docs/chem/installing/chem/): Install Enterprise Manager for ClickHouse (CHEM), connect it to a ClickHouse server or cluster, and sign in to the web console.
- [Enabling host metrics](https://www.enterprisedb.com/docs/chem/installing/host_metrics/): Install the host agent and its OpenTelemetry collector on ClickHouse hosts, approve it in CHEM, and set up the metrics store to chart host CPU and memory usage.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
