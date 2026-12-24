---
title: Command line
description: Reference for the lasso5 command, its run modes, output modes, and flags.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/reference/command-line/
lastModified: 2026-12-17T13:19:36+01:00
---

# Command line

Invoke Lasso with the path to a configuration file and optional flags:

```bash
lasso5 [config_path] [flags]
```

The configuration file path is a required positional argument. See
[Configuration](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/) for the file format.

```bash
lasso5 /etc/lasso5/config.yaml --depth deep --output-mode local
```

On a host, see [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-as-an-agent) for how to run Lasso as the
service's user. In Kubernetes, the Helm chart runs Lasso for you, and you request scans with
`ScanRequest` resources. See [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#requesting-scans).

## Run modes

Lasso runs either as a single run or as a long-lived agent. Lasso selects the mode as follows:

1. If `--agent` is passed, Lasso runs in agent mode. The `--agent` flag takes precedence over
   `--depth`.
2. Otherwise, if `--depth` is supplied, Lasso runs that single collection and exits.
3. Otherwise, if a `schedule` is defined in the configuration file, Lasso runs in agent mode.
4. Otherwise, Lasso runs a single shallow collection and exits.

### Single run

When `--depth` is supplied, Lasso runs a single collection at the requested depth and exits.
Single runs are useful for ad hoc diagnostics, testing a configuration, or producing a one-off
report. The following command collects a deep scan once and prints the JSON payload to stdout:

```bash
lasso5 /etc/lasso5/config.yaml --depth deep --output-mode local
```

`--depth` overrides any schedule defined in the configuration file.

When `--depth` is omitted, no schedule is configured, and `--agent` isn't passed, Lasso runs a
single shallow collection and exits. The packaged `/etc/lasso5/config.yaml` has a schedule, so with
it Lasso starts the agent instead. Give `--depth`, or use a copy without `schedule`. The following command runs a single shallow
collection, the default depth, from a copy without a schedule and prints it to stdout:

```bash
lasso5 ~/lasso5-manual.yaml --output-mode local
```

### Agent mode

Lasso runs as a long-lived agent when the `--agent` flag is passed, or when `--depth` is omitted
and a `schedule` is defined in the configuration file. The `--agent` flag takes precedence over
`--depth`. In agent mode, Lasso reads the cron-style `schedule` from the configuration file and
loops continuously:

- On each minute boundary it determines which jobs are due.
- A due scan runs in a Lasso process of its own, the deeper one when both are due, which is deep
  over shallow. Due telemetry runs alongside it, so telemetry keeps its minute while a scan takes
  longer. One scan runs at a time, and a scan that comes due while another still runs is skipped.
- An empty or missing schedule entry disables that job.
- The agent stops cleanly on `SIGINT` or `SIGTERM`.

The `--agent` flag forces agent mode even when no schedule is configured. In that case the process
stays alive but performs no collections until it receives a signal. The bundled systemd service
runs Lasso this way, so the unit stays active regardless of the configured schedule. See
[Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-as-an-agent).

The first of the following commands runs an agent driven by the schedule in the configuration file.
The second runs a long-lived agent whether or not a schedule is configured:

```bash
lasso5 /etc/lasso5/config.yaml --output-mode upload
lasso5 /etc/lasso5/config.yaml --agent --output-mode upload
```

## Listing what Lasso collects

`--describe` prints the full catalog of scan sections and telemetry metrics every collector can
gather, then exits. It needs neither a configuration file nor a live connection to any service, so
you can omit the positional `config_path` argument:

```bash
lasso5 --describe
```

The default output is a readable text report. It starts with a short legend that explains the scan
data, telemetry, and depth terminology, followed by one block per service. Each block lists the
service's scan sections, grouped by `shallow` and `deep` depth with each section's human-readable
name and machine name, and its telemetry metrics.

```bash
$ lasso5 --describe
LASSO DATA CATALOG
==================
...
PostgreSQL
----------

  Scan Data (shallow)
    Base                 [base]
        Instance role, version, uptime and key memory settings.
    Settings             [settings]
        PostgreSQL configuration parameters from pg_settings.

  Scan Data (deep)
    Global Catalog       [global_catalog]
        Cluster-wide pg_catalog objects shared across all databases.
    ...

  Telemetry
    postgresql_up
        Whether PostgreSQL is running and accepting connections.
    ...
```

Pass `--describe-format=json` for a flat, machine-readable list instead, with one object per scan
section or telemetry metric. Each object is tagged with its `service`, its `type`, which is `scan`
or `telemetry`, and, for scans, its `depth` and `pretty_name`:

```bash
lasso5 --describe --describe-format=json
```

The describe output is the authoritative source for what Lasso collects. Every scan section and
telemetry metric is documented directly from the collector code, so it can't drift out of sync the
way a hand-maintained list could.

## Validating connectivity

`--dry-run` checks that Lasso can reach every service configured in the configuration file,
without collecting or uploading any scan or telemetry data. It runs only each collector's liveness
check, the same check behind the `*_up` telemetry metrics such as `postgresql_up`, and prints one
human-readable status line per entity or service, then exits. Unlike `--describe`, it requires a
configuration file, because it connects to the services it describes.

```bash
lasso5 /etc/lasso5/config.yaml --dry-run
```

```bash
$ lasso5 /etc/lasso5/config.yaml --dry-run
[hostname=node-01] Node is reachable
[config_file=/etc/barman.conf] Barman is down
[port=5432] PostgreSQL is up and accepting connections
```

Each line is labeled by the identifying configuration fields of the entity or service, not a
hierarchical path, because that's enough to tell instances of the same service type apart.

Use a dry run right after writing or changing a configuration file, to confirm that every host,
port, credential, and file path is correct before scheduling real collections.

The per-service `scan_sections` configuration key controls which scan sections run for each
service. See
[Configuration](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#including-and-excluding-scan-sections).

## Output modes

Every run produces a single JSON document, the [collection payload](https://www.enterprisedb.com/docs/lasso/latest/reference/payload/). The `--output-mode` flag sets what happens to it:

| Mode     | Behavior                                                                                                                                                                                             |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `local`  | Marshal the payload to JSON and print it to stdout. Useful for inspection or piping.                                                                                                                 |
| `file`   | Write the payload as a gzip-compressed artifact to disk. The file is named `lasso-<collection_id>.json.gz` and written to `--output-dir` (or the current directory). Suitable for manual submission. |
| `upload` | Send the payload to the collections API over HTTP(S). See [Uploading](#uploading).                                                                                                                   |
| `silent` | Collect but produce no output. Useful for validating a configuration.                                                                                                                                |

The following commands print the payload to stdout, write a compressed artifact to `/tmp`, upload
the payload to the configured endpoint with JSON logs, and run a collection without any output to
validate a configuration:

```bash
lasso5 config.yaml --depth telemetry --output-mode local
lasso5 config.yaml --depth deep --output-mode file --output-dir /tmp
lasso5 config.yaml --depth shallow --output-mode upload --log-format json
lasso5 config.yaml --depth telemetry --output-mode silent
```

### Uploading

In `upload` mode, Lasso POSTs the payload to the API at `upload_url`. Lasso sends the company
ID as the `X-API-Token` request header, and gzip-compresses the payload before transmission.

The production endpoint is `https://systems-insights.enterprisedb.com/`. An upload is successful only
on a 2xx HTTP status. Any other status causes the run to report failure.

The [`upload_mode`](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#choosing-the-upload-mode) setting in the configuration sets how
a collection is split across endpoints. Where a host can't upload, see [Collecting to a file and uploading it](https://www.enterprisedb.com/docs/lasso/latest/hosts/#collecting-to-a-file-and-uploading-it).

## Command-line flags

| Flag                  | Values                                                       | Default                   | Description                                                                                                                                                                                                        |
| --------------------- | ------------------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--depth`             | `deep` \| `shallow` \| `telemetry`                           | _(unset)_                 | Run a single collection at this depth and exit. Overrides the schedule. When unset, Lasso runs in agent mode if a schedule is configured or `--agent` is passed; otherwise it runs a single shallow collection.    |
| `--agent`             | —                                                            | `false`                   | Run as a long-lived agent even when no schedule is configured. Takes precedence over `--depth`. Used by the systemd service.                                                                                       |
| `--describe`          | —                                                            | `false`                   | Print the full catalog of scan and telemetry data Lasso can collect, then exit. No config file required.                                                                                                           |
| `--describe-format`   | `text` \| `json`                                             | `text`                    | Output format for `--describe`.                                                                                                                                                                                    |
| `--dry-run`           | —                                                            | `false`                   | Check liveness of each configured service and exit, without collecting or outputting data.                                                                                                                         |
| `--output-mode`       | `local` \| `upload` \| `file` \| `silent`                    | `local`                   | How the resulting payload is handled. See [Output modes](#output-modes).                                                                                                                                           |
| `--output-dir`        | _path_                                                       | _(current directory)_     | Directory to write the artifact into when `--output-mode=file`.                                                                                                                                                    |
| `--clusters`          | _namespace/name,..._                                         | `$LASSO_CLUSTERS`         | Kubernetes (set by the Helm chart): collect only these database clusters (CloudNativePG Clusters or EDB Postgres Distributed groups). Overrides the config's `clusters`.                                           |
| `--scan-requests`     | —                                                            | `false`                   | Kubernetes (set by the Helm chart): run the [`ScanRequest`s](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#requesting-scans) created in Lasso's namespace, alongside any schedule. Implies `--agent`. |
| `--results-dir`       | _path_                                                       | `/var/lib/lasso5/results` | With `--scan-requests`: where scans with `output: file` keep their results.                                                                                                                                        |
| `--results-addr`      | _address_                                                    | `:8081`                   | With `--scan-requests`: address serving kept results read-only (`GET /results/`).                                                                                                                                  |
| `--results-retention` | _duration_                                                   | `168h`                    | With `--scan-requests`: how long kept results are served before they're deleted.                                                                                                                                   |
| `--log-output`        | `stderr` \| `silent` \| _path/to/file_                       | `stderr`                  | Where logs are written.                                                                                                                                                                                            |
| `--log-format`        | `text` \| `json`                                             | `text`                    | Log output format.                                                                                                                                                                                                 |
| `--log-level`         | `debug` \| `info` \| `warn` \| `error` \| `panic` \| `fatal` | `info`                    | Minimum log level.                                                                                                                                                                                                 |
| `--version`           | —                                                            | —                         | Print the Lasso version and exit.                                                                                                                                                                                  |
| `--help`              | —                                                            | —                         | Print usage help and exit.                                                                                                                                                                                         |

Flag values are case-insensitive and validated at startup. An invalid value causes Lasso to exit
with an error that describes the accepted values.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
