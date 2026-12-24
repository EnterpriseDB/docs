---
title: Bundle contents
description: Reference for the layout of a WarehousePG Support bundle, the items it collects, and the fields of its manifest.json file.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/
lastModified: 2026-12-15T14:27:59Z
---

# Bundle contents

`whpg-support` writes each collection to a bundle, a compressed tar file named `whpg-support_<coordinator>_<date>_<time>.tar.gz`. Only the user who ran the utility can read the file. Inside, every file sits in a top-level folder with the bundle's name. With `-mask all`, the coordinator's masked name replaces its name in the bundle's name, and each host's masked name replaces its name in the host's folder.

The bundle has the following layout:

```text
<bundle name>/
├── manifest.json                  describes the run
├── cluster/                       catalog query output, one file per query
├── hosts/<hostname>/              one folder for each host
│   ├── os/                        command output and system files
│   ├── gpAdminLogs/               logs of the cluster management utilities
│   └── segments/<role>/<gpsegN>/  one folder for each instance on the host
│       ├── log/                   server logs
│       ├── postgresql.conf        server configuration file
│       └── pg_hba.conf            client authentication configuration file
└── whpg-support.log               the tool's own run log, with the command of the run on its second line
<bundle name>.mask-map.txt         masked names and the real values they replace, only when -mask replaces a listed value
```

## Collectable items

`whpg-support` collects the following items. Each item applies to every supported version of WarehousePG. To leave an item out of a run, use its name with the [`-exclude` option](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/whpg-support/#options).

### Cluster items

Each cluster item is written to a file in the `cluster/` folder of the bundle. The items come from queries to the coordinator, so the utility skips them when the [coordinator is stopped or unreachable](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/advanced_scenarios/#collecting-when-the-coordinator-is-stopped).

| Item                       | What it collects                                                                                                       | Output                         |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `version`                  | Server version string                                                                                                  | `version.out`                  |
| `uptime`                   | Coordinator start time and uptime                                                                                      | `uptime.out`                   |
| `pg_database`              | List of databases                                                                                                      | `pg_database.out`              |
| `gp_segment_configuration` | Segment list with roles, status, hosts, and data directories                                                           | `gp_segment_configuration.out` |
| `gp_configuration_history` | History of segment status changes and failovers, with each segment's current host and data directory                   | `gp_configuration_history.out` |
| `pg_settings`              | Coordinator settings, their defaults, and where each one is set. The value of a setting that holds a secret is hidden. | `pg_settings.out`              |
| `resource_queues`          | Resource queue configuration                                                                                           | `pg_resqueue.out`              |
| `resource_groups`          | Resource group configuration                                                                                           | `gp_resgroup_config.out`       |

### Segment items

Each segment item is written to the segment's folder, `hosts/<hostname>/segments/<role>/<gpsegN>/`.

| Item              | What it collects                                                 | Output            |
| ----------------- | ---------------------------------------------------------------- | ----------------- |
| `server_logs`     | Server log files for the requested time range, and `startup.log` | `log/`            |
| `postgresql.conf` | Server configuration file                                        | `postgresql.conf` |
| `pg_hba.conf`     | Client authentication configuration file                         | `pg_hba.conf`     |

### Host items

Each host item is written to the host's folder, `hosts/<hostname>/`. Command output and system files go in the `os/` folder.

| Item          | What it collects                                                                            | Output               |
| ------------- | ------------------------------------------------------------------------------------------- | -------------------- |
| `gpAdminLogs` | Logs of the cluster management utilities                                                    | `gpAdminLogs/`       |
| `uname`       | Kernel name and version (`uname -a`)                                                        | `os/uname.data`      |
| `os-uptime`   | How long the host has been up, and its load averages (`uptime`)                             | `os/uptime.data`     |
| `os-release`  | Operating system release (`/etc/os-release`)                                                | `os/os-release.data` |
| `sysctl`      | Kernel parameters in effect (`sysctl -a`)                                                   | `os/sysctl.data`     |
| `sysctl.conf` | Kernel parameter configuration (`/etc/sysctl.conf`)                                         | `os/sysctl.conf`     |
| `limits.conf` | Resource limits configuration (`/etc/security/limits.conf`)                                 | `os/limits.conf`     |
| `ps`          | Running processes (`ps auxww`)                                                              | `os/ps.data`         |
| `diskspace`   | Free disk space (`df -h`)                                                                   | `os/diskspace.data`  |
| `memory`      | Memory usage (`free -m`)                                                                    | `os/memory.data`     |
| `dmesg`       | Kernel messages with readable times (`dmesg -T`). The file can be empty without privileges. | `os/dmesg.data`      |

## Manifest file

`manifest.json` describes the run. It has the following fields.

| Field               | Contents                                                                                                                                                                                                                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format_version`    | The version of the bundle format.                                                                                                                                                                                                                                                        |
| `collector_version` | The version of `whpg-support` that wrote the bundle.                                                                                                                                                                                                                                     |
| `collection_id`     | A random identifier for the run.                                                                                                                                                                                                                                                         |
| `collected_at`      | When the run started, in UTC.                                                                                                                                                                                                                                                            |
| `command_line`      | The command line of the run. With `-mask all`, host names and databases given with `-names-in` are masked. Other values you type, such as the one for `-cluster-name`, stay readable.                                                                                                    |
| `workers`           | How many workers the run used. `asked` is the `-jobs` value, `processors` is the number of processors on the host, and `started` is the smaller of the two, the most workers that run at once.                                                                                           |
| `cluster`           | The cluster identifier, the system identifier, the WarehousePG version, the coordinator host, and the time zone.                                                                                                                                                                         |
| `coordinator_up`    | Whether the coordinator answered.                                                                                                                                                                                                                                                        |
| `segment_list`      | Where the segment list came from.                                                                                                                                                                                                                                                        |
| `selection`         | The content IDs, hosts, `-failed-segs`, and `-skip-coordinator` choices.                                                                                                                                                                                                                 |
| `time_range`        | The start and end of the time range.                                                                                                                                                                                                                                                     |
| `masked`            | What was replaced in the collected files. The values are `passwords`, and as the run asks, `ip_addresses`, `pii`, `values`, and `names`. When the coordinator didn't answer, `host_names` replaces `names`.                                                                              |
| `mask_salt_id`      | Identifies the salt behind the masked names. Present with [`-mask`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/).                                                                                                           |
| `mask_rules`        | How many `mask` and `unmask` rules the rules file held. Present with a [rules file](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#writing-masking-rules).                                                                     |
| `mask_hits`         | How many values of each kind were replaced, repeats included. See [Kinds in `mask_hits`](#kinds-in-mask_hits). Present with [`-mask`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/).                                         |
| `mask_check`        | With `-mask all`, the `leftover` count of names that should be masked and still stand as whole words. The count should be 0. Present with [`-mask all`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#choosing-what-to-mask). |
| `hosts`             | For each host, its segments with content ID, database ID, role, preferred role, data directory, folder in the bundle, log directory, and the log files collected with their sizes.                                                                                                       |
| `errors`            | Hosts or segments that couldn't be collected. Any entry makes the run exit with code 1.                                                                                                                                                                                                  |
| `warnings`          | Single items that couldn't be collected, such as a command that needs privileges.                                                                                                                                                                                                        |

Each entry in `errors` and `warnings` has a `host`, a `step`, and a `message`. The sizes of log files are the sizes on the host, before masking.

### Kinds in `mask_hits`

| Kind                                                                                        | What it counts                                                                                                                                        |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ip`, `port`                                                                                | IP addresses, and ports in the places where a log names one, such as after `port=`.                                                                   |
| `email`, `card`, `phone`, `id`, `ssn`, `iban`, `secret`                                     | Personal data and keys, with `-mask pii`.                                                                                                             |
| `rule`                                                                                      | Matches replaced by a rule of your own.                                                                                                               |
| `str`                                                                                       | Strings in logged statements, with `-mask all`.                                                                                                       |
| `db`, `role`, `sch`, `tbl`, `view`, `idx`, `seq`, `col`, `fn`, `type`, `con`, `trg`, `host` | Names of databases, roles, schemas, tables, views, indexes, sequences, columns, functions, types, constraints, triggers, and hosts, with `-mask all`. |
| `name`                                                                                      | Names of your other objects in the catalog, which have no kind of their own, such as tablespaces, resource queues, and policies, with `-mask all`.    |
| `unread`                                                                                    | Lines of a server log that weren't records and were read as plain text, with `-mask all`.                                                             |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
