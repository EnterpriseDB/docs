---
title: Configuration
description: Reference for the Lasso configuration file, including schedules, upload modes, services, and tags.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/
lastModified: 2026-12-17T13:19:36+01:00
---

# Configuration

Lasso is driven by a single configuration file passed as the first argument. The file can be
written in YAML, with a `.yaml` or `.yml` extension, or in JSON, with any other extension. Lasso
detects the format from the file extension. On a host, the package installs the configuration at
`/etc/lasso5/config.yaml`. See [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/). In Kubernetes, you don't write a
configuration file, because the Helm chart generates it. See
[Scope and credentials](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#scope-and-credentials).

The packaged configuration is meant for Lasso running as a systemd service with `--agent`. For
manual runs, with `--depth` or without a schedule, use a configuration file of your own instead of
the packaged one.

## Top-level structure

A configuration file has the following top-level structure. The tables that follow describe the
fields.

```yaml
company_id: <string>
upload_url: <string>
schedule:
  deep_scan: <cron>
  shallow_scan: <cron>
  telemetry: <cron>
concurrency:
  max_workers: <int>
  telemetry_timeout: <duration>
environment:
  type: <base entity type>
  config: { ... }
  services: { ... }
```

### Top-level fields

| Field         | Type   | Default                 | Description                                                                                                                                                                           |
| ------------- | ------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `company_id`  | string | _(none)_                | Company ID. Sent as the `X-API-Token` header on uploads and embedded in the payload. The `LASSO_COMPANY_ID` environment variable overrides it, so the ID can be kept out of the file. |
| `upload_url`  | string | `http://127.0.0.1:8080` | Base URL of the collections API. Both `http://` and `https://` are supported. The production endpoint is `https://systems-insights.enterprisedb.com/`.                                |
| `upload_mode` | string | `split`                 | How a collection is uploaded: `split` or `sync`. See [Choosing the upload mode](#choosing-the-upload-mode). An invalid value stops Lasso at startup.                                  |
| `schedule`    | object | _(empty)_               | Cron schedules used in agent mode.                                                                                                                                                    |
| `concurrency` | object | —                       | Parallel-execution settings.                                                                                                                                                          |
| `environment` | object | _(required)_            | The base entity to collect from and its nested services.                                                                                                                              |

## Schedule

Lasso uses the schedule only in agent mode. Each field is a standard 5-field cron expression. An
empty or omitted field disables that job. Defining at least one schedule makes Lasso run in agent
mode when `--depth` isn't passed. With no schedule and no `--agent` flag, Lasso instead runs a
single shallow collection and exits.

The following schedule disables deep scans, runs a shallow scan once a day at midnight, and
collects telemetry every minute:

```yaml
schedule:
  deep_scan: ""
  shallow_scan: "0 0 * * *"
  telemetry: "* * * * *"
```

When both scans are due in the same minute, Lasso runs only the deeper one, which is deep over
shallow. In agent mode, a scan, either scheduled or a Kubernetes ScanRequest, runs in a Lasso
process of its own, so telemetry keeps its minute while the scan runs. One scan runs at a time, and
a scheduled scan that comes due while another still runs is skipped.

## Concurrency

```yaml
concurrency:
  max_workers: 4
  telemetry_timeout: 50s
```

| Field               | Type     | Default | Description                                                                                                                                                                                                                                        |
| ------------------- | -------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `max_workers`       | int      | `4`     | Maximum number of goroutines used to collect scans and service instances in parallel.                                                                                                                                                              |
| `telemetry_timeout` | duration | `50s`   | Deadline for a telemetry collection. A service instance that hasn't answered by then is left out of that collection, so one slow instance doesn't hold up the others; until its collection finishes, later ones skip it. Negative for no deadline. |

See [Data collection depths](https://www.enterprisedb.com/docs/lasso/latest/data-collection/) for how parallelism is applied.

## Choosing the upload mode

`upload_mode` selects how a collection is delivered:

| `upload_mode`     | Depth              | Endpoint (relative to `upload_url`)  | Encoding                                      |
| ----------------- | ------------------ | ------------------------------------ | --------------------------------------------- |
| `split` (default) | `telemetry`        | `POST /api/v1/collections/telemetry` | gzip JSON body                                |
| `split` (default) | `shallow` / `deep` | `POST /api/v1/collections/scan`      | multipart form upload of `lasso-<id>.json.gz` |
| `sync`            | any                | `POST /api/v1/collections/ingest`    | gzip JSON body                                |

- `split` is the default. It routes lightweight telemetry to a synchronous endpoint and the
  heavier scan payloads to an asynchronous endpoint as a multipart file upload.
- `sync` sends the entire collection, scan and telemetry together, to a single synchronous ingest
  endpoint in one request, regardless of depth.

## Environment and services

The `environment` block describes the base entity Lasso collects from. Services nest beneath it,
and beneath one another, to arbitrary depth through the recursive `services` map. The following example shows the shape of the block, and the
table after it describes each field:

```yaml
environment:
  type: node
  enabled: true
  config: { ... }
  services:
    postgresql:
      - config: { host: localhost, port: 5432, user: postgres, dbname: postgres }
        services:
          pgd:
            - config: { ... }
```

### Entity / service fields

| Field      | Type   | Description                                                                                                                         |
| ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `type`     | string | The entity or service type. For the top-level `environment` this must be a base entity type: `node`, `postgresql`, or `kubernetes`. |
| `enabled`  | bool   | Optional. Set to `false` to skip this entity/service and its children. Defaults to enabled.                                         |
| `config`   | map    | Type-specific configuration (for example, database connection parameters).                                                          |
| `services` | map    | Child services, keyed by service type, each a list of instances.                                                                    |

### Service hierarchy

Each entity type only allows specific child service types. Lasso validates the hierarchy before
collecting. Base entities are the types you can use as the top-level `environment.type`, which are
`node`, `postgresql`, and `kubernetes`. All other collectors are services that must be nested
beneath a permitted parent.

| Parent       | Allowed child services                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `node`       | `postgresql`, `barman`, `pgbouncer`, `repmgr`, `etcd`, `patroni`, `pem_agent`, `pem_server`, `xdb`, `efm`, `pgd_proxy`, `harp` |
| `postgresql` | `pgd`                                                                                                                          |
| `kubernetes` | `namespace`, `k8s_operator`                                                                                                    |
| `namespace`  | `pod`                                                                                                                          |
| `pod`        | `postgresql`                                                                                                                   |

In a `kubernetes` environment, Lasso discovers the `namespace`, `pod`, and `k8s_operator` levels
from the cluster instead of listing them. See
[Scope and credentials](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#scope-and-credentials).

In a `kubernetes` environment, `config.pg_credentials_secret_pattern` is the name of the Secret holding a
cluster's credentials, with `{cluster}` replaced by its name. The default is `pg-creds-{cluster}`. The Helm chart
sets it to `lasso-{cluster}`, so the default applies only if you write the configuration file by hand.

See [Supported platforms](https://www.enterprisedb.com/docs/lasso/latest/supported-platforms/) for what each service collects.

### Service `config` parameters

PostgreSQL-family services, such as `postgresql`, `pgd`, and the database-backed EDB tools,
accept the following standard connection parameters in `config`:

| Key        | Description                                                                                                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `host`     | Host name or socket directory. Under a `node`, the server must be on that host: `localhost`, `127.0.0.1`, a socket directory, or empty. A server elsewhere is a `postgresql` environment of its own. |
| `port`     | Port number (default `5432`; EDB Postgres Advanced Server listens on `5444` by default).                                                                                                             |
| `user`     | Database user.                                                                                                                                                                                       |
| `dbname`   | Database to connect to.                                                                                                                                                                              |
| `password` | Password. Prefer a `.pgpass` file over putting it here.                                                                                                                                              |
| `passfile` | A `.pgpass` file to take the password from. Without it, the agent user's own `~/.pgpass` is used.                                                                                                    |
| `extra`    | Extra connection parameters, for example `sslmode=disable`.                                                                                                                                          |

Lasso connects as the configured `user`, not as the OS user of the server. We recommend a
dedicated monitoring role that's a member of `pg_monitor`. See
[Running as an agent](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-as-an-agent) for how to create the role and store its
password.

The `postgresql` collector also accepts a `collectors.deny` filter. It lists
catalog relations, which are views, to exclude from the deep catalog scan. Lasso skips any relation
named here and still collects all other relations.

```yaml
postgresql:
  - config:
      host: localhost
      port: 5432
      user: postgres
      dbname: postgres
      extra: sslmode=disable
      collectors:
        deny:
          relations:
            - pg_stat_activity
            - pg_stat_statements
```

### Including and excluding scan sections

Every service's `config` accepts a `scan_sections` key to control which of its scan sections run,
on top of the normal depth filtering, scoped to just this service instance. For depth filtering,
see [Data collection depths](https://www.enterprisedb.com/docs/lasso/latest/data-collection/).

```yaml
postgresql:
  - config:
      host: localhost
      port: 5432
      user: postgres
      dbname: postgres
      scan_sections:
        include: [postmaster_process]
        exclude: [global_catalog]
```

| Key       | Description                                                 |
| --------- | ----------------------------------------------------------- |
| `include` | Section names to force-enable, even if disabled by default. |
| `exclude` | Section names to skip, even if enabled by default.          |

Run `lasso5 --describe` to see every section's machine name and whether it's disabled by default.
Some sections, such as `postmaster_process`, are opt-in because they're comparatively expensive to
collect. The `exclude` list always wins if a name appears in both lists.

A handful of sections, for example `base`, are required and can't be excluded. Listing one in
`exclude` causes a configuration validation error at startup, as does listing an unknown section
name in either list.

### Running commands as another user

Some services can only be collected as a particular OS user. For example, `barman` refuses any
user but its `barman_user`, and PostgreSQL's data directory is readable only by its owner. The
following services accept a `run_as` key in their `config`, naming the OS user their commands and
file reads run as. Other services ignore it.

| Service               | Default `run_as`                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------- |
| `barman`              | `barman_user` from the barman config file, else `barman`                                           |
| `postgresql`          | The OS user running the server (for `pg_controldata`, and files in the data directory and `/proc`) |
| `repmgr`              | `postgres`                                                                                         |
| `efm`, `harp`, `etcd` | None: the agent's own user                                                                         |

How the switch happens depends on the agent's user:

- If the agent is already that user, commands run directly.
- If the agent is `root`, commands run directly as that user.
- If the agent is any other user, such as `enterprisedb` for the packaged service, commands run
  through `sudo -n -u <run_as>`, for the exact commands `/etc/sudoers.d/lasso5` allows. The package
  installs that file with every entry commented out. A command sudo doesn't allow runs as the
  agent's own user, with a warning in the log, and Lasso asks again every 5 minutes.

A sudoers entry must match the exact binary and arguments Lasso runs. Setting a service's
`config_file` adds it to the command, such as `barman -c <file>` or `repmgr -f <file>`. See
[Running as an agent](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-as-an-agent) for how to enable the entries.

```yaml
barman:
  - config:
      run_as: barman
```

### Adding tags

Every entity's and service's `config` accepts an optional `tags` map, so you can mark instances
with your own metadata, such as environment, region, or team. Each key takes a value or a list of
values. Lasso sends tags with that entity's data, and Systems Insights shows and filters by them.
`labels`, an older name that takes one value per key, is still read.

```yaml
postgresql:
  - config:
      host: localhost
      port: 5432
      user: lasso
      dbname: postgres
      tags:
        env: prod
        team: [payments, platform]
```

## Worked examples

### Collecting from a node with a local PostgreSQL

The sample file `sample-config-node.yaml` describes a host running a PostgreSQL instance on
`localhost:5432`, collecting a deep scan every 5 minutes and telemetry every minute.

```yaml
company_id: company_id_goes_here
upload_url: http://127.0.0.1:8080
schedule:
    deep_scan: '*/5 * * * *'
    shallow_scan:
    telemetry: '* * * * *'
environment:
    type: node
    services:
        postgresql:
            - config:
                host: localhost
                port: 5432
                user: postgres
                dbname: postgres
                extra: sslmode=disable
```

### Reading the packaged default configuration

The package installs this configuration file at `/etc/lasso5/config.yaml`. Besides a working PostgreSQL example, it documents
every other supported service as a commented-out block, so it doubles as a reference for everything
Lasso can collect from a `node`:

```yaml
company_id: company_id_goes_here
upload_url: https://systems-insights.enterprisedb.com/
schedule:
    deep_scan:
    shallow_scan: '0 0 * * *'
    telemetry: '* * * * *'
environment:
    type: node
    services:
        ## PostgreSQL on this host: host is localhost, 127.0.0.1, a unix socket
        ## path or omitted; port defaults to 5432 (5444 for EDB Postgres
        ## Advanced Server). user is a pg_monitor role:
        ##   CREATE ROLE lasso LOGIN PASSWORD '...' IN ROLE pg_monitor;
        postgresql:
            - config:
                host: localhost
                port: 5432
                user: lasso
                ## Its password goes in the service user's ~/.pgpass
                ## (/var/lib/edb/.pgpass), not here:
                ## https://www.postgresql.org/docs/current/libpq-pgpass.html
                # password: changeme
                dbname: postgres
                extra: sslmode=disable

            ## A second PostgreSQL instance (same postgresql: list, just another
            ## item) with a nested PGD (EDB Postgres Distributed) service. PGD
            ## only requires the BDR-enabled database name; the connection
            ## itself is inherited from the parent PostgreSQL config.
            # - config:
            #     host: localhost
            #     port: 5433
            #     user: postgres
            #     password: changeme
            #     dbname: bdrdb
            #     extra: sslmode=disable
            #   services:
            #     pgd:
            #         - config:
            #             dbname: bdrdb  # required: BDR-enabled database name

        ## PgBouncer connection pooler. All fields optional.
        # pgbouncer:
        #     - config:
        #         hostname: localhost  # default: localhost
        #         port: 6432           # default: 6432
        #         user: postgres       # default: postgres (pgbouncer admin console user)
        #         config_file: /etc/pgbouncer/pgbouncer.ini  # used for the configuration scan only

        ## Patroni HA manager (Linux only). All fields optional.
        # patroni:
        #     - config:
        #         config_file: /etc/patroni/patroni.yml  # default shown
        #         restapi_url: http://127.0.0.1:8008     # default: auto-derived from config_file
        #         cacert: /etc/patroni/ca.crt            # TLS client CA bundle
        #         cert: /etc/patroni/client.crt          # TLS client certificate
        #         key: /etc/patroni/client.key            # TLS client key

        ## etcd (Linux only). All fields optional.
        # etcd:
        #     - config:
        #         config_file: /etc/etcd/etcd.conf.yml  # default shown
        #         endpoints: http://127.0.0.1:2379       # default shown
        #         cacert: /etc/etcd/ca.crt               # TLS client CA bundle
        #         cert: /etc/etcd/client.crt             # TLS client certificate
        #         key: /etc/etcd/client.key                # TLS client key

        ## HARP - High Availability Routing for Postgres, PGD-4 era (Linux
        ## only). All fields optional.
        # harp:
        #     - config:
        #         config_file: /etc/harp/config.yml  # default shown
        #         harpctl_bin: /usr/bin/harpctl       # default shown
        #         host: 127.0.0.1                      # harp-proxy DB listen host (default shown)
        #         port: 6432                            # harp-proxy DB listen port (default shown)
        #         user: postgres                         # connection-probe user
        #         password: changeme                      # connection-probe password
        #         dbname: bdrdb                            # connection-probe database
        #         extra: sslmode=disable                    # appended raw to the DSN

        ## EFM - EDB Failover Manager (Linux only). All fields optional.
        # efm:
        #     - config:
        #         cluster_name: efm                     # default shown
        #         efm_bin: /usr/edb/efm-4.7/bin/efm      # default: auto-discovered by installed version
        #         config_dir: /etc/edb/efm-4.7             # default: auto-discovered by installed version

        ## Barman backup manager (Linux only). All fields optional.
        # barman:
        #     - config:
        #         config_file: /etc/barman.conf  # default shown

        ## repmgr replication management (Linux only). All fields optional.
        # repmgr:
        #     - config:
        #         config_file: /etc/repmgr.conf  # default shown

        ## xDB Replication Server / EPRS (Linux only). All fields optional.
        # xdb:
        #     - config:
        #         config_file: /etc/edb-repl.conf  # default shown
        #         install_path: /usr/edb/xdb        # default shown
        #         host: 127.0.0.1                    # controller/publication DB host
        #         port: 5432                          # controller/publication DB port
        #         user: postgres                       # controller/publication DB user
        #         password: changeme                    # controller/publication DB password
        #         dbname: postgres                       # controller/publication DB name
        #         extra: sslmode=disable                  # appended raw to the DSN
        #         pub_host: 127.0.0.1                      # publication server host (default shown)
        #         pub_port: 9051                            # publication server port (default shown)

        ## PEM Agent - Postgres Enterprise Manager (Linux only). All fields optional.
        # pem_agent:
        #     - config:
        #         config_file: /usr/edb/pem/agent/etc/agent.cfg  # default shown

        ## PEM Server - Postgres Enterprise Manager (Linux only). All fields optional.
        # pem_server:
        #     - config:
        #         install_path: /usr/edb/pem                # default shown
        #         host: 127.0.0.1                             # PEM backend DB host (default shown)
        #         port: 5432                                   # PEM backend DB port (default shown)
        #         user: postgres                                # PEM backend DB user
        #         password: changeme                             # PEM backend DB password
        #         dbname: pem                                     # PEM backend DB name (default shown)
        #         extra: sslmode=disable                           # appended raw to the DSN
        #         webserver_url: https://127.0.0.1:8443/pem          # default shown
        #         insecure_skip_verify: true                           # default: true (PEM uses a self-signed cert)

        ## PGD Proxy - EDB Postgres Distributed connection router (Linux only).
        ## All fields optional.
        # pgd_proxy:
        #     - config:
        #         config_file: /etc/edb/pgd-proxy/pgd-proxy-config.yml  # default shown
        #         proxy_bin: /usr/bin/pgd-proxy                          # default shown
        #         host: 127.0.0.1                                         # proxy DB listen host (default shown)
        #         port: 6432                                               # proxy DB listen port (default shown)
        #         user: postgres                                            # connection-probe user
        #         password: changeme                                         # connection-probe password
        #         dbname: bdrdb                                               # connection-probe database
        #         extra: sslmode=disable                                       # appended raw to the DSN
        #         health_url: https://127.0.0.1:9000                            # default: auto-derived from config_file
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
