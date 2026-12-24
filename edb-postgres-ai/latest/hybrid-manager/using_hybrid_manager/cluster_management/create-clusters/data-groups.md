---
title: Creating data groups
description: Learn about creating data groups when creating a Hybrid Manager cluster.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/
lastModified: 2026-12-18T15:31:17-05:00
---

# Creating data groups

The **Data Groups** tab is available when you create or edit a distributed high-availability cluster. Use it to create and manage _data groups_ for distributed high-availability clusters. A data group is typically a regionally close group of data nodes that are configured to replicate data within the group and respond to application queries. A distributed high-availability cluster can be made of one or more data groups that also replicate to each other, enabling geodistributed clusters.

## Creating data groups

1. With **Distributed High Availability** selected on the **Cluster Info** tab, select the **Data Groups** tab.

2. Select the [**Node Settings**](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/#node-settings) tab and fill out the required information.

3. Select the [**DB Configuration**](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/#database-parameter-configuration) tab and modify parameters as needed.

4. Select **Create Data Group**.

   The new data group is listed in the **Data Groups** tab. Expand the cluster architecture diagram to see a summary of the data group.

To add another data group, select **Add Data Group**.

> **Note**
>
> If you create two data groups, a witness group is automatically added. You can edit the witness group as you can the data groups, though the options are more limited. You can set the name of the group, deployment location, database type, version, image and instance size.
>
> In the HM console, you can create DHA clusters with up to two data groups and one witness group, so they span at most three locations.

## Node settings

Use the **Node Settings** tab to set up the data group.

**Nodes** — Select a configuration of nodes in the group.

You can select the recommended three-data-node configuration or a two-data-node configuration. For more information on the node architectures see, [Distribution high availability](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/database_types/distributed_highavailability/).

**Deployment Location** — Select the location for the data group to be deployed into. The first location in the list is in the Kubernetes cluster hosting the EDB Postgres AI service. Where Hybrid Manager (HM) has been configured in a multi-DC environment, you can select different deployment locations for each data and witness group to distribute the database cluster across multiple data centers.

**Database Type** — Select the type of Postgres you want to use:

1. In the **Postgres Type** field, select the type of Postgres you want to use:

   - EDB Postgres Advanced Server is EDB's Oracle-compatible database offering. EDB Postgres Advanced Server is compatible with all the cluster types.

   - EDB Postgres Extended Server is EDB's PostgreSQL-compatible database offering that uses advanced logical replication.

   - PostgreSQL is the open-source, object-relational database management system. PostgreSQL is compatible with single-node and high-availability cluster types.

2. In the **Postgres Version** list, select the version of Postgres that you want to use.

3. HM supports multiple images of each Postgres database, stored in the image library. Each image is a configuration of the database that includes various extensions. Select the image that you want to use for your cluster. See [Asset library](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/image-management/asset-library/) for more information. Generally, images without `-full` at the end of the name have no extensions. With `-full` at the end of the name, the image has all available extensions except PostGIS.

**Instance Size** — Select the number of CPUs and the amount of memory for your cluster. The number of CPUs and the amount of memory you can select depends on available resources in your Kubernetes cluster.

### Storage

You can specify the following storage settings:

**Use a separate storage volume for Write-Ahead Logs** — By default, HM uses a separate storage volume for database storage and write-ahead log (WAL) files. This default gives best performance and reliability. Clear the check box to store WAL files on the same volume as the database storage.

**Database Storage** — Under **Database Storage** you can select the database storage class and size of the database storage volume in GiB. The available storage classes depend on what you have configured for your underlying infrastructure, for example, gp2 and gp3 for EKS deployments, or ssd-csi and standard-csi for RHOS deployments, etc.

**Write-Ahead Logs Storage** — Under **Write-Ahead Logs Storage**, you can select the WAL storage class and size of the WAL storage volume in GiB. The available storage classes depend on what you have configured for your underlying infrastructure, for example, gp2 and gp3 for EKS deployments, or ssd-csi and standard-csi for RHOS deployments, etc.

### Networking

For **Connectivity Type**, select whether to use private networking (the default) or public networking.

- **Private** networking allows only IP addresses in your private network to connect to your cluster.

- **Public** networking means that any client can connect to your cluster’s public IP address over the internet.

### Connections (read-only)

For **Distributed High Availability** clusters, you can enable a read-only connection per data group to route read-only operations to nodes that aren't currently designated as the write leader, reducing load on the write leader and improving overall performance.

**Read-Only Workloads** — Select the toggle to enable a dedicated read-only endpoint for your cluster.

When enabled, configure the following settings:

**Read-Only Workloads Networking** — Select whether to use private networking (the default) or public networking for the read-only endpoint.

- **Private** networking allows only IP addresses in your private network to connect via the read-only endpoint.

- **Public** networking means that any client can connect to the read-only endpoint’s public IP address over the internet.

  If you select **Public**, you can optionally **Use allowlists to restrict network access** and specify the IP ranges that are permitted to connect via the read-only endpoint.

Once enabled, the read-only connection string for each data group is available on the **Connect** tab of the cluster details.

### Backups

Change the default database backup retention period of 30 days using the
**Retention Period** controls in the **Backups** section. You can configure the
retention period in days, weeks, or months. Set a retention period
between 1 and 180 days, 1 and 25 weeks, or 1 and 6 months.

### Security

This section appears after you select **EDB Postgres Advanced Server** or **EDB Postgres Extended Server** as the database type and select the version and image. Changes here are applied to all data groups.

Enable **Transparent Data Encryption (TDE)** to use your own encryption key. This option is available for EDB Postgres Advanced Server and EDB Postgres Extended Server for version 15 and later.

Enable **TDE** by selecting the **Enable TDE** check box.

For a distributed high-availability cluster spanning multiple locations, each data group is created independently and can safely use a different customer-managed key per location. See [TDE across data centers](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/tde/) for details on how per-group keys are applied and how this differs from replica clusters.

To learn more about TDE support, see [Transparent Data Encryption](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/security/security/#your-own-encryption-key---transparent-data-encryption-tde).

## Database parameter configuration

Select the **DB Configuration tab** to configure the parameters for the database.

In the **Parameters** section, you can update the value of the database configuration parameters as needed.

The database parameters listed on the **DB Configuration** tab are also referred to as Grand Unified Configuration (GUC) variables. See [What Is a GUC Variable?](https://www.enterprisedb.com/blog/what-guc-variable) for more information.

The list of parameters is populated based on the type of database you selected on the **Cluster Settings** tab when you created your cluster. For more information about the parameters for your database type:

- For PostgreSQL parameters, see [Setting Parameters](https://www.postgresql.org/docs/current/config-setting.html) and [Server Configuration](https://www.postgresql.org/docs/current/runtime-config.html) in the Postgres documentation.

- For EDB Postgres Advanced Server, see [Summary of configuration parameters](https://www.enterprisedb.com/docs/epas/latest/reference/database_administrator_reference/02_summary_of_configuration_parameters/) and [Configuration parameters](https://www.enterprisedb.com/docs/epas/latest/database_administration/01_configuration_parameters/).

- For more information on the types of values the parameters accept, see [Parameter Names and Values](https://www.postgresql.org/docs/current/config-setting.html#CONFIG-SETTING-NAMES-VALUES). The types apply to both PostgreSQL and EDB Postgres Advanced Server parameters.

> **Note**
>
> You can make changes to database or server parameters after cluster creation is complete. Changing some parameters requires a restart.

### Modifying a parameter

1. Find the parameter you want to modify using these methods:
   - Search for a specific parameter using the search field.
   - Filter the parameters that are listed by selecting an option in the **Show only** list:
     - **Custom Values** — Shows only parameters that changed from the default values, either in the current session or modified in a previous session and applied to the cluster.
     - **Currently Edited Values** — Shows only parameters that changed during the current editing session.

2. Enter the new value in the parameter value field. Your entry can be a literal value or a [formula](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/formula/) that calculates the value based on other parameters.

   > **Warning**
   >
   > Parameters identified with a yellow exclamation point icon trigger a restart when you save your changes. The restart terminates all open connections and takes a few minutes to complete. It takes a few more seconds for the new connection to establish. During this process, you can't connect to the database.

## Managing data groups

You can duplicate, edit, and delete data groups:

- To duplicate a group, select **Duplicate**. Then edit the new group to differentiate it from the original. In multi-DC environments, you can select a different deployment location for the duplicated data group.

- Select **Edit** to make adjustments to the data group.

- Select **Delete** to delete a data group. You're prompted to confirm the deletion.

- To add a data group, select **Add Data Group**.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
