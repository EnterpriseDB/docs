---
title: Installing WarehousePG Support
description: Learn how to install WarehousePG Support on your WarehousePG cluster.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/installing/
lastModified: 2026-12-15T14:27:59Z
---

# Installing WarehousePG Support

Install `whpg-support` on the coordinator host of your WarehousePG cluster. To collect diagnostics when the coordinator host is unavailable, install it on the standby host too. You don't need to install it on the other hosts, because the utility reaches them over Secure Shell (SSH).

## Prerequisites

- An [EDB subscription token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/) to download the package.

- Access to the cluster's administrative user, usually `gpadmin`, on the WarehousePG (WHPG) coordinator host, with the WarehousePG environment loaded. For example, if WarehousePG is installed in `/usr/edb/whpg7`, run the following command:

  ```bash
  source /usr/edb/whpg7/greenplum_path.sh
  ```

- [Passwordless SSH](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/install_whpg/#enabling-passwordless-ssh) from the host where you run the utility, the coordinator host or the standby host, to every host in the cluster, including itself, with each host's key already known.

- GNU `find`, `tar`, `gzip`, and `timeout` on every host.

## Downloading and installing the utility

1. On the coordinator host, add the EDB repository and install the package:

   ### RHEL 8, 9

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo dnf install -y edb-whpg-support
   ```

   ### RHEL 7

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_REPO=gpsupp
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_REPO/setup.rpm.sh" | sudo -E bash
   sudo yum install -y edb-whpg-support
   ```

   The package installs the utility as `/usr/edb/whpg-support/bin/whpg-support` and adds a link to it in the system `bin` directory, so `whpg-support` is on every user's path.

2. Verify the installation by checking the `whpg-support` version:

   ```bash
   whpg-support -version
   ```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
