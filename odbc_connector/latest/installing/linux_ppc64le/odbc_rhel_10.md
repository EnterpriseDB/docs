---
title: Installing EDB ODBC Connector on RHEL 10 ppc64le
product: ODBC Connector
version: "18"
url: https://www.enterprisedb.com/docs/odbc_connector/latest/installing/linux_ppc64le/odbc_rhel_10/
lastModified: 2026-12-02T10:32:47+05:30
---

# Installing EDB ODBC Connector on RHEL 10 ppc64le

## Prerequisites

Before you begin the installation process:

- Install Postgres on a host that the product can connect to using a connection string. It doesn't need to be on the same host. See:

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

## Install the package

```shell
sudo dnf -y install edb-odbc
sudo dnf -y install edb-odbc-devel
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
