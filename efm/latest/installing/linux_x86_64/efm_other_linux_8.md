---
title: Installing Failover Manager on AlmaLinux 8 or Rocky Linux 8 x86_64
product: Failover Manager
version: "5.6"
url: https://www.enterprisedb.com/docs/efm/latest/installing/linux_x86_64/efm_other_linux_8/
lastModified: 2026-12-08T20:08:38+05:30
---

# Installing Failover Manager on AlmaLinux 8 or Rocky Linux 8 x86\_64

## Prerequisites

Before you begin the installation process:

- Install Postgres on the same host (not needed for witness nodes).

  - See [Installing EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/installing/)

  - See [PostgreSQL Downloads](https://www.postgresql.org/download/)

- Set up the EDB repository.

  Setting up the repository is a one-time task. If you already set up your repository, you don't need to perform this step.

  To determine if your repository exists, enter:

  `dnf repolist | grep enterprisedb`

  If no output is generated, the repository is installed.

  To set up the EDB repository:

  1. Go to [EDB repositories](https://www.enterprisedb.com/repos-downloads).

  2. Select the button that provides access to the EDB repository.

  3. Select the platform and software that you want to download.

  4. Follow the instructions for setting up the EDB repository.

- Install the EPEL repository:

  ```shell
  sudo dnf -y install epel-release
  ```

- Enable additional repositories to resolve dependencies:
  ```shell
  sudo dnf config-manager --set-enabled powertools
  ```

## Install the package

```shell
sudo dnf -y install edb-efm<5x>
```

Where `<5x>` is the version of Failover Manager that you're installing. For example, if you're installing version 5.6, the package name is `edb-efm56`.

The installation process creates a user named efm that has privileges to invoke scripts that control the Failover Manager service for clusters owned by enterprisedb or postgres.

## Initial configuration

If you're using Failover Manager to monitor a cluster owned by a user other than enterprisedb or postgres, see [Extending Failover Manager permissions](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/04_extending_efm_permissions/#extending_efm_permissions).

After installing on each node of the cluster:

1. Modify the [cluster properties file](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/01_cluster_properties/#cluster_properties) on each node.
2. Modify the [cluster members file](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/03_cluster_members/#cluster_members) on each node.
3. If applicable, configure and test virtual IP address settings and any scripts that are identified in the cluster properties file.
4. Start the agent on each node of the cluster. For more information, see [Controlling the Failover Manager service](https://www.enterprisedb.com/docs/efm/latest/08_controlling_efm_service/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
