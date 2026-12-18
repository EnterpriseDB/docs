---
title: Installing Hadoop Foreign Data Wrapper on RHEL 10 ppc64le
product: Hadoop Data Adapter
version: "2"
url: https://www.enterprisedb.com/docs/hadoop_data_adapter/latest/installing/linux_ppc64le/hadoop_rhel_10/
lastModified: 2026-12-02T10:32:47+05:30
---

# Installing Hadoop Foreign Data Wrapper on RHEL 10 ppc64le

## Prerequisites

Before you begin the installation process:

- Install Postgres on the same host. See:

  - [Installing EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/installing/)

  - [Installing PostgreSQL](https://www.postgresql.org/download/)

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
  sudo dnf -y install https://dl.fedoraproject.org/pub/epel/epel-release-latest-10.noarch.rpm
  ```

- Refresh the cache:
  ```shell
  sudo dnf makecache
  ```

- Enable additional repositories to resolve dependencies:
  ```shell
  ARCH=$( /bin/arch ) subscription-manager repos --enable "codeready-builder-for-rhel-10-${ARCH}-rpms"
  ```

## Install the package

```shell
# For EDB Postgres Advanced Server:
sudo dnf -y install edb-as<X>-hdfs_fdw

# For EDB Postgres Extended Server:
sudo dnf -y install edb-postgresextended<X>-hdfs-fdw

# For PostgreSQL:
sudo dnf -y install postgresql-<X>-hdfs-fdw
```

Where `<X>` is the version of your Postgres.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
