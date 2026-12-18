---
title: Getting started with Enterprise Manager for ClickHouse®
description: Sign in to the console, understand user roles, and find your way around the CHEM interface.
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/get-started/
lastModified: 2026-12-16T11:16:45Z
---

# Getting started with Enterprise Manager for ClickHouse®

After you install Enterprise Manager for ClickHouse® (CHEM) and the service is running, you can begin to observe your ClickHouse servers or clusters.

## Accessing the console

1. Go to your CHEM URL, for example `http://<chem-host>:8080`, and enter your credentials. The initial administrator is `admin`, with the password that you set as `CHEM_ADMIN_PASSWORD`, or that the installation generated, in `/etc/edb/chem/chem.conf`.
2. Select your cluster from the list on the right side of the header. The built-in `default` cluster covers only the node that CHEM connects to.

## Understanding user roles

CHEM uses role-based access control. Every CHEM user has one of three profiles:

- **Admin** has full control, including the **Management** page.
- **Operator** works with the monitoring, query, and alerting tools.
- **Viewer** has read-only access to alerting. A viewer can't silence alerts, or create, edit, or delete alert rules.

Only Admins can open the **Management** page and its audit log. See [Managing CHEM users](https://www.enterprisedb.com/docs/chem/system-access/#managing-chem-users).

## Navigating the interface structure

CHEM groups its tools into pages on the left sidebar. The **Dashboard** is the landing page. Choose the page that matches what you want to achieve.

| Task                                                                                                                                                                        | Page              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| [Check the overall state of a cluster](https://www.enterprisedb.com/docs/chem/cluster-health/#checking-the-overall-status-of-your-cluster)                                  | Dashboard         |
| [Confirm that every node, replica, and Keeper member is up and in sync](https://www.enterprisedb.com/docs/chem/cluster-health/#confirming-node-replica-and-keeper-health)   | Cluster           |
| [Find and stop queries that run too long, or review past queries](https://www.enterprisedb.com/docs/chem/queries/#monitoring-queries)                                       | Query Monitoring  |
| [Run and tune SQL, and review query plans](https://www.enterprisedb.com/docs/chem/queries/#running-queries)                                                                 | Query Editor      |
| [Inspect tables, materialized views, integrations, and partitions](https://www.enterprisedb.com/docs/chem/queries/#browsing-database-objects)                               | Database Objects  |
| [Be notified of problems, silence alerts, and define alert rules](https://www.enterprisedb.com/docs/chem/alerts/)                                                           | Alerts            |
| [Create ClickHouse users and roles, and grant privileges](https://www.enterprisedb.com/docs/chem/system-access/#managing-clickhouse-access)                                 | Access Management |
| [Manage CHEM users, approve host agents, and review the audit log](https://www.enterprisedb.com/docs/chem/system-access/#managing-chem-users-host-agents-and-the-audit-log) | Management        |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
