---
title: whpg-support
description: Reference for the whpg-support command, including its options and its exit codes.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/whpg-support/
lastModified: 2026-12-15T14:27:59Z
---

# whpg-support

Use `whpg-support` to gather the diagnostic information EDB Support needs to troubleshoot a WarehousePG cluster. The command writes everything to one bundle that you attach to your support case.

## Synopsis

```text
whpg-support log_collector
   [-c <ID,...>]
   [-h <host,...> | -hostfile <file>]
   [-failed-segs]
   [-skip-coordinator]
   [-start <date>]
   [-end <date>]
   [-exclude <name,...>]
   [-mask <name,...>]
   [-fast]
   [-names-in <db,...>]
   [-with-lasso]
   [-lasso-config <file>]
   [-dir <dir>]
   [-cluster-name <name>]
   [-data-dir <dir>]
   [-free-space <percent>]
   [-jobs <n>]
   [-dryrun]
   [-describe]
   [-help]
```

To show the version of the utility or its general help, run `whpg-support -version` or `whpg-support -help`.

## Description

Run `whpg-support log_collector` as the cluster's administrative user on the WarehousePG (WHPG) coordinator host. With no selection options, it collects from the coordinator and standby, with logs for yesterday and today.

## Options

Follow these rules when you write options:

- Write an option with one dash or two, and give its value after a space or an equals sign. The forms `-mask ip`, `--mask ip`, `-mask=ip`, and `--mask=ip` are the same.
- Write single-letter options separately. For example, write `-c 0 -h sdw2`, not `-ch 0 sdw2`.
- Follow an option that needs a value with that value. If another option follows instead, as in `-dir -dryrun`, the tool stops with an error and collects nothing.
- If the value itself is an option name, join the two with an equals sign, as in `-cluster-name=-dryrun`.
- Use each option only once. Repeating an option stops the tool with an error.

| Option                  | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-c <ID,...>`           | The content IDs to collect, with their mirrors.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `-h <host,...>`         | The hosts to collect. You can't use `-h` with `-hostfile`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `-hostfile <file>`      | A file with one host per line. You can't use `-hostfile` with `-h`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `-failed-segs`          | Collect segments that are down, aren't in their preferred role, or have an entry in `gp_configuration_history` inside the time range. The `gp_configuration_history` table also records routine events, such as a mirror syncing, so on a cluster created inside the time range the option selects every segment. To collect fewer segments, use `-c` instead of `-failed-segs`. You can't use `-failed-segs` when the [coordinator is stopped or unreachable](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/advanced_scenarios/#collecting-when-the-coordinator-is-stopped). |
| `-skip-coordinator`     | Leave out the coordinator and standby.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `-start <date>`         | The start of the time range, as `YYYY-MM-DD` or `"YYYY-MM-DD HH:MM"`. The default is the start of yesterday.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `-end <date>`           | The end of the time range, in the same format. The default is the end of today.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `-exclude <name,...>`   | Items to leave out. See [Collectable items](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/#collectable-items).                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `-mask <name,...>`      | Mask sensitive data. Give a comma-separated list of the values in [Values for `-mask`](#values-for--mask). Passwords are always masked. See [Masking sensitive data](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/).                                                                                                                                                                                                                                                                                                                                  |
| `-fast`                 | With `-mask all`, don't read the names to mask from the catalog. Use it when reading the catalog takes too long. See [Limiting the names to read](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#limiting-the-names-to-read).                                                                                                                                                                                                                                                                                                                          |
| `-names-in <db,...>`    | With `-mask all`, read the names of schemas, tables, columns, and similar objects only in these databases. See [Limiting the names to read](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#limiting-the-names-to-read).                                                                                                                                                                                                                                                                                                                                |
| `-with-lasso`           | Reserved for future use.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `-lasso-config <file>`  | Reserved for future use.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `-dir <dir>`            | The directory to write the bundle to. The directory must exist. The default is the current directory.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `-cluster-name <name>`  | The cluster's name in [WarehousePG Enterprise Manager (WEM)](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/wem/), which `manifest.json` joins to the system identifier to make the cluster identifier.                                                                                                                                                                                                                                                                                                                                                                                     |
| `-data-dir <dir>`       | The coordinator data directory. The default comes from the environment.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `-free-space <percent>` | Stop when the free space in the output directory falls below this percentage. The value is a number from 0 to 99. The default is 10.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `-jobs <n>`             | The number of workers that collect from hosts, mask, and compress at the same time. Masking and compression use no more workers than the machine has processors. The value is a number from 1 to 64. The default is 4. On a busy coordinator, use a smaller value to limit the load. The run then takes less CPU and lasts longer.                                                                                                                                                                                                                                                                               |
| `-dryrun`               | Show what a run collects, and exit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `-describe`             | List everything the tool can collect, and exit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `-help`                 | Show the options.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

### Values for `-mask`

| Value    | What it masks                                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ip`     | IP addresses and ports, in every collected file.                                                                                                                   |
| `pii`    | Personal data with a recognizable format, such as email addresses, card numbers, identity numbers, phone numbers, and AWS access key IDs, in every collected file. |
| `all`    | Everything `ip` and `pii` mask, the string values in logged SQL statements, and the names of databases, schemas, tables, columns, roles, hosts, and other objects. |
| `<path>` | The values that the rules in a rules file name. The path must contain a slash, as in `./rules`.                                                                    |

Combine values with commas, as in `-mask all,./rules`. A value that isn't one of these or a path to a readable rules file stops the run with exit code 2 before the utility collects anything. For each value's behavior, the rules file format, and what stays unmasked, see [Masking sensitive data](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/).

## Exit codes

| Code | Meaning                                                                                                                                                                          |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0    | Every selected host and segment was collected. One item on a host, such as a missing `sysctl.conf`, can still have failed. Such items are listed as warnings in `manifest.json`. |
| 1    | A bundle was written, but some hosts or segments couldn't be collected, even after one retry. They're listed as errors in `manifest.json`.                                       |
| 2    | The run couldn't start or was stopped. Causes include bad options, no segment list and no coordinator data directory to fall back on, or too little free space.                  |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
