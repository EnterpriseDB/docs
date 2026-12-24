---
title: Credentials
description: Learn about creating migration credentials to prepare for database migrations to Hybrid Manager.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migrate/credentials/
lastModified: 2026-12-18T15:37:45-05:00
---

# Credentials

Credentials are required so you can perform migrations. Before you can add a source or destination for a migration to the Hybrid Manager (HM), you must create migration credentials. You can then use them to allow the EDB DMS Agent to connect to the HM.

The **Credentials** view shows all the credentials in the project in a table format. The entry for each credential displays its name, status, when it was created, and expiry date.

### Creating migration credentials

You create migration credentials as part of configuring the EDB DMS agent. For a step-by-step example, see [Creating migration credentials](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/self_managed_pg_to_hm_managed/configuring_dms_agent/#creating-migration-credentials) in the self-managed Postgres to HM guide, or the equivalent section in your migration guide.

The decompressed credentials folder contains these files:

- `int.crt`
- `int.truststore.p12`
- `client.keystore.p12`
- `client-key.pem`
- `client-cert.pem`

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
