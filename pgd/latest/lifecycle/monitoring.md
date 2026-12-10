---
title: Monitoring
description: Monitoring EDB Postgres Distributed through Postgres Enterprise Manager, SQL, pgd-cli, and PGD Monitor
product: EDB Postgres Distributed (PGD)
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/
lastModified: 2026-11-25T19:05:26Z
---

# Monitoring

Monitor your replication setup to keep it performing as expected, avoid running out of disk space, and catch other faults before they halt operations. Automated monitoring allows the administrator to get alerted and take proactive action when issues occur, for example when replication slots start falling badly behind.

EDB Postgres Distributed supports several ways to monitor a cluster:

- [PGD Monitor](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/pgd-monitor/) tracks cluster health, replication lag, commit scopes, conflicts, and query activity from a browser, with a REST API and a Prometheus endpoint for feeding an existing observability stack.

- [Monitoring through pgd-cli](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/pgd-cli/) checks cluster health, topology, replication, and Raft consensus from the command line, without writing SQL.

- [Monitoring through SQL](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/sql/) queries the BDR extension's information views and functions directly, for custom checks or your own dashboards.

- [Monitoring through PEM](https://www.enterprisedb.com/docs/pem/latest/monitoring_BDR_nodes/) monitors PGD nodes alongside the rest of your Postgres fleet, through Postgres Enterprise Manager (PEM), which supports PGD starting with version 8.1.

- [Cluster monitoring with Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/view_clusters/cluster-monitoring-tab/) tracks cluster and node health for clusters deployed through Hybrid Manager, instead of PEM. Hybrid Manager refers to PGD clusters as Distributed High Availability (DHA) clusters.

* [Using the PGD Monitor](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/pgd-monitor/): Enabling and accessing PGD Monitor, the built-in monitoring web UI, REST API, and Prometheus endpoint served by every PGD node.
* [Monitoring through pgd-cli](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/pgd-cli/): Checking cluster health, topology, replication, Raft consensus, and events with the pgd-cli command-line tool.
* [Monitoring through SQL](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/sql/): Query the monitoring and statistics views specific to EDB Postgres

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
