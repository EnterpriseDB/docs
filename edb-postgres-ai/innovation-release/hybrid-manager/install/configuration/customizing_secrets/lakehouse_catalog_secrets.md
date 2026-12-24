---
title: Customizing Catalog secrets
description: Learn how to customize catalog secrets in your Hybrid Manager installation.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/customizing_secrets/lakehouse_catalog_secrets/
lastModified: 2026-12-18T15:37:45-05:00
---

# Customizing Catalog secrets

Required for deployments with the `analytics` installation scenario enabled.

**Confounding key:** A critical randomized string used to encrypt storage credentials.

**Warning:** Loss of this key prevents access to managed Lakehouse data. Always back up the `pg-confounding-key` secret.

## Creating Catalog secret

> **Note**
>
> Required for deployments with the `analytics` installation scenario enabled. This scenario is included by default unless it is manually excluded via the scenarios configuration (`spec.scenarios` in the `HybridControlPlane` CR).

1. You can create a confounding key secret with [`edbctl`](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/edbctl/), the Hybrid Manager CLI, for environments with the `analytics` scenario enabled.

   - For manual installations, run this command and follow the interactive prompts:

     ```shell
     edbctl hybrid-manager create-install-secrets --version <version> --scenario analytics
     ```

   - If you are running the installation via a CI/CD pipeline, you must suppress interactive prompts. The method for achieving this depends on your `edbctl` version:

     1. Configure `edbctl` for non-interactive behavior:

        ```shell
        edbctl config set interactive_mode off
        edbctl config set confirm_mode off
        ```

     2. Run the setup command:

        ```shell
        edbctl hybrid-manager create-install-secrets --version <version> --scenario analytics
        ```

   > **Note**
   >
   > - A confounding key is a randomized string that's at least 32 bytes long.
   > - Create a confounding key for each Hybrid Manager deployment.

2. The Hybrid Manager administrator must keep the confounding key safe and back it up.

   > **Warning**
   >
   > The loss of the confounding key in a disaster scenario leads to a situation in which there's no mechanism for accessing the Lakehouse data managed by the Hybrid Manager data catalog. Instead, the administrator would have to create and store the new key, restart the `upm-lakekeeper`/`lakekeeper` workload, and rebuild all of the existing data catalogs carefully without deleting them. That procedure is very risky and would require support from EDB PG AI Professional Services team.

   Fetch the key:

   ```shell
   kubectl get secrets -n upm-lakekeeper pg-confounding-key -o yaml
   ```

   Store the key safely.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
