---
title: Collecting in advanced scenarios
description: Learn how to collect diagnostics when the coordinator is stopped and from the standby host.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/advanced_scenarios/
lastModified: 2026-12-15T14:27:59Z
---

# Collecting in advanced scenarios

Collect diagnostics when the coordinator is stopped or from the standby host. For a standard collection, see [Collecting diagnostics](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/).

## Collecting when the coordinator is stopped

When the coordinator is stopped or unreachable, the utility skips the [cluster items](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/#cluster-items), which come from queries to the coordinator. It reads the segment list from the `gpsegconfig_dump` file in the coordinator's data directory instead. The utility prints a warning indicating where it read the list from and when the file was written.

If the utility can't read `gpsegconfig_dump`, it has no segment list. It sets aside any `-c`, `-h`, or `-hostfile` selection and collects only the coordinator instance, and the standby if the utility finds it. The manifest records an error, and the run exits with code 1.

The `-failed-segs` option needs a running coordinator. With the coordinator down, it stops the run with exit code 2 and writes no bundle.

With the coordinator down, `-mask all` can't read names from the catalog. See [Data that stays unmasked](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#data-that-stays-unmasked).

If the segment list in `gpsegconfig_dump` has no standby coordinator, the utility searches for the standby coordinator's host. It takes candidates from the `gpinitstandby` logs and the `pg_hba.conf` file on the coordinator host, and adds one to the collection only after it checks, over SSH, that the candidate has a standby coordinator of the same cluster. If the utility finds none, it prints a warning that the logs of a standby coordinator, if the cluster has one, aren't collected. In that case, also [run the utility on the standby host](#running-on-the-standby).

```bash
whpg-support log_collector -c 0
```

```output title="Output"
...
whpg-support: warning: the coordinator is not answering; catalog output will not be collected
whpg-support: warning: segment list read from /data/coordinator/gpseg-1/gpsegconfig_dump, written 2026-11-19 (less than a day ago)
whpg-support: warning: that list has no standby coordinator; one was found on sdw2 in /data/standby/gpseg-1 (dbid 10) and added, so its logs are collected too
whpg-support: checking 3 host(s)
whpg-support: collecting from 3 host(s)
whpg-support: sdw1: received
whpg-support: cdw: received
whpg-support: sdw2: received
whpg-support: writing ./whpg-support_cdw_20261119_031335.tar.gz
./whpg-support_cdw_20261119_031335.tar.gz
whpg-support: bundle written, 730.3 KiB (0 error(s), 6 warning(s), listed in manifest.json)
```

The warnings are also recorded in `manifest.json`:

```bash
tar xzOf whpg-support_cdw_20261203_114630.tar.gz --wildcards "*/manifest.json" | grep -A30 '"warnings"'
```

```output title="Output"
  "warnings": [
    {
      "host": null,
      "step": "coordinator",
      "message": "the coordinator is not answering; catalog output will not be collected"
    },
    {
      "host": null,
      "step": "segment-list",
      "message": "segment list read from /data/coordinator/gpseg-1/gpsegconfig_dump, written 2026-12-02 (less than a day ago)"
    },
    {
      "host": null,
      "step": "segment-list",
      "message": "the segment list has no standby coordinator, and none could be found; if the cluster has one that was added after the list was last written, its logs are not collected"
    }
  ]
}
```

## Running on the standby

When the coordinator host is unavailable, run `whpg-support` on the standby host. [Install the utility](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/installing/) there first if you haven't already. Set `-data-dir` to the standby's data directory.

```bash
whpg-support log_collector -data-dir /data/standby/gpseg-1
```

The utility reads the segment list from the standby's copy of `gpsegconfig_dump`. The cluster makes that copy when it creates the standby and doesn't update it afterward, so the list doesn't reflect segments added or moved since then.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
