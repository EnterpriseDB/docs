---
title: Using your own Istio
description: Requirements for having Hybrid Manager use an Istio installation you manage in place of its bundled one.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/istio/
lastModified: 2026-12-18T15:30:23-05:00
---

# Using your own Istio

HM can use an Istio installation you manage in place of its own.

## Requirements

- Version `1.30` or later
- Installed in the `istio-system` namespace
- Sidecar mode enabled (ambient mode is not supported at this time)
- `istio-base`:
  - with `defaultRevision` set to `default`
- `istiod`:
  - Native sidecars enabled via `pilot.env.ENABLE_NATIVE_SIDECARS=true`
  - Dual stack support enabled via:
    - `pilot.env.ISTIO_DUAL_STACK=true`
    - `meshConfig.defaultConfig.proxyMetadata.ISTIO_DUAL_STACK=true`
    - `pilot.ipFamilyPolicy=PreferDualStack`

## Example installation

The following installs Istio with the upstream Helm charts and meets the requirements above:

```shell
helm install istio-base istio/base \
  --version <version> \
  -n istio-system --create-namespace \
  --set defaultRevision=default

helm install istiod istio/istiod \
  --version <version> \
  -n istio-system \
  --set pilot.env.ENABLE_NATIVE_SIDECARS=true \
  --set pilot.env.ISTIO_DUAL_STACK=true \
  --set meshConfig.defaultConfig.proxyMetadata.ISTIO_DUAL_STACK=true \
  --set pilot.ipFamilyPolicy=PreferDualStack
```

## Disabling HM's Istio

Before you install HM, add `upm-istio` to `disabledComponents` in your `HybridControlPlane` manifest:

```yaml
spec:
  # ...
  disabledComponents:
    - upm-istio
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
