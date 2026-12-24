---
title: LiveCompare
product: LiveCompare
version: "4"
url: https://www.enterprisedb.com/docs/livecompare/latest/
lastModified: 2026-12-10T22:26:47Z
---

# LiveCompare

LiveCompare is designed to compare any number of databases to verify they're identical. The tool compares the databases and generates a comparison report, a list of differences, and handy DML scripts so you can optionally
apply the DML and fix the inconsistencies in any of the databases.

By default, the comparison set includes all tables in the database. LiveCompare allows checking of multiple tables concurrently (multiple worker processes) and is highly configurable to allow checking just a few tables or just a section of rows in a table.

Each database comparison is called a _comparison session_. When the program starts for the first time, it starts a new session and starts comparing table by table. In standalone mode, once all tables are compared, the program stops and generates all reports. You can start and stop LiveCompare without losing context information, so you can run it at convenient times.

Each table comparison operation is called a _comparison round_. If the table is too big, LiveCompare splits the table into multiple comparison rounds that are also executed in parallel, alongside other tables that are being carried on by other workers at the same time.

In standalone mode, the initial comparison round for a table starts from the beginning of the table (oldest existing PK) to the end of the table (newest existing PK). New rows inserted after the round starts are ignored. LiveCompare sorts the PK columns to get min and max PK from each table. For each PK column that's unsortable, LiveCompare casts its content to `string`. In PostgreSQL, you achieve this by using `::text`. In Oracle, use `to_char`.

When executing the comparison algorithm, each worker requires N+1 database connections, where N is the number of databases being compared. The extra required connection is to an output/reporting database, where the program cache is kept too, enabling you to stop and resume a comparison session.

You can manually recheck any differences found by the comparison algorithm at a later, convenient time. We recommend doing this to allow a replication consistency check. Upon the difference recheck, replication might have caught up on that specific row and the difference doesn't exist anymore, so the difference is removed. Otherwise it's marked as permanent.

At the end of the execution, the program generates a DML script so you can review it and fix differences one by one. Or you can apply the entire DML script to fix all permanent differences.

You can potentially use LiveCompare to ensure logical data integrity at the row level, for example, for these scenarios:

- Database technology migration (Oracle x Postgres).
- Server migration or upgrade (old server x new server).
- Physical replication (primary x standby).
- After failover incidents, for example to compare the new primary data against the old, isolated primary data.
- In case of an unexpected split-brain situation after a failover. If the old primary wasn't properly fenced and the application wrote data into it, you can use LiveCompare to know exactly the data that's present in the old primary and isn't present in the new primary. If they want, the DBA can use the DML script that LiveCompare generates to apply those data into the new primary.
- Logical replication. Three kinds of logical replication technologies are supported: Postgres native logical replication, pglogical, and [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD).

## Comparison performance

LiveCompare is optimized for use on production systems and has various parameters for tuning. Comparison rounds are read-only workloads. An example use case compared 43,109,165 rows in 6 tables in 9m 17s with 4 connections and 4 workers, giving comparison performance of approximately 77k rows per second, or 1 billion rows in <4 hours.

This use case is a general use case. For low-load, testing, migration, and other specific scenarios, you might be able to improve speed by changing the `data_fetch_mode` setting to use server-side cursors. In our experiments, each kind of server-side cursors provides an increase in performance on use cases involving either small or large tables.

## Security considerations for the user

For PostgreSQL 13 and earlier, LiveCompare requires a user that can read all data being compared. PostgreSQL 14 introduced a new role, pg\_read\_all\_data, that can be used for LiveCompare.

When `logical_replication_mode = bdr`, LiveCompare requires a user with the bdr\_superuser role. When `logical_replication_mode = pglogical`, LiveCompare requires a user with the `pglogical_superuser` role.

To apply the DML scripts in PGD, all divergent connections (potentially all data connections) require a user with the bdr\_superuser role to disable `bdr.xact_replication`.

If PGD is being used, LiveCompare associates all fixed rows with a replication origin called `bdr_local_only_origin`. LiveCompare also applies the DML with the transaction datetime far in the past, so if there are any PGD conflicts with real DML being executed on the database, LiveCompare DML always loses the conflict.

With the default setting of `difference_fix_start_query`, the transaction in apply scripts changes role to the owner of the table to prevent database users from gaining access to the role applying fixes by writing malicious triggers. As a result, the user for the divergent connection needs to be able to switch role to the table owner.

- [Release notes](https://www.enterprisedb.com/docs/livecompare/latest/rel_notes/): Release notes for LiveCompare 4
  - [Version 4.0.0](https://www.enterprisedb.com/docs/livecompare/latest/rel_notes/livecompare_4.0.0_rel_notes/)
- [Requirements](https://www.enterprisedb.com/docs/livecompare/latest/requirements/): Platform requirements
- [Installation](https://www.enterprisedb.com/docs/livecompare/latest/installation/): Before installing, consult the LiveCompare requirements to ensure that your system meets the necessary prerequisites.
- [Upgrading](https://www.enterprisedb.com/docs/livecompare/latest/upgrading/): Steps to take before and after you upgrade from LiveCompare 3.x to LiveCompare 4.0.
- [Supported technologies](https://www.enterprisedb.com/docs/livecompare/latest/supported_technologies/): LiveCompare can connect to and compare data from a list of technologies,
- [Command line usage](https://www.enterprisedb.com/docs/livecompare/latest/command_line_usage/): Compare mode
- [Advanced usage](https://www.enterprisedb.com/docs/livecompare/latest/advanced_usage/): When LiveCompare runs, it creates a folder called lcsession in the working directory. This folder contains the following files:
- [PGD support](https://www.enterprisedb.com/docs/livecompare/latest/bdr_support/): You can use LiveCompare against PGD nodes as well as non-PGD nodes.
- [Oracle support](https://www.enterprisedb.com/docs/livecompare/latest/oracle_support/): You can use LiveCompare to compare data from an Oracle database against any number of PostgreSQL or EDB Postgres® AI Distributed (PGD) databases.
- [Known issues and limitations](https://www.enterprisedb.com/docs/livecompare/latest/known_issues_and_limitations/): Known issues and limitations of LiveCompare comparisons.
- [Settings](https://www.enterprisedb.com/docs/livecompare/latest/settings/): LiveCompare settings are defined in the .ini files that you use to configure LiveCompare. The settings are divided into three categories: general settings, connection settings, and filter settings.
  - [General](https://www.enterprisedb.com/docs/livecompare/latest/settings/general/)
  - [Connections](https://www.enterprisedb.com/docs/livecompare/latest/settings/connections/)
  - [Filters](https://www.enterprisedb.com/docs/livecompare/latest/settings/filters/)
- [Licenses](https://www.enterprisedb.com/docs/livecompare/latest/licenses/): TQDM

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
