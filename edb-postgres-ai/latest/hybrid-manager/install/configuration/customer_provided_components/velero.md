---
title: Using your own Velero
description: Requirements for having Hybrid Manager use a Velero installation you manage in place of its bundled one.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/velero/
lastModified: 2026-12-18T15:30:27-05:00
---

# Using your own Velero

HM can use a Velero installation you manage in place of its own.

## Requirements

- Velero `1.17` or later, with the matching plugin for your object storage provider.
- Installed in the `velero` namespace with a service account named `velero`.
- The EDB plugin `velero-plugin-for-edbpgai`, installed and configured. It needs the EDB pull secret (`edb-cred`) in the `velero` namespace.
- The Kopia uploader enabled.

## Example installation

The following installs Velero with the upstream Helm chart and meets the requirements above. It first creates the `velero` namespace with the `pgai.enterprisedb.com/system=true` label, so HM copies its `edb-cred` image pull secret there:

```shell
kubectl create namespace velero
kubectl label namespace velero pgai.enterprisedb.com/system=true

helm repo add vmware-tanzu https://vmware-tanzu.github.io/helm-charts

helm install velero vmware-tanzu/velero \
  --version <chart-version> \
  -n velero \
  --set serviceAccount.server.name=velero \
  --set configuration.uploaderType=kopia \
  --set 'image.imagePullSecrets[0]=edb-cred' \
  --set 'initContainers[0].name=velero-plugin-for-<provider>' \
  --set 'initContainers[0].image=velero/velero-plugin-for-<provider>:<plugin-version>' \
  --set 'initContainers[0].volumeMounts[0].mountPath=/target' \
  --set 'initContainers[0].volumeMounts[0].name=plugins' \
  --set 'initContainers[1].name=velero-plugin-for-edbpgai' \
  --set 'initContainers[1].image=docker.enterprisedb.com/pgai-platform/velero-plugin-for-edbpgai/velero-plugin-for-edbpgai:<edbpgai-plugin-version>' \
  --set 'initContainers[1].volumeMounts[0].mountPath=/target' \
  --set 'initContainers[1].volumeMounts[0].name=plugins'
```

Where:

- `<chart-version>` is a version of the Velero Helm chart that installs Velero 1.17 or later. Chart versions are numbered separately from Velero itself. Run `helm search repo vmware-tanzu/velero --versions` to see which Velero version each chart installs.
- `<provider>` is the Velero plugin for your object storage, for example `aws`, `gcp`, or `microsoft-azure`.
- `<plugin-version>` is the version of that plugin that's compatible with your Velero version. See the compatibility table in the plugin's README, for example [velero-plugin-for-aws](https://github.com/vmware-tanzu/velero-plugin-for-aws#compatibility).
- `<edbpgai-plugin-version>` is the `velero-plugin-for-edbpgai` tag in the image list for your HM release. See [Canonical image list](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/registries/registry_artifact_reference/#canonical-image-list). If you mirror EDB images to your own registry, replace `docker.enterprisedb.com/pgai-platform` with your mirror.

> **Note**
>
> The Velero Helm chart reads image pull secrets from `image.imagePullSecrets`. It ignores a top-level `imagePullSecrets` key.
>
> The HM operator copies `edb-cred` into the namespace once it's running. Until then, the `velero-plugin-for-edbpgai` init container can't pull its image and the Velero pod stays in `ImagePullBackOff`. The pod starts on its own once the secret arrives.

## Disabling HM's Velero

Before you install HM, add `upm-velero` to `disabledComponents` in your `HybridControlPlane` manifest:

```yaml
spec:
  # ...
  disabledComponents:
    - upm-velero
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
