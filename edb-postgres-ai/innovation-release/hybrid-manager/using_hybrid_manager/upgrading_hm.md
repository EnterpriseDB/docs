---
title: Upgrading Hybrid Manager
description: Learn how to upgrade your Hybrid Manager installation across supported versions.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/
lastModified: 2026-12-18T15:37:45-05:00
---

# Upgrading Hybrid Manager

Hybrid Manager (HM) offers a [dual release strategy](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/release_notes/#hybrid-manager-dual-release-strategy): **Long-Term Support (LTS) Releases** and **Innovation Releases (IR)**. Because these streams follow different versioning logic, the supported paths for moving among them depend on your current version and the target environment.

> **Tip**
>
> If you want to upgrade your **Postgres database clusters** instead, see [Upgrading database clusters in Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading/).

## Release types

![LTS and IR releases](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/images/hybridmanager_lts_vs_ir.svg)

**Innovation Releases (IR)** are delivered monthly. They focus on continuous platform hardening, workflow improvements, stability, reliability, and introduce smaller, iterative new features. They are ideal for customers and teams that want early access to the latest capabilities and want to follow the leading edge of product development.

**Long-Term Support (LTS) releases** are delivered twice a year. They consolidate the innovations from preceding monthly releases into a stable, well-tested foundation suited to production deployments that require predictability and an extended support window. Each LTS release is supported for 15 months from its release date, with monthly patch releases throughout that period delivering bug fixes and security updates, and select improvements when warranted.

|                     | LTS                                                                                             | Innovation Release (IR)                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Version format**  | Semantic versioning (for example, `1.x.x`)                                                      | Calendar-based (for example, `2026.x`)                                                                                   |
| **Release cadence** | Bi-annual                                                                                       | Monthly                                                                                                                  |
| **Patches**         | Monthly patch releases with bug and security fixes, and select improvements when warranted      | No planned patches—replaced by the next monthly release. Critical fixes, such as CVEs, may result in an unplanned patch. |
| **Upgrade path**    | One minor version at a time (for example, 1.3.x → 1.4.y); skipping minor versions not supported | Sequential month-to-month upgrades required                                                                              |
| **Best for**        | Production environments requiring stability and extended support                                | Development, testing, or teams wanting leading-edge features                                                             |

> **Important**
>
> For current support timelines and end-of-support dates, see [Platform Compatibility](https://www.enterprisedb.com/resources/platform-compatibility#hybrid%20management%20).

## IR upgrade paths

You must upgrade month-to-month within the IR stream (for example, 2025.10 → 2025.11). Each IR cycle runs until a consolidation point, where a new LTS version is released. To continue receiving updates after a consolidation point, you must transition to the newly released LTS version (for example, 1.5.0), which then serves as the foundation for the next IR cycle.

![IR sequential upgrade](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/images/IR_updated.svg)

## LTS upgrade paths

LTS releases follow standard semantic versioning (`major.minor.patch`, for example, **1.4.x**). These versions focus on stability, receiving monthly patch releases with bug and security fixes for their full support lifespan.

### Minor and patch version upgrades

To upgrade to the next minor version (for example, **1.3._latest_** to **1.4.0**), you must be on the latest available patch of your current minor version first.

Within the same minor version, patch upgrades are flexible: you may upgrade from any patch to any higher patch (for example, 1.3.1 to 1.3.5) without installing intermediate patches.

![LTS minor and patch releases](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/images/lts_minor_patch_updated.svg)

### Major version upgrades

When a new major version (for example, **2.0**) is released, you must be running the latest available minor and patch release of the **1._latest_._latest_** stream to perform the upgrade.

![LTS major version upgrade](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/images/LTS_major_simple.svg)

## Cross-stream upgrade paths

Moving between LTS and Innovation Releases is possible but has specific constraints.

![Cross-stream upgrade paths](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/images/cross-stream_updated.svg)

### Innovation Release to LTS

You can move from the **final Innovation Release** of a cycle to the **LTS release** that consolidates those features, but not from any other IR in the cycle.

To determine if your current IR supports transitioning to LTS, check the upgrade instructions for that specific version—they indicate whether the transition is supported.

### LTS to Innovation Release

You can upgrade an LTS release to its immediate succeeding Innovation Release. You can't jump to an arbitrary or later IR—upgrade to the immediate successor first, then follow the sequential IR upgrade path.

> **Warning**
>
> Once you move from an LTS release to an Innovation Release, you can't return to LTS until the next consolidation point (see [Innovation Release to LTS](#innovation-release-to-lts) above). Consolidation points occur twice a year.

## Service availability during upgrades

Some upgrades may trigger an automatic restart of your HM-managed Postgres database clusters. To avoid unexpected interruptions, check the service availability notes in the specific upgrade guide you are following.

## Scenario changes on upgrade

Several [installation scenarios](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/planning_arch/#available-scenarios) change across Innovation Releases 2026.8, 2026.9, 2026.10.1 and 2026.11. Check your `HybridControlPlane` manifest against the ones that apply to your upgrade path.

#### The marketplace scenario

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

#### The dbaas scenario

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

#### The pgd scenario

From Innovation Release 2026.9 onwards, `pgd` — which provisions and manages Distributed High Availability (DHA) clusters — is controlled by its own [installation scenario](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/planning_arch/#available-scenarios), separated from `dbaas`.

If you use DHA clusters, you must explicitly add `pgd` to your `spec.scenarios` list before upgrading to Innovation Release 2026.9 (even for secondary locations).

> **Important**
>
> Add `pgd` to every location that hosts, or will host, DHA clusters — including secondary locations. If you don't add `pgd` to a location's scenario list, its existing DHA clusters will be deleted (and new ones will not be allowed to be created).

#### The ai and migration scenarios

HM 2026.11 removes the `ai` and `migration` scenarios. If your `HybridControlPlane` spec includes either one, leave `spec.scenarios` as it is. The upgrade removes them for you.

Before you upgrade, download any Migration Portal reports that you want to keep. The upgrade deletes Migration Portal data. See [Prepare for the removal of the `ai` and `migration` scenarios](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.10.1_to_2026.11/#prepare-for-the-removal-of-the-ai-and-migration-scenarios).

## Upgrading multi-DC deployments

In a [multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/multi_dc/), all locations must run the same HM version. The Beacon server on the primary and the Beacon agents on the secondaries must run the same version to communicate reliably and provide full feature functionality.

When upgrading a multi-DC deployment, upgrade the primary location first, then upgrade each data-only secondary location to the same version immediately after. For the full procedure, see [Upgrading a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/multi_dc/multi-dc/#upgrading-a-multi-dc-deployment).

- [2026.10.1 to 2026.11](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.10.1_to_2026.11/): Learn what changes when you upgrade from HM 2026.10.1 to HM 2026.11.
- [2026.9 to 2026.10.1](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.9_to_2026.10.1/): Follow the step-by-step procedures for upgrading from HM 2026.9 to HM 2026.10.1.
- [2026.8 to 2026.9](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.8_to_2026.9/): Follow the step-by-step procedures for upgrading from HM 2026.8 to HM 2026.9.
- [2026.7 to 2026.8](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.7_to_2026.8/): Follow the step-by-step procedures for upgrading from HM 2026.7 to HM 2026.8.
- [1.4.x to 2026.7](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/1.4_to_2026.7/): Follow the step-by-step procedures for upgrading from HM 1.4.x to HM 2026.7.
- [1.3.x to 1.4.0](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/1.3.x_to_1.4/): Follow the step-by-step procedures for upgrading from the latest HM 1.3.x patch to HM 1.4.0.
- [2026.5.1 to 1.4.0](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.5.1_to_1.4/): Follow the step-by-step procedures for upgrading from HM 2026.5.1 to HM 1.4.0.
- [2026.4 to 2026.5.1](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.4_to_2026.5.1/): Follow the step-by-step procedures for upgrading from HM 2026.4 to HM 2026.5.1.
- [2026.3 to 2026.4](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.3_to_2026.4/): Follow the step-by-step procedures for upgrading from HM 2026.3 to HM 2026.4.
- [2026.2 to 2026.3](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.2_to_2026.3/): Follow the step-by-step procedures for upgrading from HM 2026.2 to HM 2026.3.
- [2026.1 to 2026.2](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2026.1_to_2026.2/): Follow the step-by-step procedures for upgrading from HM 2026.1 to HM 2026.2.
- [2025.12 to 2026.1](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2025.12_to_2026.1/): Follow the step-by-step procedures for upgrading from HM 2025.12 to HM 2026.1.
- [2025.11 to 2025.12](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/2025.11_to_2025.12/): Follow the step-by-step procedures for upgrading from HM 2025.11 to HM 2025.12.
- [1.3.x to 2025.11](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/1.3.x_to_2025.11/): Follow the step-by-step procedures for upgrading from HM 1.3.x to HM 2025.11.
- [Operator on Red Hat OpenShift](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/upgrade_operator_rhos/): Upgrade the EDB Postgres AI operator on Red Hat OpenShift by switching the OperatorHub subscription to the stable channel.
- [Migrating to operator](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/migrate_bootstrap_to_operator/): Guide for migrating existing bootstrap installations to the operator-based installation method.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
