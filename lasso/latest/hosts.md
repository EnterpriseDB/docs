---
title: Running Lasso on hosts
description: Install Lasso from the edb-lasso5 package on a Linux host, set it up as a service, and run it ad hoc.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/hosts/
lastModified: 2026-12-17T13:19:36+01:00
---

# Running Lasso on hosts

Install Lasso on a host, such as a physical server, a virtual machine, or a cloud instance running
Linux, using the `edb-lasso5` package. Lasso runs as a systemd service that collects on a schedule
and uploads each collection to Systems Insights. You can also run Lasso manually when you need a single
collection.

To run Lasso in a Kubernetes cluster instead, see [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/).

## Requirements

- A Linux host with a supported operating system and architecture. See
  [Supported platforms](https://www.enterprisedb.com/docs/lasso/latest/supported-platforms/#operating-systems-and-architectures).
- Any supported version of PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended, or
  EDB Postgres Distributed. See [Platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility)
  and [PGD compatibility](https://www.enterprisedb.com/docs/pgd/latest/overview/compatibility/).
- Your EDB subscription token, for the package repository.
- Your company ID and upload URL, from **Set up Lasso** in the **Collections** tab of
  [your company's page](https://systems-insights.enterprisedb.com/company/collections) in Systems Insights.
- HTTPS access to Systems Insights, unless you
  [collect to a file](#collecting-to-a-file-and-uploading-it).

The package installs a single self-contained binary, so there's no runtime or interpreter to
install.

## Installing the package

Configure the EDB repository with the setup script for your subscription, then install the
package. Replace `<EDB_TOKEN>` with your EDB subscription token. Lasso 5 is in the `standard`
repository, which enterprise subscriptions also include.

> **Note**
>
> You can't upgrade to Lasso 5 from Lasso 4. A new install is needed.

### Debian/Ubuntu

```bash
curl -1sLf 'https://downloads.enterprisedb.com/<EDB_TOKEN>/standard/setup.deb.sh' | sudo -E bash
sudo apt-get install -y edb-lasso5
```

### RHEL/Rocky/AlmaLinux

```bash
curl -1sLf 'https://downloads.enterprisedb.com/<EDB_TOKEN>/standard/setup.rpm.sh' | sudo -E bash
sudo dnf install -y edb-lasso5
```

Verify the installation by checking that Lasso reports its version:

```bash
lasso5 --version
```

The package installs the following files:

- `/usr/bin/lasso5` is the Lasso binary.
- `/etc/lasso5/config.yaml` is the default configuration file. The package marks it as a
  configuration file, so upgrades don't overwrite it.
- `/usr/lib/systemd/system/lasso5.service` is the systemd service unit. The package installs it
  disabled and stopped.
- `/etc/sudoers.d/lasso5` lists the commands the service may run as another user, all commented
  out. The package also marks it as a configuration file.

The service is left disabled on install, so you can review and edit the configuration before
Lasso begins collecting.

## Choosing how Lasso runs

You can run Lasso as an agent, run it ad hoc, or collect to a file.

- Run Lasso as an agent for ongoing, unattended collection. Lasso runs continuously as a systemd
  service, collects on the `schedule` in `/etc/lasso5/config.yaml`, and uploads each collection to
  Systems Insights.
  Follow [Running as an agent](#running-as-an-agent).
- Run Lasso ad hoc when you need a snapshot, for example while troubleshooting on a call with EDB
  support. You run `lasso5` manually and leave the service disabled. Follow
  [Running as an agent](#running-as-an-agent) up to step 5, then
  [Running ad hoc](#running-ad-hoc).
- Collect to a file when the host can't reach EDB's infrastructure directly, as in an air-gapped
  environment. You then upload the file from a machine that has access. See
  [Collecting to a file and uploading it](#collecting-to-a-file-and-uploading-it).

### Running as an agent

Configure Lasso to run as a systemd service. The service runs as the `enterprisedb` user, not
`root`. It connects to the Postgres instance on the same host over a TCP connection to
`localhost`, not a Unix socket, so Postgres must accept password logins from `localhost`. It takes
the password from that user's `~/.pgpass`. Set up the monitoring role and the password file before you start the service.

1. Create a monitoring role in Postgres. Use a `pg_monitor` role, not a superuser:

   ```sql
   CREATE ROLE lasso LOGIN PASSWORD 'choose-a-password' IN ROLE pg_monitor;
   ```

   `pg_hba.conf` must accept a password (`scram-sha-256` or `md5`) for `lasso` from `127.0.0.1`
   and `::1`.

   On EDB Postgres Distributed (PGD), also grant `bdr_monitor` in the PGD database. Without it, the
   PGD service reports its peer state as unknown. PGD replicates roles, so run the grant on one node:

   ```sql
   GRANT bdr_monitor TO lasso;
   ```

2. Give the service the password in `enterprisedb`'s `~/.pgpass`. The package gives that user
   a shell, so you can run the following command as that user:

   ```bash
   sudo -iu enterprisedb sh -c 'echo "localhost:5432:*:lasso:choose-a-password" >> ~/.pgpass && chmod 600 ~/.pgpass'
   ```

   The file must be readable by its owner only, or it's ignored. The package creates
   `enterprisedb` with `/var/lib/edb` as its home only if the user doesn't already exist. If EDB
   Postgres Advanced Server or another package created the user first, the package leaves the
   account as it is, except that it replaces a `nologin` shell with bash. Run
   `getent passwd enterprisedb` to find the home directory. The directory must exist and be owned
   by `enterprisedb`, because the service reads `~/.pgpass` from it.

3. Edit [`/etc/lasso5/config.yaml`](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/) and set your `company_id` and the `upload_url`. Both come from
   **Set up Lasso** in the **Collections** tab of your company's page in Systems Insights.

   Then check the following settings:

   - The PostgreSQL service's `user` is your role, `lasso` by default.
   - The PostgreSQL service's `port` matches the port PostgreSQL listens on, such as `5444` for EDB
     Postgres Advanced Server. The default is `5432`.
   - The other services on this host, such as Barman, PgBouncer, or PGD, are added. See
     [Environment and services](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#environment-and-services) for how to
     configure them.
   - Optionally, [tags](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#adding-tags) identify the host and its services.

   Check the `schedule` too. The service follows it, and the packaged configuration runs a shallow
   scan once a day at midnight and collects telemetry every minute. See
   [Configuration](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/) for what the file contains and every setting you can
   change.

4. Let the service read what PostgreSQL owns. Some data can only be read as the server's owner,
   such as `pg_controldata` and the files in its data directory, including `postgresql.conf` and
   `pg_hba.conf`. The service reads them through `sudo`, for the exact commands allowed in
   `/etc/sudoers.d/lasso5`. The package installs that file with every entry commented out, so
   uncomment the entry for PostgreSQL, and those for Barman or repmgr if they run on this host.

   Open the file with `visudo`, then run the second command to check its syntax:

   ```bash
   sudo visudo -f /etc/sudoers.d/lasso5
   sudo visudo -cf /etc/sudoers.d/lasso5
   ```

   Each entry must match the exact binary and arguments Lasso runs. When you set a service's
   `config_file` to a nondefault path, adjust its entry to match, and check the binary's path with `command -v`. Lasso rechecks the file every
   5 minutes, so no restart is needed. See
   [Running commands as another user](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#running-commands-as-another-user).

5. Perform a dry run as the service's user. The `--dry-run` flag connects to each configured
   service and reports whether it's up. Then run a single shallow collection to preview what Lasso
   sends:

   ```bash
   sudo -iu enterprisedb lasso5 /etc/lasso5/config.yaml --dry-run
   sudo -iu enterprisedb lasso5 /etc/lasso5/config.yaml --depth shallow --output-mode local | head
   ```

   The first command only checks connectivity. The second command collects once and prints the
   start of the payload instead of uploading it.

   Always pass `--depth` for a single run. The packaged configuration has a `schedule`, so without
   `--depth` Lasso starts collecting on that schedule and keeps running. See
   [Data collection depths](https://www.enterprisedb.com/docs/lasso/latest/data-collection/) for the depths and [Command line](https://www.enterprisedb.com/docs/lasso/latest/reference/command-line/)
   for every flag.

6. Enable and start the service, then send a first collection so the host appears in Systems Insights
   straight away:

   ```bash
   sudo systemctl enable --now lasso5
   sudo -iu enterprisedb lasso5 /etc/lasso5/config.yaml --depth deep --output-mode upload
   ```

   The service's first scan follows its `schedule`, which is midnight in the packaged
   configuration, and Systems Insights skips telemetry from a system it has no scan of yet.

7. Check the service status and logs:

   ```bash
   systemctl status lasso5
   journalctl -u lasso5 -f
   ```

Lasso now collects on the `schedule` in `/etc/lasso5/config.yaml` and uploads each collection to Systems
Insights. For how the service starts Lasso in agent mode, see
[Run modes](https://www.enterprisedb.com/docs/lasso/latest/reference/command-line/#run-modes).

#### Running the service as another user

To run the service as another user, override both its user and group. The sudoers entries name
`enterprisedb`, so change them too. This differs from the `run_as` setting, which sets the user for
individual commands. See
[Running commands as another user](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#running-commands-as-another-user). Running as `root` needs no sudoers entries, because Lasso then
switches user itself. Run `sudo systemctl edit lasso5` and add the following:

```ini
[Service]
User=postgres
Group=postgres
```

### Running ad hoc

Run Lasso manually when you need a one-off snapshot, for example because you're troubleshooting on
a call. Copy the packaged configuration file to a working file, so your changes don't alter what
the service collects, and run Lasso as `enterprisedb` so its `~/.pgpass` and sudoers entries apply:

```bash
sudo -iu enterprisedb cp /etc/lasso5/config.yaml lasso5-manual.yaml
sudo -iu enterprisedb lasso5 lasso5-manual.yaml --depth deep --output-mode file
```

Lasso writes the collection to the home directory of `enterprisedb`, `/var/lib/edb` by default, ready to
upload in Systems Insights. Always pass `--depth`, because Lasso otherwise keeps running on the packaged
`schedule`. See [Command line](https://www.enterprisedb.com/docs/lasso/latest/reference/command-line/) for the depths and output modes.

### Collecting to a file and uploading it

Collect to a file when the host can't reach EDB's infrastructure directly, as in an air-gapped
environment. You then upload the file from a machine that has access:

```bash
sudo -iu enterprisedb lasso5 /etc/lasso5/config.yaml --depth deep --output-mode file --output-dir /tmp
ls /tmp/lasso-*.json.gz
```

Lasso writes `lasso-<collection_id>.json.gz` to `--output-dir`. Without `--output-dir`, Lasso writes
the file to the current directory, which is the home directory of `enterprisedb`.
Copy the file to a machine that can reach Systems Insights and upload it from your company's page. The
file holds the same validated payload an upload sends. See [Collection payload](https://www.enterprisedb.com/docs/lasso/latest/reference/payload/).

## Keeping the company ID out of the configuration file

Any user can read `/etc/lasso5/config.yaml`. To keep the company ID out of it, leave
`company_id` empty and set the `LASSO_COMPANY_ID` environment variable instead. The variable
overrides the file, however you run Lasso.

To set it for the service, run `sudo systemctl edit lasso5` and add the following:

```ini
[Service]
Environment=LASSO_COMPANY_ID=<COMPANY_ID>
```

For an ad hoc run, set the variable in the environment of the `lasso5` command. See
[Configuration](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/) for the `company_id` setting.

## Uninstalling

Remove the package with your package manager, using `apt-get remove edb-lasso5` or
`dnf remove edb-lasso5`. The service is stopped and disabled as part of removal. These files and
objects stay behind:

- The `enterprisedb` user and its `~/.pgpass`, because EDB's server packages often share that user.
- On Debian and Ubuntu, `/etc/lasso5/config.yaml` and `/etc/sudoers.d/lasso5`. Use
  `apt-get purge edb-lasso5` to remove them too.
- The `lasso` role in PostgreSQL.

## Troubleshooting

| Symptom                                                                                                      | Cause, and fix                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Log: `run_as postgres: sudo does not allow /usr/bin/cat .../postgresql.conf`, and those settings are missing | The PostgreSQL entry in `/etc/sudoers.d/lasso5` is commented out, or doesn't match a nondefault `config_file`. See [step 4](#running-as-an-agent).                                                                                             |
| Log: `target entity has no scan`, and the host doesn't appear                                                | Systems Insights has no scan of the host yet. Send a deep collection, as in [step 6](#running-as-an-agent).                                                                                                                                    |
| PostgreSQL down in the dry run                                                                               | The role can't log in. Either `pg_hba.conf` doesn't accept its password from localhost ([step 1](#running-as-an-agent)), or `~/.pgpass` has another password, isn't mode `600`, or is in another user's home ([step 2](#running-as-an-agent)). |
| PGD peer state unknown                                                                                       | The role lacks `bdr_monitor`. See [step 1](#running-as-an-agent).                                                                                                                                                                              |
| A run by hand doesn't exit                                                                                   | No `--depth` was given, so the packaged configuration's `schedule` started the agent.                                                                                                                                                          |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
