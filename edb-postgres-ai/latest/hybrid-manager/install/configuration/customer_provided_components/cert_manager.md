---
title: Using your own cert-manager
description: Requirements for having Hybrid Manager use a cert-manager installation you manage in place of its bundled one.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/cert_manager/
lastModified: 2026-12-18T15:30:23-05:00
---

# Using your own cert-manager

HM can use a cert-manager installation you manage in place of its own.

## Requirements

- cert-manager `1.20` or later with up-to-date CRDs.
- cainjector enabled.
- Installed in the `cert-manager` namespace.

On OpenShift, HM disables `upm-cert-manager` automatically and uses the Red Hat cert-manager Operator. See [Verifying the cert-manager dependency](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/openshift_operator_airgapped/#verifying-the-cert-manager-dependency).

## Example installation

The following installs cert-manager with the upstream Helm chart and meets the requirements above:

```shell
helm install cert-manager oci://quay.io/jetstack/charts/cert-manager \
  --version <version> \
  -n cert-manager --create-namespace \
  --set crds.enabled=true
```

## Disabling HM's cert-manager

Before you install HM, add `upm-cert-manager` to `disabledComponents` in your `HybridControlPlane` manifest:

```yaml
spec:
  # ...
  disabledComponents:
    - upm-cert-manager
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
