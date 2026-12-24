---
title: Grafana's Explore option
description: Learn about monitoring with the Explore option in Grafana for Hybrid Manager.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/monitoring_grafana/grafana_explore/
lastModified: 2026-12-18T15:31:12-05:00
---

# Grafana's Explore option

Grafana offers an **Explore** option that allows you to query the logs that HM stores in ClickHouse. You write the queries in SQL.

To query the logs from a specific cluster:

1. Obtain your [cluster's namespace](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/trace-clusters/#using-hm-to-collate-the-cluster-to-its-namespace).

2. From the navigation panel in Grafana, select **Explore**.

3. From the data source menu, select **ClickHouse**, and then select **SQL Editor**.

4. Paste this query. Replace `<namespace>` with your cluster's namespace, and replace `error` with the keyword you want to find, for example, `exception`:

   ```sql
   SELECT Timestamp, ResourceAttributes['k8s.pod.name'] AS pod, Body
   FROM observability.otel_logs
   WHERE ResourceAttributes['telemetry.edb.com/log_source'] = 'k8s_pod'
     AND ResourceAttributes['k8s.namespace.name'] = '<namespace>'
     AND Body ILIKE '%error%'
     AND Timestamp >= now() - INTERVAL 1 HOUR
   ORDER BY Timestamp DESC
   LIMIT 100
   ```

5. Select **Run Query**.

To look at a single pod, add `AND ResourceAttributes['k8s.pod.name'] = '<pod name>'` to the `WHERE` clause.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
