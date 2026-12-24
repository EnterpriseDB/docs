---
title: Cluster setup
description: Learn about settings to configure when creating a Hybrid Manager cluster.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/cluster-settings/
lastModified: 2026-12-18T15:37:45-05:00
---

# Cluster setup

Configure cluster settings like name and password in the **Cluster Settings** tab.

**Cluster Name** — Enter the name for your cluster.

**Password** — Enter a password for your cluster. This is the password for the user edb\_admin. This password is needed to connect to the database and isn't stored in Hybrid Manager (HM).

**Tags** — Optionally, select **+ Add Tag** to add tags to your cluster. Tags are key-value pairs that help you organize your resources.

- To assign an existing tag, in the search bar under **Tags**, start to type the tag name until the tag you want to assign appears. Select the tag you want to assign to the cluster.

- To add a new tag, enter the full tag name and select **+ Add `<tagname>`**. Then select a color for the tag and select **Create**. The new tag is assigned to the cluster.

## Settings for single-node and high-availability clusters

The following options appear on the **Cluster Settings** tab only for single-node and high-availability clusters.
You set these options in the [**Data Groups**](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/) tab for other cluster types. (If you're creating a distributed high-availability cluster, select **Next: Data Groups** to move to that tab.)

**Deployment Location** — Select the location for the database cluster to be deployed into. The first location in the list is in the Kubernetes cluster hosting the EDB Postgres AI service. Where Hybrid Manager (HM) has been configured in a multi-DC environment, you can select different deployment locations for each data group to distribute the database cluster across multiple data centers.

**Database Type** — Select the type of Postgres you want to use:

1. In the **Postgres Type** field, select the type of Postgres you want to use:

   - **[EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/)** is EDB's Oracle-compatible database offering. View [a quick demonstration of Oracle compatibility on EDB Postgres AI](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrations/). EDB Postgres Advanced Server is compatible with all the cluster types.

   - **[EDB Postgres Extended Server](https://www.enterprisedb.com/docs/pge/latest/)** is EDB's PostgreSQL-compatible database offering that uses advanced logical replication.

   - **[PostgreSQL](https://www.postgresql.org/docs/current/)** is the open-source, object-relational database management system. PostgreSQL is compatible with single-node and high-availability cluster types.

2. In the **Postgres Version** list, select the version of Postgres that you want to use. See [Supported Postgres and EDB Postgres® AI Distributed (PGD) versions](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/overview/supported_versions/).

3. HM supports multiple images of each Postgres database, stored in the image library. Each image is a configuration of the database that includes various extensions. Select the image that you want to use for your cluster. See [Asset library](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/image-management/asset-library/) for more information. Generally, without `-full` at the end of the name, the image has no extensions. With `-full` at the end of the name, the image has all available extensions.

**Instance Size** — Select the number of CPUs and the amount of memory for your cluster. The number of CPUs and the amount of memory you can select depends on available resources in your Kubernetes cluster.

### Storage

You can specify the following storage settings:

**Use a separate storage volume for Write-Ahead Logs** — By default, HM uses a separate storage volume for database storage and write-ahead log (WAL) files. This default gives best performance and reliability. Clear the check box to store WAL files on the same volume as the database storage.

By default, HM uses a separate storage volume for database storage and WAL files. This default gives best performance and resilience. If you clear this option, WAL files will be stored on the same volume as the database storage.

**Database Storage** — Under **Database Storage** you can select the database storage class and size of the database storage volume in GiB. The available storage classes depend on what you have configured for your underlying infrastructure, for example, gp2 and gp3 for EKS deployments, or ssd-csi and standard-csi for RHOS deployments, etc.

**Write-Ahead Logs Storage** — Under **Write-Ahead Logs Storage**, you can select the WAL storage class and size of the WAL storage volume in GiB. The available storage classes depend on what you have configured for your underlying infrastructure, for example, gp2 and gp3 for EKS deployments, or ssd-csi and standard-csi for RHOS deployments, etc.

### Networking

For **Connectivity Type**, select whether to use private networking (the default), public networking, or custom networking. Which of these options are available depends on how your administrator configured your deployment location. See [Load balancer controller](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/sys_reqs/#51-load-balancer-controller) for the setting that controls this.

- **Private** networking allows only IP addresses in your private network to connect to your cluster.

- **Public** networking means that any client can connect to your cluster’s public IP address over the internet.

- **Custom** networking lets you provide your own Kubernetes load balancer service annotations instead of using HM's default public or private annotations. HM applies exactly the annotations you specify to the cluster's load balancer service and doesn't add any annotations of its own. Use this, for example, to select a MetalLB IP address pool on an on-premises deployment, or to disable Azure Private Link Service on a private AKS cluster. See [Custom networking annotations](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/custom-networking/) for prerequisites, how it works, and examples.

### Connections (read-only)

For **High Availability** clusters, you can enable a read-only connection to route read-only operations to standby replicas, reducing the workload on the primary instance and improving overall performance.

> **Note**
>
> Available only for High Availability clusters, not single-node clusters.

**Read-Only Workloads** — Select the toggle to enable a dedicated read-only endpoint for your cluster.

When enabled, configure the following settings:

**Read-Only Workloads Networking** — Select whether to use private networking (the default), public networking, or custom networking for the read-only endpoint.

- **Private** networking allows only IP addresses in your private network to connect via the read-only endpoint.

- **Public** networking means that any client can connect to the read-only endpoint’s public IP address over the internet.

  If you select **Public**, you can optionally **Use allowlists to restrict network access** and specify the IP ranges that are permitted to connect via the read-only endpoint.

- **Custom** networking lets you provide your own load balancer service annotations for the read-only endpoint, the same way as for the primary connection. See [Custom networking annotations](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/custom-networking/) for details.

Once enabled, the read-only connection string is available on the **Connect** tab of the cluster details.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
