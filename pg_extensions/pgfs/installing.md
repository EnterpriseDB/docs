---
title: Installing PGFS
product: pgfs
url: https://www.enterprisedb.com/docs/pg_extensions/pgfs/installing/
lastModified: 2026-12-22T13:23:26+01:00
---

# Installing PGFS

PGFS extension is supported on the same platforms as the Postgres distribution you're using. See:

- [PostgreSQL product compatibility](https://www.enterprisedb.com/resources/platform-compatibility#pg)

- [EDB Postgres Advanced Server product compatibility](https://www.enterprisedb.com/platform-compatibility#epas)

- [EDB Postgres Extended Server product compatibility](https://www.enterprisedb.com/resources/platform-compatibility#epas_extended)

## Prerequisites

Before you begin the installation process:

1. Install Postgres. See:

   - [Installing PostgreSQL](https://www.enterprisedb.com/docs/supported-open-source/postgresql/installing/)

   - [Installing EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/installing/)

   - [Installing EDB Postgres Extended Server](https://www.enterprisedb.com/docs/pge/latest/installing/)

2. Set up the repository.

   Setting up the repository is a one-time task. If you've already set up your repository, you don't need to perform this step.

   To set up the repository, go to [EDB repositories](https://www.enterprisedb.com/repos-downloads) and follow the instructions provided there.

## Install the package

The syntax to install the package is:

```shell
# For Debian/Ubuntu:
sudo apt-get install edb-<postgres><postgres_version>-pgfs

# For Linux:
sudo dnf install edb-<postgres><postgres_version>-pgfs
```

Where

- `<postgres>` is the distribution of Postgres you're using:

  | Postgres distribution               | Value            |
  | ----------------------------------- | ---------------- |
  | PostgreSQL                          | pg               |
  | EDB Postgres Advanced Server (EPAS) | as               |
  | EDB Postgres Extended               | postgresextended |

- `<postgres_version>` is the version of Postgres you're using.

For example, to install PGFS for EDB Postgres Advanced Server 17 on Debian/Ubuntu:

```shell
sudo apt-get install edb-as17-pgfs
```

For example, to install PGFS for PostgreSQL 16 on RHEL8:

```shell
sudo dnf install edb-pg16-pgfs
```

Each package includes the licenses of the third-party code it contains. RPM packages install them in `/usr/share/licenses/<package>/THIRD_PARTY_NOTICES`. Debian packages install them in `/usr/share/doc/<package>/copyright`. The extension image has them in `/licenses/pgfs/THIRD_PARTY_NOTICES`.

After installing `PGFS` package, see [Configuring PGFS](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/) for the next steps.

## Upgrading PGFS

To upgrade, install the new package and then update the extension in each database that uses it:

```sql
ALTER EXTENSION pgfs UPDATE;
```

Upgrading to PGFS 4.0.0 changes who can create and use storage locations:

- The upgrade revokes `USAGE` on the `pgfs_fdw` foreign data wrapper from `PUBLIC`. Only superusers and roles with `USAGE` on `pgfs_fdw` can create storage locations. Before you upgrade, grant `USAGE` to the roles that create storage locations. The grant also works on earlier versions. See [Granting the right to create storage locations](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#granting-the-right-to-create-storage-locations).
- Storage locations whose owner isn't a superuser and has no `USAGE` on `pgfs_fdw` stop working. The upgrade lists them in a warning. Grant the owner `USAGE`, or give the location to a role that has it with `ALTER SERVER ... OWNER TO`.
- The upgrade lists the roles that still hold `USAGE` on `pgfs_fdw` in a second warning. Check that each of them should be able to create storage locations.
- `pgfs.create_storage_location` fails when the name exists. Scripts that call it repeatedly must check for the location first.
- User mappings of roles without `USAGE` on `pgfs_fdw` can hold only credentials. See [Letting other roles use a storage location](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#letting-other-roles-use-a-storage-location).
- Token and key files must be under `pgfs.secret_allowed_path_prefix`. For its default, see [Secret files](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#secret-files). Set it before you upgrade if your storage locations use token files elsewhere, such as under `/var/run/secrets`. See [Secret files](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#secret-files).
- With an egress allowlist, PGFS also checks token, metadata, and proxy endpoints, and Azure allowlists must list the `.blob.` host. See [Network egress](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#network-egress).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
