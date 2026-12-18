---
title: Data collection depths
description: How the telemetry, shallow, and deep collection depths differ.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/data-collection/
lastModified: 2026-12-17T13:19:36+01:00
---

# Data collection depths

Lasso collects data at one of three depths. The depth controls how much data Lasso gathers and how
intrusive the collection is. Lighter depths gather only fast time-series metrics, while deeper
depths add progressively more detailed introspective scans.

| Depth       | Level | What it collects                                                              |
| ----------- | ----- | ----------------------------------------------------------------------------- |
| `telemetry` | 1     | Lightweight time-series metrics only. No introspective scans.                 |
| `shallow`   | 2     | All telemetry plus basic (shallow) scans.                                     |
| `deep`      | 3     | All telemetry plus all scans, including the most detailed introspective ones. |

## How depths combine

Each collector defines two kinds of tasks:

- **Telemetry tasks** — Fast metric readings, such as counters, gauges, and liveness booleans. These tasks run at
  every depth.
- **Scan tasks** — Heavier, point-in-time diagnostic snapshots. Each scan task declares the
  minimum depth at which it should run, and is executed only when the requested depth is at least
  that level.

The `telemetry` depth isn't the same as telemetry tasks. At the `telemetry` depth, Lasso runs only
telemetry tasks. At the `shallow` and `deep` depths, Lasso runs telemetry tasks and scan tasks.

The following table shows which tasks run at each requested depth:

| Requested depth | Telemetry tasks | Scan tasks                 |
| --------------- | --------------- | -------------------------- |
| `telemetry`     | All             | None                       |
| `shallow`       | All             | Shallow-level scans        |
| `deep`          | All             | All scans (shallow + deep) |

Some telemetry tasks also depend on the version of the target software. For example, certain
PostgreSQL and EDB Postgres Distributed metrics exist only in newer server versions. Lasso skips
these tasks when the server version doesn't support them.

## Choosing the depth

You can set the depth in the following ways:

- **Ad hoc run:** pass `--depth deep|shallow|telemetry` on the command line. See
  [Running ad hoc](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-ad-hoc) and [Command line](https://www.enterprisedb.com/docs/lasso/latest/reference/command-line/).

- **Agent:** define a cron schedule per depth in `/etc/lasso5/config.yaml`. See
  [Running as an agent](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-as-an-agent) and [Configuration](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/). A
  common pattern is frequent lightweight telemetry plus an occasional deeper scan:

  ```yaml
  schedule:
    deep_scan: '0 2 * * *'   # nightly deep scan
    shallow_scan: ''         # disabled
    telemetry: '* * * * *'   # telemetry every minute
  ```

  When both scans are due in the same minute, Lasso runs only the deeper one, because a deep scan
  includes the shallow scans. Telemetry that's due still runs alongside it.

- **Kubernetes:** set `spec.depth` in a ScanRequest. See
  [Requesting scans](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#requesting-scans).

For the exact data each collector gathers at each depth, see
[Supported platforms](https://www.enterprisedb.com/docs/lasso/latest/supported-platforms/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
