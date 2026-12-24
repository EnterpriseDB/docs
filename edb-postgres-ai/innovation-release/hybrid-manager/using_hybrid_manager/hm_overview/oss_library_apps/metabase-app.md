---
title: Metabase
description: Deploy and manage Metabase in Hybrid Manager to enable self-service data visualization on your PostgreSQL databases.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/hm_overview/oss_library_apps/metabase-app/
lastModified: 2026-12-18T15:37:45-05:00
---

# Metabase

> **Important**
>
> Regular upstream releases deliver security updates. Keep your Metabase instance up to date to receive the latest patches.

> **Warning: Disclaimer**
>
> OSS Library requires internet connectivity and is not supported in air-gapped environments. Attempting to use it in an air-gapped environment may result in errors or unexpected behavior.

Metabase is a community-supported, open-source business intelligence tool available as an app in Hybrid Manager.

#### Key features

- Question builder that doesn't require SQL.
- SQL mode for ad hoc queries.
- Interactive visualizations and dashboards.
- Data exploration and automated analysis.
- Embeddable charts and dashboards.
- Support for multiple database backends (PostgreSQL, MySQL, and more).

## Requirements

### Role requirements

To deploy and manage Metabase, you need the Project Owner or Project Editor role for the project. Project Viewers can see OSS Library apps but can't deploy or manage them. See [User role permissions](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/managing_users/user_roles_authz/authz/).

### Supported data sources

For production, Metabase recommends using PostgreSQL as your Metabase application database:

- PostgreSQL (Primary), plus various SQL and NoSQL databases supported by the upstream Metabase image.

Before deploying, have your PostgreSQL database connection details ready (host, port, database name, username, and password). You can obtain these from the **Connect** tab of your cluster in the HM console.
See [Parameters](#parameters) for the full list of required and optional fields, including resource limits.

## Deploying Metabase

Install Metabase directly in Hybrid Manager (HM).

1. In the HM console, navigate to **Asset Library**, then select **Apps**.
2. Select **Metabase**, select **Deploy**, and fill in the required fields. See [Parameters](#parameters) for field descriptions.

## Parameters

| Parameter            | Description                                                                                                                                  | Required |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `PostgreSQL Host`    | Hostname or IP address of your PostgreSQL server. Examples: `postgres.database.svc.cluster.local`, `prod-postgres.example.com`, `10.0.1.50`. | Yes      |
| `Database Name`      | Name of the PostgreSQL database. Must exist on the PostgreSQL server.                                                                        | Yes      |
| `Database User Name` | PostgreSQL user for the Metabase application. Must have access to the database.                                                              | Yes      |
| `Database Password`  | PostgreSQL password for the database connection.                                                                                             | Yes      |
| `PostgreSQL Port`    | Port number for the PostgreSQL connection. Default: `5432`.                                                                                  | No       |
| `CPU request`        | Requested CPU for the Metabase pod. Default: `500m`.                                                                                         | No       |
| `Memory request`     | Requested memory for the Metabase pod. Default: `1Gi`.                                                                                       | No       |
| `CPU limit`          | Maximum CPU for the Metabase pod. Default: `1000m`.                                                                                          | No       |
| `Memory limit`       | Maximum memory for the Metabase pod. Default: `2Gi`.                                                                                         | No       |

> **Note**
>
> Once you have deployed Metabase in HM, you can access it in the HM console from **Estate > Apps** or your project's **Apps** view.

## Post-deployment configuration

Once Metabase is deployed, complete these steps to finish your setup:

1. Navigate to your **Project** and select the **Apps** tab, or navigate to **Estate > Apps** to check the deployment status. When the status shows **Ready**, launch the app. A setup wizard guides you through the remaining configuration steps.
2. Create an admin account in Metabase to manage all subsequent user additions, database connections, and system configuration.
3. Choose between self-service analytics, analytics embedded in applications, or both. You can change this later.
4. Provide your database hostname, port, name, and credentials. You can also skip this step and explore the sample database included with Metabase:
   - [Adding and managing databases](https://www.metabase.com/docs/latest/databases/connecting)
   - [Connecting to supported databases](https://www.metabase.com/docs/latest/databases/connecting#connecting-to-supported-databases)
5. Choose whether to allow anonymous usage data collection. Metabase never collects anything about your data or question results.

## Support resources

As Metabase OSS is community-supported, use these resources for technical guidance and updates:

- [Metabase discussion forum](https://discourse.metabase.com/) — peer-to-peer support from the community.
- [Metabase documentation](https://www.metabase.com/docs/latest/) — self-service deployment and feature guides, as well as additional information on Metabase installation and configuration.
- [Metabase GitHub repository](https://github.com/metabase/metabase) — source code, issue tracker, and release notes.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
