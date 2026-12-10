---
title: Installing PostgreSQL on RHEL 10 ppc64le
product: PostgreSQL
url: https://www.enterprisedb.com/docs/supported-open-source/postgresql/installing/linux_ppc64le/postgresql_rhel_10/
lastModified: 2026-12-02T10:32:47+05:30
---

# Installing PostgreSQL on RHEL 10 ppc64le

## Prerequisites

Before you begin the installation process:

- Set up the EDB repository.

  > **Note**
  >
  > Rather than use the EDB repository, you can obtain PostgreSQL installers and installation packages from the [PostgreSQL community downloads page](https://www.postgresql.org/download/).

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

- Make sure DNF installs PostgreSQL from the EDB repository.

  On RHEL 10.2, DNF can select PostgreSQL packages from the AppStream repository instead of the EDB repository. To make DNF prefer the EDB repository, set the EDB repository priority to 1.

  To make the change permanent, enter:

  ```shell
  sudo dnf config-manager --setopt=enterprisedb-enterprise.priority=1 --save enterprisedb-enterprise
  ```

  Alternatively, to apply the priority to a single installation only, add the `--setopt` option to the install command:

  ```shell
  sudo dnf install --setopt=enterprisedb-enterprise.priority=1 postgresql<xx>-server postgresql<xx>-contrib
  ```

  Where `<xx>` is the version of PostgreSQL you're installing.

## Install the package

```shell
sudo dnf -y install postgresql<xx>-server postgresql<xx>-contrib
```

Where `<xx>` is the version of PostgreSQL you are installing. For example, if you are installing version 18, the package name would be `postgresql18-server postgresql18-contrib`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
