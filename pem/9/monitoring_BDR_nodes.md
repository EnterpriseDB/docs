---
title: Monitoring EDB Postgres® AI Distributed
product: Postgres Enterprise Manager
version: "9"
url: https://www.enterprisedb.com/docs/pem/9/monitoring_BDR_nodes/
lastModified: 2026-12-10T22:26:48Z
---

# Monitoring EDB Postgres® AI Distributed

PG AI Distributed (PGD) provides multi-master replication and data distribution with advanced conflict management, data-loss protection, and [throughput up to 5X faster than native logical replication](https://www.enterprisedb.com/blog/performance-improvements-edb-postgres-distributed), and enables distributed PostgreSQL clusters with high availability up to five 9s. Before you monitor nodes in a PGD cluster through the PEM console, you must first deploy a PGD cluster and ensure that your database nodes are up and running. For more information on installing PGD, see the [PGD documentation](https://www.enterprisedb.com/docs/pgd/latest/).

You can configure PEM to display status information about one or more PGD database nodes using dashboards in PEM version 8.1.0 and PGD version 3.7.9 and later.

To configure PEM to monitor PGD database nodes, use the PEM web client to create a server definition. Use the tabs on the [New Server Registration](https://www.enterprisedb.com/docs/pem/9/registering_database_server/#manually-registering-a-database-server) dialog box to specify general connection properties for the PGD database node with the following exceptions:

- Specify the PGD-enabled database name in the **Database** field of the **PEM Agent** tab.

- Specify the user having the pgd\_monitor or pgd\_superuser role in the **username** field of the **PEM Agent** tab.

After saving the server definition, the PGD database node is included in the list of servers under the PEM server directory in the PEM client object browser tree. You can monitor the nodes from PGD dashboards.

To include monitoring information on the PGD dashboards, you must enable the relative probes for each PGD group. See the complete list of PGD [probes](https://www.enterprisedb.com/docs/pem/9/monitoring_performance/probes/#edb-postgres-distributed-pgd-probes).

To enable a probe, right-click the node name, and select **Management > Manage Probes**.

To monitor the PGD database node, right-click the name of the node in the object browser tree. From the **Dashboards** menu, select the PGD Admin, PGD Group Monitoring, or PGD Node Monitoring dashboard.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
