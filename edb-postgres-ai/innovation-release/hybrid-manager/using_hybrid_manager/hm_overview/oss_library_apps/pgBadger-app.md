---
title: pgBadger
description: Analyze PostgreSQL logs from HM clusters and generate HTML performance reports.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hm_overview/oss_library_apps/pgBadger-app/
lastModified: 2026-12-18T15:37:45-05:00
---

# pgBadger

> **Important**
>
> Regular upstream releases deliver security updates. Keep your pgBadger instance up to date to receive the latest patches.

> **Warning: Disclaimer**
>
> OSS Library requires internet connectivity and is not supported in air-gapped environments. Attempting to use it in an air-gapped environment may result in errors or unexpected behavior.

pgBadger analyzes PostgreSQL logs from your HM clusters and generates HTML reports with statistics on database activity, performance, and errors.

#### Key features

- Parallel log parsing.
- HTML reports with interactive charts.
- Slow query identification.
- Connection and session statistics.
- Lock and checkpoint analysis.
- Temporary file and autovacuum monitoring.
- Support for stderr, csvlog, and syslog log formats.

## Requirements

### Role requirements

To deploy and manage pgBadger, you need the Project Owner or Project Editor role for the project. Project Viewers can see OSS Library apps but can't deploy or manage them. See [User role permissions](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/managing_users/user_roles_authz/authz/).

### Technical requirements

- Kubernetes or OpenShift cluster.
- Persistence: Default 1Gi volume to store reports and uploaded logs.

### Configuration requirements

- Retention: `reportRetentionDays` (default 30) controls how long reports are kept.
- Upload limits: `maxUploadSize` (default 50MB) limits the size of log files you can analyze.

### Supported data sources

- PostgreSQL log files (text format).

## Deploying pgBadger

1. Navigate to **Asset Library**, then select **Apps** in the HM console.
2. Select **pgBadger** and adjust resource limits based on expected log volume (default 512Mi memory).
3. Select **Deploy**.

> **Note**
>
> Once you have deployed pgBadger in HM, you can access it in the HM console from **Estate > Apps** or your project's **Apps** view.

## Post-deployment configuration

Once pgBadger is deployed, complete these steps to finish your setup:

1. Navigate to your **Project** and select the **Apps** tab, or navigate to **Estate > Apps** to check the deployment status. When the status shows **Ready**, launch the app to continue.
2. Open the **pgBadger Reports** interface in the HM console.
3. Upload your PostgreSQL log files to generate a new visual report.

## Support resources

As pgBadger OSS is community-supported, use these resources for technical guidance and updates:

- [pgBadger support](https://pgbadger.darold.net/#support) — get support for any queries related to pgBadger.
- [pgBadger documentation](https://pgbadger.darold.net/documentation.html) — self-service deployment and feature guides, as well as additional information on pgBadger installation and configuration.
- [pgBadger GitHub repository](https://github.com/darold/pgbadger) — source code, issue tracker, and release notes.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
