---
title: Managing conflicts
description: How to configure conflict detection, resolution, and logging, and how to find and repair divergence in a PGD cluster.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/
lastModified: 2026-12-10T22:04:34Z
---

# Managing conflicts

Configure how PGD detects, resolves, and reports conflicts so that every node converges on the outcome your business expects. In a distributed environment, a conflict occurs when nodes change the same or related rows at the same time. Conflicts aren't errors, and PGD detects and resolves most of them automatically. Prepare your cluster before applications write on multiple nodes, monitor conflicts while the cluster runs, and respond when conflicts repeat, replication stops, or nodes hold different data.

## Preparing your cluster for conflicts

Before your applications write on multiple nodes, check that the default conflict handling fits each table, and configure detection and resolution for the tables where it doesn't. By default, PGD resolves a conflict by keeping the most recent change and discarding the other. Review the configuration when you add tables or change how applications write.

- [Keep clocks in sync](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#keeping-clocks-in-sync) on every node so PGD keeps the most recent change when two nodes change the same data.
- [Choose a detection method](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#choosing-a-detection-method) for each table. Origin detection is the default. Switch a table to another method if you can't depend on synchronized clocks or need more complete detection.
- [Configure freeze settings](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-freeze-settings-for-node-outages) so PGD can still detect conflicts when a node is down for a long time.
- [Configure resolvers](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-resolvers) to control how PGD resolves each conflict type when keeping the most recent change gives the wrong outcome for your workload.
- [Create a conflict trigger](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#creating-a-conflict-trigger) when you need a different outcome for one table than the resolvers give.
- [Enable conflict logging](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#enabling-conflict-logging) on each node you want to monitor so you can see which conflicts occur.

## Monitoring conflicts

Keep your data consistent across nodes by finding conflict problems early. Report on conflicts and check regularly that nodes hold the same data.

- [Report on conflicts](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/monitoring/#reporting-on-logged-conflicts) with a regular report on the conflicts logged on each node.
- [Check for divergence](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/monitoring/#checking-for-divergence-with-livecompare) by running LiveCompare on a schedule.
- [Check how conflicts were resolved](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/monitoring/#checking-how-conflicts-were-resolved) when you need to see which change PGD kept.

## Responding to conflict problems

Respond when the reports and checks show repeated conflicts, stopped replication, or nodes that hold different data.

- [Address a table that keeps producing conflicts](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/#handling-a-table-that-keeps-producing-conflicts) when the same table and conflict type appear again and again in the report.
- [Resume replication that has stopped](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/#resuming-replication-that-has-stopped) when a subscription is `down` after a conflict ended in an error.
- [Repair nodes that hold different data](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/#repairing-nodes-that-hold-different-data) when LiveCompare reports differing rows.

* [Preparing your cluster](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/): How to synchronize clocks, choose a conflict detection method, set freeze parameters, configure resolvers, and enable conflict logging before applications write on multiple nodes.
* [Monitoring conflicts](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/monitoring/): How to report on logged conflicts, check nodes for divergence with LiveCompare, and see how conflicts were resolved.
* [Responding to problems](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/): How to respond when conflicts repeat, replication stops, or nodes hold different data.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
