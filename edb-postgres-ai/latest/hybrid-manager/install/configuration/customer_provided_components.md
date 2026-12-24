---
title: Using your own third-party components
description: Replace Hybrid Manager's bundled cert-manager, Istio, Velero, or Prometheus Operator with an installation you manage, and learn the minimum versions and settings each one requires.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/
lastModified: 2026-12-18T15:30:26-05:00
---

# Using your own third-party components

Hybrid Manager (HM) installs several of its own open-source components. If your cluster already runs any of them, disable HM's copy and have HM use yours.

Disable the components before installing HM, and make sure your existing components meet the minimum versions and settings.

## Supported components and minimum versions

> **Warning**
>
> Other HM components have names similar to the ones below (such as `upm-prometheus` and `upm-velero-config`). HM **still requires** those components, so don't disable them.

| Component                                                                                                                                                              | HM component to disable   | Minimum version |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------------- |
| [cert-manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/cert_manager/)               | `upm-cert-manager`        | 1.20            |
| [Istio](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/istio/)                             | `upm-istio`               | 1.30            |
| [Velero](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/velero/)                           | `upm-velero`              | 1.17            |
| [Prometheus Operator](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/prometheus_operator/) | `upm-prometheus-operator` | 0.86            |

Before you disable a component, review its requirements on the component's page.

## Disabling the bundled component

Each component's page shows how to disable HM's copy with `disabledComponents` in your `HybridControlPlane` manifest. For more about `disabledComponents`, see [Managing Hybrid Manager components](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/manage_components/#permanently-disabling-a-component).

- [cert-manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/cert_manager/): Requirements for having Hybrid Manager use a cert-manager installation you manage in place of its bundled one.
- [Istio](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/istio/): Requirements for having Hybrid Manager use an Istio installation you manage in place of its bundled one.
- [Velero](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/velero/): Requirements for having Hybrid Manager use a Velero installation you manage in place of its bundled one.
- [Prometheus Operator](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/prometheus_operator/): Configure Hybrid Manager to use a Prometheus Operator you manage to reconcile the HM observability stack.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
