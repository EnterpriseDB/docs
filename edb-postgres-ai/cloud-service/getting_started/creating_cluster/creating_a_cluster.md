---
title: Creating a cluster
description: Describes cluster creation options for single node and high availability deployments
product: EDB Postgres AI Cloud Service
url: https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/creating_cluster/creating_a_cluster/
lastModified: 2026-12-10T22:26:47Z
---

# Creating a cluster

## Prerequisites

Before creating your cluster, make sure you have enough resources. Without enough resources, your request to create a cluster fails.

- If your cloud provider is Azure, see [Preparing your Azure account](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/your_cloud_account/preparing_cloud_account/preparing_azure/).
- If your cloud provider is AWS, see [Preparing your AWS account](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/your_cloud_account/preparing_cloud_account/preparing_aws/).
- If your cloud provider is Google Cloud, see [Preparing your Google Cloud account](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/your_cloud_account/preparing_cloud_account/preparing_gcp/).
- Activate a region before cluster creation. See [Activating regions](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/your_cloud_account/managing_regions/).

## Create a cluster

1. Sign in to the [EDB Postgres AI Console](https://portal.biganimal.com).

2. On the **Overview** or **Clusters** page, select **Create New** > **Database cluster**.

3. On the **Create Cluster** page, specify the cluster settings on the following tabs:
   - [**Cluster Info**](#cluster-info-tab)
   - [**Cluster Settings**](#cluster-settings-tab)
   - [**DB Configuration** ](#db-configuration-tab) (optional)
   - [**Additional Settings**](#additional-settings-tab) (optional)

4. Select **Create Cluster**. It might take a few minutes to deploy.

> **Note**
>
> When you don't configure settings on optional tabs, the default values are used.

## Cluster Info tab

1. Select the type of cluster to deploy.

   - [Single Node](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/supported_cluster_types/single_node/) creates a cluster with one primary and no standby replicas. Suited for test environments where high availability might not be required. You can create single-node clusters running PostgreSQL, EDB Postgres Extended Server or EDB Postgres Advanced Server.

   - [Primary/Standby High Availability](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/supported_cluster_types/primary_standby_highavailability/) creates a cluster with one primary and one or two standby replicas in different availability zones. You can create primary/standby high-availability clusters running PostgreSQL, EDB Postgres Extended Server or EDB Postgres Advanced Server. If you enable read-only workloads, then you might have to raise the IP address resource limits for the cluster.

   - [Distributed High Availability](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/supported_cluster_types/distributed_highavailability/) creates a cluster, powered by [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/), with up to two data groups spread across multiple cloud regions to deliver higher performance and faster recovery. You can create distributed high-availability clusters running PostgreSQL, EDB Postgres Extended Server, or EDB Postgres Advanced Server. See [Creating a distributed high-availability cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/creating_cluster/creating_a_dha_cluster/) for instructions.

   See [Supported cluster types](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/supported_cluster_types/) for more information about the different cluster types.

   > **Note**
   >
   > You can't switch from a single-node or primary/standby high-availability cluster to a distributed high-availability cluster or vice versa.

2. Select the number of standby replicas for your primary/standby high-availability cluster.

3. Select the cloud provider and region for your cluster. If you haven't connected your account to EDB Postgres AI Console yet, see [Connecting to your cloud](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/your_cloud_account/connecting_to_your_cloud/).

   > **Tip**
   >
   > For the best performance, we strongly recommend that this region be the same as your other resources that communicate with your cluster. For a list of available regions, see [Supported regions](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/supported_regions/). If you're interested in deploying a cluster to a region that isn't currently available, contact [Support](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/support_services/).

4. Select **Next: Cluster Settings** to continue to specify the required settings for your cluster.

## Cluster Settings tab

1. In the **Cluster Name** field, enter the name for your cluster.

2. In the **Password** field, enter a password for your cluster. This is the password for the user edb\_admin.

3. Under **Tags**, select **+**.

4. To assign an existing tag, in the search bar under **Tags**, enter a tag name. To add a new tag, instead select **+ Add Tag**.

5. In the **Database Type** section:

   1. In the **Postgres Type** field, select the type of Postgres you want to use:

      - **[PostgreSQL](https://www.enterprisedb.com/docs/supported-open-source/postgresql/)** is the open-source, object-relational database management system. PostgreSQL is compatible with single-node and primary/standby high-availability cluster types.

      - **[EDB Postgres Extended Server](https://www.enterprisedb.com/docs/pge/latest/)** is EDB's PostgreSQL-compatible database offering that uses advanced logical replication.

      - **[EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/)** is EDB's Oracle-compatible database offering. View [a quick demonstration of Oracle compatibility on EDB Postgres AI](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/demonstration_oracle_compatibility/). EDB Postgres Advanced Server is compatible with all three cluster types.

   2. In the **Postgres Version** list, select the version of Postgres that you want to use. See [Database version policy](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/supported_database_versions/) for more information.

6. In the **Instance Type** section:

   1. Select the category that works best for your applications and workload:

      - **General purpose** if you don't require memory or compute optimization

      - **Memory optimized** for large data sets

      - **Compute optimized** for compute bound applications

   2. Select the instance series and size. See [Sizes for virtual machines in Azure](https://docs.microsoft.com/en-us/azure/virtual-machines/sizes), [Amazon EC2 Instance Types](https://aws.amazon.com/ec2/instance-types/), or the [Google Cloud Machine families resource and comparison guide](https://cloud.google.com/compute/docs/machine-resource) for information to help you choose the appropriate instance type.

      > **Note**
      >
      > When provisioning a cluster, some CPU and memory resources are reserved for use by EDB Postgres AI and your cloud provider. For example, when using Kubernetes, provisioning a server with 8GB of memory yields only about 6GB of memory after accounting for the requirements of Kubernetes and EDB Postgres AI.

      > **Tip**
      >
      > To maximize your disk size for AWS, select R5b as your instance and then io2 Block Express as your storage to get a maximum disk size of 64 TB and 256,000 IOPS.

7. In the **Storage** section:

   By default, the **Database Storage** volume stores the Postgres data and the write-ahead logs (WAL) together. If you want to improve write performance for WAL files, you can allocate separate storage volume for the WAL files. To allocate separate storage volume for WAL files, select **Use a separate storage volume for Write-Ahead Logs**. Then select the volume type, size, IOPS, and disk throughput separately for **Database Storage** and **Write-Ahead Logs Storage**. If you allocate separate storage volume for the WAL files, you have to pay cloud infrastructure costs for the second volume. Once separate storage volume is allocated for WAL files, you can't remove it from the cluster settings later on.

   From the **Volume Type** list, select your volume type.

   <details>
   <summary><p>Azure</p></summary>

   For Azure, in **Volume Type**, select **Premium SSD** or **Ultra Disk**. Compared to Premium SSD volumes, ultra disks offer lower-latency, high-performance options and direct control over your disk's input/output operations per second (IOPS). For EDB Postgres AI, we recommend using ultra disks for workloads that require the most demanding performance. See [Using Azure ultra disks](https://docs.microsoft.com/en-us/azure/virtual-machines/disks-enable-ultra-ssd?tabs=azure-portal) for more information.

   - For Premium SSD, in **Volume Properties**, select the type and amount of storage needed for your cluster. See [Azure Premium SSD storage types](https://docs.microsoft.com/en-us/azure/virtual-machines/disks-types#premium-ssds) for more information.

   - For ultra disk, in **Volume Properties**, select the disk size and IOPS for your cluster. EDB Postgres AI calculates disk throughput based on your IOPS settings, but you have the option of updating the value.

     > **Important**
     >
     > While setting the required IOPS for the disk that you selected, consider the VM limits that are tied to the VM size that you selected. See [Ultra disk IOPS](https://docs.microsoft.com/en-us/azure/virtual-machines/disks-types#ultra-disk-iops) for more information.

   </details>

   <details>
   <summary><p>AWS</p></summary>

   For AWS, in **Volume Type**, select **General Purpose SSD (GP3)**, **io2**, or **io2 Block Express**.

   > **Note**
   >
   > io2 Block Express is available for selected instance types, such as R5b. However, you can't switch between io2 and io2 Block Express after creating your cluster.

   In **Volume Properties**, select the disk size for your cluster, and configure the IOPS.

   </details>

   <details>
   <summary><p>GCP</p></summary>

   For Google Cloud, in  **Volume Type**, select **SSD Persistent Disk**.

   In **Volume Properties**, select the disk size for your cluster.

   </details>

   > **Note: Note for all cloud providers**
   >
   > When provisioning database storage, not all of the storage space you specify is available for holding your data. Some space is reserved for other purposes. For a full explanation of the structure of a Postgres data directory, see [Database File Layout](https://www.postgresql.org/docs/current/storage-file-layout.html). You can make more storage space available for data if you specify separate storage for write ahead logs (WAL).

8. In the **Networking** section:&#x20;

   In **Connectivity Type**, specify whether to use private or public networking. Networking is set to **Public** by default. Public means that any client can connect to your cluster’s public IP address over the internet. Optionally, you can limit traffic to your public cluster by specifying an IP allowlist, which allows access only to certain blocks of IP addresses. To limit access, select **Use allowlists** and add one or more classless inter-domain routing (CIDR) blocks. CIDR is a method for allocating IP addresses and IP routing to a whole network or subnet. If you have any CIDR block entries, access is limited to those IP addresses. If none are specified, all network traffic is allowed.

   Private networking allows only IP addresses in your private network to connect to your cluster.

   See [Cluster networking architecture](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/getting_started/your_cloud_account/cluster_networking/) for more information.

9. To optionally make updates to your database configuration parameters, select **Next: DB Configuration**.

> **Note**
>
> Make changes to database or server parameters after cluster creation is complete. Changing some parameters requires a restart.

## DB Configuration tab

In the **Parameters** section, you can update the value of the database configuration parameters as needed.

To update the parameter values, see [Modifying your database configuration parameters](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/managing_your_cluster/modifying_your_cluster/05_db_configuration_parameters/).

For other optional settings, select **Next: Additional Settings**.

## Additional Settings tab

### Volume Snapshots

Enable **Volume Snapshots** to take the snapshot backups. The snapshot backups are stored on the disk in the same region without degrading the performance. It might increase the storage costs on your cloud service provider. By default, the snapshot backups are stored on the disk for 30 days.

### Backups

Change the default database backup retention period of 30 days using the
**Retention Period** controls in the **Backups** section. You can configure the
retention period to a number of days, weeks, or months. The retention period
must be between 1-180 days, 1-25 weeks, or 1-6 months.

You can schedule a backup start time in UTC. You can choose hours and minutes in 24-hour format or choose now to start the backup immediately.

Cloud Service deletes backups older than the retention period.

### Access

#### Identity and Access Management (IAM) Authentication

Enable **Identity and Access Management (IAM) Authentication** to turn on the ability to log in to Postgres using your AWS IAM credentials. For this feature to take effect, after you create the cluster, you must add each user to a role that uses AWS IAM authentication in Postgres. For details, see [IAM authentication for Postgres](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/postgres_access/database_authentication/#iam-authentication-for-postgres).

#### Superuser Access

Enable **Superuser Access** to grant superuser privileges to the edb\_admin role. This option is available for single-node and primary/standby high-availability clusters. See [Notes on the edb\_admin role](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/postgres_access/admin_roles/#notes-on-the-edb_admin-role).

### Maintenance

Enable the **Custom Maintenance Window** option and use the controls to set a weekly 60-minute maintenance window in which maintenance upgrades occur for the cluster. If you don't set a window, the updates are applied at EDB's discretion with prior notification.

> **Note**
>
> Typically, maintenance updates take only a few minutes to complete.

For more information, see [Periodic maintenance](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/managing_your_cluster/periodic_maintenance/).

### Extensions

Enable **pgvector** extension to add support for vector storage and vector similarity search in Postgres. For more information, see [Blog on Vector](https://www.enterprisedb.com/blog/what-is-pgvector).

Enable **PostGIS** extension to extend the capabilities of PostgreSQL relational database by adding support for sorting, indexing and querying the geographic data.

### Connections

#### Read-only workloads

> **Note**
>
> The **Read-only Workloads** option is not available on single node clusters.

Enable **Read-only Workloads**. This feature directs read-only operations exclusively toward replicas. If this option is enabled, you might have to raise the IP address resource limits for the cluster:

- For Azure, the IP address quota is Standard Public IP Address.

- For AWS, the IP address quota is Elastic IP. You might also have to increase the **Network Load Balancers per Region** value.

When enabling read-only workloads, keep in mind:

- Read-only workloads are routed to Postgres physical standbys. Commands run on read-only workloads aren't filtered by Cloud Service. The connection is read-only because it runs on a standby replica where Postgres doesn't permit changes to the contents of database tables. A privileged connection to a standby replica can still execute other sensitive commands permitted by Postgres on standby replicas. For example, it can modify replication slots or Postgres configuration settings, terminate backends, see activity from other users, and more. We recommend that you use a Postgres role with minimal privileges for your application, even for read-only workloads.

- Advisory locks aren't replicated between Postgres nodes, so advisory locks taken on a standby replica don't conflict with advisory locks taken on the primary or another standby replica. We recommend that applications that rely on advisory locking avoid using read-only workloads for those transactions.

For information on replication lag while using read-only workloads, see [Standby replicas](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/supported_cluster_types/primary_standby_highavailability/#standby-replicas).

#### PgBouncer

> **Note**
>
> Enabling PgBouncer incurs additional costs. For more information, see [PgBouncer costs](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/pricing_and_billing/#pgbouncer-costs).

Enable **PgBouncer** to have it manage your connections to Postgres databases and help your workloads run more efficiently — all entirely managed by Cloud Service. Learn more about [EDB PgBouncer](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/references/poolers/).

Use the **PgBouncer Configuration Settings** menu to set PgBouncer-specific settings. Select the **Read-Write** and **Read-Only** tabs according to the type of connection you want to configure. The **Read-Only** tab is available if you're creating a primary/standby high-availability cluster and have enabled read-only workloads.

### Security

Enable **Transparent Data Encryption (TDE)** to use your own encryption key. This option is available for EDB Postgres Advanced Server and EDB Postgres Extended Server for version 15 and later. Select an encryption key from your project and region to encrypt the cluster with TDE. To learn more about TDE support, see [Transparent Data Encryption](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/security/security/#your-own-encryption-key---transparent-data-encryption-tde).

> **Note: Important**
>
> - To enable and use TDE for a cluster, you must first enable the encryption key and add it at the project level before creating a cluster.
>   To add a key, see [Adding a TDE key at project level](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/console/using/projects/settings/security/#adding-a-tde-key).
> - To enable and use TDE for a cluster, you must complete the configuration on the platform of your key management provider after creating a cluster. See [Completing the TDE configuration](#completing-the-tde-configuration) for more information.

#### Completing the TDE configuration

After you create the cluster in the EDB Postgres AI Console, the console will display the **Waiting for access to encryption key** state. To complete the configuration and enable the key sync between Cloud Service and the key management platform you must grant encrypt and decrypt permissions to your key:

1. In EDB Postgres AI Console, select the cluster name and access the cluster's page. See the **Action required: grant key permissions to activate the cluster**.

2. Follow the on-screen guide to grant encrypt and decrypt permissions to your key. The instructions differ depending on the cloud provider of your key. Some additional guidance:

   <details>
   <summary><p>AWS</p></summary>

   1. Copy the **Principal** identifier to your clipboard.
   2. Go to the AWS console, and navigate to the **Key Management Service**.
   3. Select **Customer-managed keys**, and **Edit policy** for your key.
   4. Append a new policy statement where the `Principal.AWS` field contains the **Principal** identifier you copied earlier and the `Principal.Action` field contains **kms:Encrypt** and **kms:Decrypt** permissions.

      This example contains the default AWS policy statement and the BigAnimal policy statement that corresponds to the TDE configuration:

      ```
      {
           "Version": "2012-10-17",
           "Id": "key-consolepolicy-3",
           "Statement": [
               {
                   "Sid": "Enable IAM User Permissions",
                   "Effect": "Allow",
                   "Principal": {
                       "AWS": "arn:aws:iam::<aws_project_id>:root"
                   },
                   "Action": "kms:*",
                   "Resource": "*"
               },
               {
                   "Sid": "Enable TDE on cluster ExampleCluster",
                   "Effect": "Allow",
                   "Principal": {
                       "AWS": "arn:aws:iam::<aws_project_id>:role/<pg_cluster_role>"
                   },
                   "Action": [
                       "kms:Encrypt",
                       "kms:Decrypt"
                   ],
                   "Resource": "*"
               }
           ]
       }
      ```

   </details>

   <details>
   <summary><p>GCP</p></summary>

   1. Copy the **service account** to your clipboard.
   2. On the Google Cloud console, select **Security**, **VIEW BY PRINCIPALS**, and **GRANT ACCESS** for your key.
   3. Paste the service account into the **New principals** field.
   4. Assign the `Cloud KMS CryptoKey Decrypter` and `Cloud KMS CryptoKey Encrypter` roles and save.

   </details>

   <details>
   <summary><p>Azure</p></summary>

   1. Copy the **MSI Workload Identity** to your clipboard.
   2. On the Microsoft Azure console, navigate to **Key vaults**.
   3. Select the key. Go to **Access configuration** and set the **Permission model** to **Vault access policy**.
   4. Select **Access policies**.
   5. Select **Create**.
   6. In **Permissions**, select **Encrypt** and **Decrypt**.
   7. In **Principal**, paste the MSI Workload Identity you copied earlier and finish creating the policy.

   </details>

## What’s next

After you create your cluster, use these resources to learn about cluster use and management:

- [Using your cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/)
- [Managing Postgres access](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/postgres_access/database_authentication/)

## Related CLI commands

For information on related CLI commands, see:

- [Managing clusters using the CLI](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/cli/managing_clusters/)
- [Maintenance windows CLI command](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/cli/using_features/#maintenance-windows-cli-command)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
