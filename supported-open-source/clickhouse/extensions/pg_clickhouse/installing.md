---
title: Installing pg_clickhouse
description: Install the pg_clickhouse extension on your Postgres instance.
product: pg_clickhouse
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/installing/
lastModified: 2026-12-07T17:08:06Z
---

# Installing pg\_clickhouse

Run the following steps on your Postgres instance. For the supported platforms, Postgres versions, and Postgres distributions, see [Compatibility](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/compatibility/).

1. Set up the EDB repository for ClickHouse® and install the package for your Postgres distribution and version:

   ## Rocky Linux

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
   sudo dnf install -y <package-name>
   ```

   ## Debian

   ```bash
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   export EDB_SUBSCRIPTION_PLAN=clickhouse
   curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.deb.sh" | sudo -E bash
   sudo apt-get install -y <package-name>
   ```

   Where:

   - `<your-token>` is the token you received when you registered for the EDB subscription.
   - `<package-name>` is the package for your Postgres distribution and version, where `<version>` is the Postgres major version (16, 17, or 18):

     | Postgres distribution        | Package name                                   |
     | ---------------------------- | ---------------------------------------------- |
     | Community Postgres           | `edb-pg<version>-pg-clickhouse`                |
     | EDB Postgres Advanced Server | `edb-as<version>-pg-clickhouse`                |
     | EDB Postgres Extended Server | `edb-postgresextended-<version>-pg-clickhouse` |

     For example, `edb-pg17-pg-clickhouse` installs pg\_clickhouse for community Postgres 17, and `edb-as17-pg-clickhouse` installs it for EDB Postgres Advanced Server 17.

2. Create the extension in the database where you want to query ClickHouse, then verify the installation. pg\_clickhouse doesn't need an entry in `shared_preload_libraries`.

   ```sql
   -- in Postgres
   CREATE EXTENSION pg_clickhouse;
   SELECT pgch_version();
   ```

## Next steps

- [Querying ClickHouse® from Postgres](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/querying_from_postgres/): connect to ClickHouse and run queries.
- [Installing the ClickHouse server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/) or [creating a cluster with the Kubernetes operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/): set up the ClickHouse server pg\_clickhouse connects to.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
