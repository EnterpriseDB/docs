---
title: Replication Manager (repmgr)
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/
lastModified: 2026-11-17T22:16:10Z
---

# Replication Manager (repmgr)

Replication Manager (repmgr) is among the most popular open-source tools for managing replication and failover of PostgreSQL clusters. It relies on PostgreSQL’s streaming replication and hot standby capabilities allowing DBAs to simplify the process of setting up and managing clusters having high availability as well as read scalability requirements. repmgr is distributed under GNU GPL 3 and maintained by EDB.

repmgr is developed, tested and certified for PostgreSQL and EDB Postgres Extended Server. repmgr is not certified for EDB Postgres Advanced Server.

> **Note**
>
> Looking for repmgr documentation? Head over to [www.repmgr.org](https://www.repmgr.org/)

Key capabilities include:

- Perform automatic failover by detecting failure of the primary and promoting the most suitable standby
- Monitoring and recording replication performance
- User defined scripts can be triggered by cluster events to perform tasks such as sending email alerts
- Witness servers can improve repmgr failure assessment and resolution, especially in deployments involving multiple data centers
- A "location" configuration option can restrict potential promotion candidates to a single location, e.g., when nodes are spread over multiple data centers
- Supports multiple methods to determine node availability: PostgreSQL ping, query execution, or new connection

> **Warning**
>
> EDB doesn't recommend Replication Manager for new projects.

- [Release notes](https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/): Release notes for Replication Manager (repmgr)
  - [Version 5.5.2](https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.5.2_rel_notes/)
  - [Version 5.5.1](https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.5.1_rel_notes/)
  - [Version 5.5.0](https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.5.0_rel_notes/)
  - [Version 5.4.1](https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.4.1_rel_notes/)
  - +21 more

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
