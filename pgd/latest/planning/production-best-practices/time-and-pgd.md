---
title: Time and PGD
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/planning/production-best-practices/time-and-pgd/
lastModified: 2026-12-10T22:28:29Z
---

# Time and PGD

## Clocks and timezones

PG AI Distributed is designed to operate with nodes in multiple timezones, allowing a truly worldwide database cluster. Individual servers don't need to be configured with matching timezones, though we do recommend using `log_timezone = UTC` to ensure the human readable server log is more accessible and comparable.

Synchronize server clocks using NTP or other solutions.

Clock synchronization isn't critical to performance, as it is with some other solutions. Clock skew can affect origin conflict detection, though PG AI Distributed provides controls to report and manage any skew that exists. PG AI Distributed also provides row-version conflict detection, as described in [Row version conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#row-version-conflict-detection).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
