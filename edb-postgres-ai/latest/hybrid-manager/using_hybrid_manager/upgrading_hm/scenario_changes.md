---
title: Installation scenario changes when upgrading
description: Learn which installation scenarios changed between Innovation Releases 2026.8 and 2026.11, and what to add to your HybridControlPlane spec before you upgrade.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/scenario_changes/
lastModified: 2026-12-18T15:31:07-05:00
---

# Installation scenario changes when upgrading

Several [installation scenarios](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/planning_arch/#available-scenarios) change across Innovation Releases 2026.8, 2026.9, 2026.10.1 and 2026.11, which Hybrid Manager 1.5 consolidates. Check your `HybridControlPlane` manifest against the ones that apply to your upgrade path.

If you upgrade from HM 1.4.x to 1.5, the `pgd`, `ai`, and `chatbot` changes work differently for you than the sections below describe. See [Review your installation scenarios](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/1.4.x_to_1.5/#review-your-installation-scenarios). If you're on an Innovation Release, only the changes introduced after your current version apply.

> **Note**
>
> These changes happen automatically as part of an upgrade. To add or remove a scenario at any other time, see [Changing scenarios after installation](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/planning_arch/#changing-scenarios-after-installation).

## The marketplace scenario

`marketplace` is a separate scenario from `core` and consists of the kapp package manager and the OSS Library apps it deploys, such as Superset, Airflow, and pgAdmin.

- If your `HybridControlPlane` spec already includes the `ai` scenario, `marketplace` is added automatically during the upgrade. No action is required.
- If your spec lists only `core` (without `ai`) and you use the OSS Library/marketplace apps, you must explicitly add `marketplace` to your `spec.scenarios` list. Do this **before** upgrading to Innovation Release 2026.8 or later:

```yaml
spec:
  scenarios:
    - core
    - marketplace
    - <other_scenarios>
```

> **Important**
>
> If you don't add `marketplace` to your scenario list, kapp-controller and the marketplace apps are removed as no longer part of your selected scenarios, along with the data those apps hold.

## The dbaas scenario

`dbaas` isn't new, but its contents changed in Innovation Release 2026.8. In 2026.7, `upm-api-gucs` and `pg4k-additional-controllers` belonged to `core`. From 2026.8, they belong to `dbaas` instead.

A 2026.7 installation that pins `spec.scenarios` to `core` is already running both components. After the move, they fall outside every scenario that installation selects, and the upgrade removes them.

- If your spec lists scenarios explicitly, add `dbaas` before you upgrade:

```yaml
spec:
  scenarios:
    - core
    - dbaas
    - <other_scenarios>
```

- If you omit `spec.scenarios` entirely, the set that applies depends both on your operator version and on what is already stored on the resource. Operator 2.1 fills an empty list with `core`, `dbaas`, `ai`, `analytics`, `migration`, and `marketplace`; operator 2.2 or later fills it with `core` alone. Don't rely on the default. Check which scenarios are stored on the resource:

```shell
kubectl get hybridcontrolplane <name> -o jsonpath='{.spec.scenarios}'
```

Add `dbaas` explicitly if it isn't there.

> **Important**
>
> Nothing adds `dbaas` for you automatically. It depends only on `core`, unlike `ai`, which pulls in `marketplace` as a dependency. Every installation that lists scenarios without `dbaas` has to add it by hand.

## The pgd scenario

From Innovation Release 2026.9 onwards, `pgd` — which provisions and manages Distributed High Availability (DHA) clusters — is controlled by its own [installation scenario](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/planning_arch/#available-scenarios), separated from `dbaas`.

If you use DHA clusters, you must explicitly add `pgd` to your `spec.scenarios` list before upgrading to Innovation Release 2026.9 (even for secondary locations). When you upgrade from HM 1.4.x to 1.5.0 and `dbaas` is installed, the upgrade adds `pgd` for you.

> **Important**
>
> Add `pgd` to every location that hosts, or will host, DHA clusters — including secondary locations — unless an upgrade adds it for you, as the upgrade from HM 1.4.x to 1.5.0 does when `dbaas` is installed. If `pgd` is missing from a location's scenario list, its existing DHA clusters will be deleted (and new ones will not be allowed to be created).

## The ai and migration scenarios

If you're on Innovation Release 2026.10.1, HM 2026.11 removes the `ai` and `migration` scenarios. If your `HybridControlPlane` spec includes either one, leave `spec.scenarios` as it is. The upgrade removes them for you. HM 1.5 brings `ai` back, so this applies in full only to the 2026.11 path. When you upgrade from HM 1.4.x to 1.5, `ai` stays and only `migration` is removed.

> **Note: Upgrading from 1.4.x**
>
> HM 1.5 keeps the `ai` scenario, so an upgrade from 1.4.x doesn't remove it. The upgrade removes only two of its components, Agent Studio (Langflow) and Pipeline Designer, and deletes your Agent Studio flows. See [Prepare for the removal of Agent Studio and Pipeline Designer](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/1.4.x_to_1.5/#prepare-for-the-removal-of-agent-studio-and-pipeline-designer).

Before you upgrade, download any Migration Portal reports that you want to keep. The upgrade deletes Migration Portal data. See [Prepare for the removal of the `ai` and `migration` scenarios](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/contributing_ir_upgrades/2026.10.1_to_2026.11/#prepare-for-the-removal-of-the-ai-and-migration-scenarios).

## The chatbot scenario

In HM 1.5, Chat Agent (`upm-agent-proxy`) runs in its own `chatbot` scenario. In HM 1.4, it's part of the `ai` scenario.

The upgrade from HM 1.4.x to 1.5 doesn't add `chatbot` for you. If you use Chat Agent, create the `chatbot-model-creds` secret and add `chatbot` to `spec.scenarios` in the same edit that sets `spec.version` to `v1.5.0`. For the steps, see [Create install secrets](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/1.4.x_to_1.5/#create-install-secrets) and [Upgrade Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/1.4.x_to_1.5/#upgrade-hybrid-manager).

### If the upgrade ran without chatbot

If the upgrade ran without `chatbot`, Chat Agent is uninstalled. Its conversations stay, because they're stored in the application database, which belongs to `core`.

To bring Chat Agent back, create the `chatbot-model-creds` secret, then add `chatbot` to `spec.scenarios`. For the secret, see [Customizing Chat Agent model secrets](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customizing_secrets/chatbot_secrets/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
