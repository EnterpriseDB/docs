---
title: Version 5.6
description: Enhancements, bug fixes, and other changes in Failover Manager 5.6.
product: Failover Manager
version: "5.6"
url: https://www.enterprisedb.com/docs/efm/latest/efm_rel_notes/23_efm_56_rel_notes/
lastModified: 2026-12-08T20:08:38+05:30
---

# Version 5.6

Enhancements, bug fixes, and other changes in EFM 5.6 include:

| Type        | Description                                                                                                                                                                                                                                                             | Addresses |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Enhancement | Failover Manager was upgraded to use PostgreSQL JDBC Driver version 42.7.15.                                                                                                                                                                                            |           |
| Bug Fix     | Fixed an issue introduced in Failover Manager 5.5, in which a standby agent could stop unexpectedly when becoming idle. This could happen in rare cases on Java versions 21 and above when the `update.physical.slots.period` property is set.                          |           |
| Bug Fix     | Fixed a memory leak introduced in Failover Manager 5.5 that could cause an agent to run out of memory if another agent in the cluster is restarted hundreds of times.                                                                                                   |           |
| Bug Fix     | The `efm upgrade-conf` command no longer fails when the optional log level or `jvm.options` properties are missing from the original properties file. The command now adds them to the properties file, using the default values from the `efm.properties.in` template. |           |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
