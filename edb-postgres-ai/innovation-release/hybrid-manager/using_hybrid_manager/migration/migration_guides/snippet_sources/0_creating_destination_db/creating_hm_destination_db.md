---
title: Creating an HM-managed destination database cluster
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/snippet_sources/0_creating_destination_db/creating_hm_destination_db/
lastModified: 2026-12-18T15:37:45-05:00
---

# Creating an HM-managed destination database cluster

## Create new database

If you don't have a destination database cluster on Hybrid Manager (HM) yet, create one that HM can use as destination for migrations:

1. In the HM console, select the [project](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/projects/#creating-projects) where you want to create the database cluster.

2. In your project, select **Create New** and **Database Cluster** to [create a database cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/) to serve as the destination for the migration.

3. In the **Clusters** page, select your cluster, and use the **Quick Connect** option to access your database from your terminal.

4. Create an empty database to use as a destination for the migration. Alternatively, you can use the default database `edb_admin`.

## Use existing database

Alternatively, you can use an existing HM-managed database as a destination for your migration. Before you use an existing database cluster as a destination for the migration, ensure the tables you migrate and the load generated on the destination don't interfere with existing workloads.

If you want to use an existing HM-managed database as a destination, continue with the next step.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
