---
title: Installing EDB Data Migration Service agent on SLES 15 x86_64
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/installing_agent/linux_x86_64/edb-dms-agent_sles_15/
lastModified: 2026-12-18T15:37:45-05:00
---

# Installing EDB Data Migration Service agent on SLES 15 x86\_64

## Prerequisites

Before you begin the installation process:

- Set up the EDB repository.

  Setting up the repository is a one-time task. If you already set up your repository, you don't need to perform this step.

  To determine if your repository exists, enter:

  `zypper lr -E | grep enterprisedb`

  If no output is generated, the repository is installed.

  To set up the EDB repository:

  1. Go to [EDB repositories](https://www.enterprisedb.com/repos-downloads).

  2. Select the button that provides access to the EDB repository.

  3. Select the platform and software that you want to download.

  4. Follow the instructions for setting up the EDB repository.

- Activate the required SUSE module:

  ```shell
  sudo SUSEConnect -p PackageHub/15.7/x86_64

  ```

- Refresh the metadata:
  ```shell
  sudo zypper refresh
  ```

## Install the package

Install the EDB DMS agent (packaged as `cdcagent`):

```shell
sudo zypper install cdcagent
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
