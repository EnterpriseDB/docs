---
title: Installing pldebugger
description: Instructions for installing pldebugger on EDB Postgres Advanced Server, EDB Postgres Extended Server, and PostgreSQL.
product: pldebugger
url: https://www.enterprisedb.com/docs/pg_extensions/pldebugger/installing/
lastModified: 2026-12-15T11:33:58+05:30
---

# Installing pldebugger

## Linux

On Linux, `pldebugger` is a separate package that you install in addition to your Postgres server packages.

### Before you begin

- Install Postgres. See:

  - [Installing EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/installing/)

  - [Installing EDB Postgres Extended Server](https://www.enterprisedb.com/docs/pge/latest/installing/)

  - [Installing PostgreSQL](https://www.enterprisedb.com/docs/supported-open-source/postgresql/installing/)

- Set up the repository.

  Setting up the repository is a one-time task. If you've already set up your repository, you don't need to perform this step.

  To set up the repository, go to [EDB repositories](https://www.enterprisedb.com/repos-downloads) and follow the instructions provided there.

### Install the package

The syntax for the package install command is:

```shell
sudo <package-manager> -y install <package-name>
```

Where:

- `<package-manager>` is the package manager used with your operating system:

  | Package manager | Operating system                 |
  | --------------- | -------------------------------- |
  | dnf             | RHEL 8/9 and derivatives         |
  | yum             | RHEL 7 and derivatives, CentOS 7 |
  | zypper          | SLES                             |
  | apt-get         | Debian and derivatives           |

- `<package-name>` is the pldebugger package for the Postgres distribution and operating system you're using:

  | Postgres distribution        | RHEL, SLES, and derivatives                         | Debian and Ubuntu                                    |
  | ---------------------------- | --------------------------------------------------- | ---------------------------------------------------- |
  | EDB Postgres Advanced Server | `edb-as<postgres_version>-server-pldebugger`        | `edb-as<postgres_version>-server-pldebugger`         |
  | EDB Postgres Extended Server | `edb-postgresextended<postgres_version>-pldebugger` | `edb-postgresextended-pldebugger-<postgres_version>` |
  | PostgreSQL                   | `pldebugger_<postgres_version>`                     | `postgresql-<postgres_version>-pldebugger`           |

- `<postgres_version>` is the major version of Postgres you're using.

For example, to install `pldebugger` for EDB Postgres Advanced Server 18 on a RHEL 9 platform:

```shell
sudo dnf -y install edb-as18-server-pldebugger
```

## Windows

On Windows, `pldebugger` is included with the EDB installers for EDB Postgres Advanced Server and PostgreSQL. You don't need to install it separately.

## Installing a client

To debug programs, you also need a client. pgAdmin 4 and EDB Postgres Enterprise Manager (PEM) both include a debugger interface. If you installed EDB Postgres Advanced Server on a Windows host, pgAdmin 4 is installed automatically. On Linux, you can install it with your package manager. For example:

```shell
sudo yum install edb-pgadmin4*
```

For information about pgAdmin 4, see the [pgAdmin website](https://www.pgadmin.org/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
