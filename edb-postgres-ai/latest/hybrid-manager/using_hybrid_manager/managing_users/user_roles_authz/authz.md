---
title: User role permissions by use case
description: See what the predefined Hybrid Manager user roles are authorized to access.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/managing_users/user_roles_authz/authz/
lastModified: 2026-12-18T15:29:33-05:00
---

# User role permissions by use case

Authorization of these user roles follows a role-based access control (RBAC) model with the restrictions applying to a specific scope: either within one project or within one account.

The permissions listed here don't cover Postgres cluster database authorization.

Currently, you can't create custom roles. Only these 10 predefined roles are available.

| Permissions                                                      | Organization Auditor | Organization Owner | Platform Admin | AI Model Manager | Project Owner | Project Editor | Project Viewer | Estate Ingester | Catalog Data Reader | Catalog Data Writer |
| ---------------------------------------------------------------- | -------------------- | ------------------ | -------------- | ---------------- | ------------- | -------------- | -------------- | --------------- | ------------------- | ------------------- |
| Access Ops apps (launchpad)                                      |                      |                    | X              |                  |               |                |                |                 |                     |                     |
| Manage notification credentials                                  |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| Manage identity provider integrations                            |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| Manage users                                                     |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| View users                                                       | X                    | X                  |                |                  | X             | X              |                |                 |                     |                     |
| Assign org roles                                                 |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| Update and delete tags                                           |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| View projects within the org                                     | X                    | X                  |                |                  |               |                |                |                 |                     |                     |
| Update and delete projects                                       |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| View roles assigned at the project level                         | X                    | X                  |                |                  | X             | X              |                |                 |                     |                     |
| View activity log for the org                                    | X                    | X                  |                |                  |               |                |                |                 |                     |                     |
| View and download usage report for the project                   |                      | X                  |                |                  | X             | X              |                |                 |                     |                     |
| View and download usage report for the org                       | X                    | X                  |                |                  |               |                |                |                 |                     |                     |
| Set and edit resource quotas for projects                        |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| View resource quotas and usage for all projects                  |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| View resource quota usage for the project                        |                      |                    |                |                  | X             | X              |                |                 |                     |                     |
| Create projects within the org                                   |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| Assign project roles                                             |                      | X                  |                |                  | X             |                |                |                 |                     |                     |
| Create, edit, and delete Postgres clusters                       |                      |                    |                |                  | X             | X              |                |                 |                     |                     |
| View Postgres clusters, backups, estates, and reports            |                      |                    |                |                  | X             | X              | X              |                 |                     |                     |
| View Postgres cluster metrics, logs, recommendations, and alerts |                      |                    |                |                  | X             | X              | X              |                 |                     |                     |
| View org role mapping rules                                      | X                    | X                  |                |                  |               |                |                |                 |                     |                     |
| Create, update, and delete org role mapping rules                |                      | X                  |                |                  |               |                |                |                 |                     |                     |
| View project role mapping rules                                  |                      | X                  |                |                  | X             | X              | X              |                 |                     |                     |
| Create, update, and delete project role mapping rules            |                      | X                  |                |                  | X             |                |                |                 |                     |                     |
| View activity log for the project                                |                      | X                  |                |                  | X             | X              |                |                 |                     |                     |
| View, edit, and delete owned projects                            |                      |                    |                |                  | X             |                |                |                 |                     |                     |
| Ingest self-managed Postgres cluster data                        |                      |                    |                |                  |               |                |                | X\*             |                     |                     |
| Create, update, and delete OSS Library apps                      |                      |                    |                |                  | X             | X              |                |                 |                     |                     |
| List OSS Library apps                                            |                      |                    |                |                  | X             | X              | X              |                 |                     |                     |
| Create, update, and delete catalog                               |                      |                    |                |                  | X             | X              |                |                 |                     |                     |
| List catalog                                                     |                      |                    |                |                  |               |                | X              |                 |                     |                     |
| Read access to catalog Iceberg table data                        |                      |                    |                |                  |               |                |                |                 | X                   | X                   |
| Write and delete access to catalog Iceberg table data            |                      |                    |                |                  |               |                |                |                 |                     | X                   |
| Manage AI models and inference services                          |                      |                    |                | X                |               |                |                |                 |                     |                     |
| Access inference services                                        |                      |                    |                | X                |               |                |                |                 |                     |                     |

\* Only machine users can be assigned to ingest self-managed cluster data.

All authenticated users can access this functionality, regardless of assigned role:

- Access to the chatbot. Users must still have roles that grant access to the relevant resources (for example, Postgres clusters and AI models) to interact with them through the chatbot.
- Manage Postgres image repositories and repository rules.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
