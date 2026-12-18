---
title: Installation Guide
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/
lastModified: 2026-12-16T05:35:39Z
---

# Installation Guide

This guide covers installing the EDB Postgres® AI Plugin for CloudNativePG™ with the Helm chart or with the
manifest of a release. It provides comprehensive documentation of all configurable values and installation scenarios.

This guide does **not** cover installing prerequisites like CloudNativePG or cert-manager. Those have their own official documentation.

## Prerequisites

Before installing the plugin, ensure you have:

- **Kubernetes** - A running Kubernetes cluster
- **CloudNativePG 1.31+** - The PostgreSQL operator must be installed ([installation guide](https://cloudnative-pg.io/documentation/current/installation_upgrade/))
- **Helm 3.8+** (Helm installation only) - Kubernetes package manager ([installation guide](https://helm.sh/docs/intro/install/)). The chart is published to an OCI registry, which Helm supports from version 3.8
- **cert-manager** (optional but recommended) - For automatic TLS certificate management
  ([installation guide](https://cert-manager.io/docs/installation/)) OR provide your own TLS certificates as secrets.
- **Entitlement** - The right to access the software, as defined by the
  [EDB End User License Agreement](https://www.enterprisedb.com/legal/EDB-Eula), which is included in every
  container image.

The chart and the plugin image are in the EDB registry. Get your `EDB_SUBSCRIPTION_TOKEN` from
[EDB Repos 2.0](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/). For the Helm installation,
log in to the registry of the chart:

```bash
export EDB_SUBSCRIPTION_TOKEN=<your token>
echo $EDB_SUBSCRIPTION_TOKEN | helm registry login helm.oci.cloudsmith.io -u enterprisedb/k8s --password-stdin
```

Both the chart and the manifest pull the plugin image with the `cnpg-pull-secret` pull secret. By default, this secret is provided by
CloudNativePG operator in the operator namespace. Create it in `cnpg-system` if it does not already exist:

```bash
kubectl create secret docker-registry cnpg-pull-secret \
  --namespace cnpg-system \
  --docker-server=docker.enterprisedb.com \
  --docker-username=k8s \
  --docker-password=$EDB_SUBSCRIPTION_TOKEN
```

## Installation with Helm

The plugin and the operator must be installed in the same namespace, as the operator finds the plugin through its
Service in the namespace of the operator.

### Basic Installation

Install or upgrade from the OCI registry:

```bash
helm upgrade --install edb-plugin-for-cnpg \
  oci://helm.oci.cloudsmith.io/enterprisedb/k8s/edb-plugin-for-cnpg-chart \
  --namespace cnpg-system \
  --wait \
  --version 0.1.0
```

To install a different version, change the value of `--version`.

You can also use this method to upgrade the plugin to a newer version by
changing the `--version` flag and running the same command.

### Installation with Custom Values

Create a `values.yaml` file with your customizations:

```yaml
plugin:
  image:
    pullPolicy: IfNotPresent

operator:
  replicas: 3
  resources:
    limits:
      cpu: 1000m
      memory: 256Mi
```

Install with custom values:

```bash
helm upgrade --install edb-plugin-for-cnpg \
  oci://helm.oci.cloudsmith.io/enterprisedb/k8s/edb-plugin-for-cnpg-chart \
  --namespace cnpg-system \
  --values values.yaml \
  --wait \
  --version 0.1.0
```

For more customization options, refer to the [Configuration Reference](#configuration-reference) section below.

### Install with custom TLS certificates

By default, the Helm chart uses cert-manager to create the TLS certificates that the plugin and the
CloudNativePG operator use to talk to each other. They are stored in these secrets:

- `edb-plugin-for-cnpg-server-tls`: server certificate, valid for the `edb-plugin-for-cnpg` DNS name
- `edb-plugin-for-cnpg-client-tls`: client certificate used by the CloudNativePG operator

If you prefer to manage the TLS certificates yourself, create the two secrets before installing the chart, then
disable cert-manager and reference the secrets in the chart values, as in the command below. The secrets must:

- be in the namespace of the installation (`cnpg-system` below), with the type `kubernetes.io/tls` and the
  keys `tls.crt` and `tls.key`;
- hold a server certificate that is valid for the `edb-plugin-for-cnpg` DNS name. The operator trusts the `tls.crt`
  of the server secret as its root, so the certificate has to be self-signed or be its own CA.

```bash
helm upgrade --install edb-plugin-for-cnpg \
  oci://helm.oci.cloudsmith.io/enterprisedb/k8s/edb-plugin-for-cnpg-chart \
  --namespace cnpg-system \
  --set certManager.enable=false \
  --set plugin.serverSecret=edb-plugin-for-cnpg-server-tls \
  --set plugin.clientSecret=edb-plugin-for-cnpg-client-tls \
  --wait \
  --version 0.1.0
```

## Installation with Manifest

Each release has a manifest that installs the plugin without Helm, in the `cnpg-system` namespace. As with Helm, the
plugin **must** be installed in the same namespace as the CloudNativePG operator, and pulls its image with the
`cnpg-pull-secret` of [Prerequisites](#prerequisites).

### Apply the manifest

```bash
kubectl apply --server-side \
  -f https://get.enterprisedb.io/edb-plugin-for-cnpg/edb-plugin-for-cnpg-v0.1.0.yml
```

### TLS certificates

The plugin and the CloudNativePG operator communicate over mutual TLS, with these secrets in the namespace of the
operator, `cnpg-system`:

- `edb-plugin-for-cnpg-server-tls`: server certificate, valid for the `edb-plugin-for-cnpg` DNS name
- `edb-plugin-for-cnpg-client-tls`: client certificate used by the CloudNativePG operator

The manifest does not create them. After applying the manifest, create those certificates with one of the two options
below. The plugin starts serving requests as soon as both secrets exist; no restart is needed.

#### Option 1: cert-manager (recommended)

cert-manager creates and renews the certificates. The example below creates a self-signed `Issuer` and two
`Certificate`s that use it. To use an issuer you already have, remove the `Issuer` and change the `issuerRef` of both
`Certificate`s to it. Save the example as `tls_certificate.yaml` (also in
[docs/examples](https://raw.githubusercontent.com/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/edb_plugin_for_cnpg/0/examples/tls_certificate.yaml)):

```yaml
apiVersion: cert-manager.io/v1
kind: Issuer
metadata:
  name: edb-plugin-for-cnpg-selfsigned-issuer
spec:
  selfSigned: {}
---
# client certificate used by the CloudNativePG operator
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: edb-plugin-for-cnpg-client
spec:
  commonName: edb-plugin-for-cnpg-client
  duration: 2160h
  issuerRef:
    group: cert-manager.io
    kind: Issuer
    name: edb-plugin-for-cnpg-selfsigned-issuer
  renewBefore: 360h
  secretName: edb-plugin-for-cnpg-client-tls
  usages:
  - client auth
---
# server certificate, valid for the `edb-plugin-for-cnpg` DNS name
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: edb-plugin-for-cnpg-server
spec:
  dnsNames:
  - edb-plugin-for-cnpg
  duration: 2160h
  issuerRef:
    group: cert-manager.io
    kind: Issuer
    name: edb-plugin-for-cnpg-selfsigned-issuer
  renewBefore: 360h
  secretName: edb-plugin-for-cnpg-server-tls
  usages:
  - server auth
```

Apply it in the namespace of the operator:

```bash
kubectl apply -n cnpg-system -f tls_certificate.yaml
```

#### Option 2: custom certificates

To manage the certificates yourself, without cert-manager, create the two secrets. They have the same requirements as
for the Helm chart, see [Install with custom TLS certificates](#install-with-custom-tls-certificates):

```bash
kubectl create secret tls edb-plugin-for-cnpg-server-tls -n cnpg-system --cert=server.crt --key=server.key
kubectl create secret tls edb-plugin-for-cnpg-client-tls -n cnpg-system --cert=client.crt --key=client.key
```

You renew them by replacing the secrets before the certificates expire.

#### Check the installation

Wait for the plugin to be ready:

```bash
kubectl rollout status deployment -n cnpg-system edb-plugin-for-cnpg
```

### Upgrade

Apply the manifest of the newer release. Configuration is in the `edb-plugin-for-cnpg` ConfigMap, see
[Customization](#customization).

Earlier manifests created a `selfsigned-issuer` `Issuer` and two `Certificate`s. A newer manifest leaves them in
place, and they keep renewing the secrets.

## Uninstallation

To uninstall the EDB Plugin for CloudNativePG, run the command that matches how you installed it. With Helm:

```bash
helm uninstall edb-plugin-for-cnpg --namespace cnpg-system
```

With the manifest:

```bash
kubectl delete -f https://get.enterprisedb.io/edb-plugin-for-cnpg/edb-plugin-for-cnpg-v0.1.0.yml
```

This also deletes the `TransparentDataEncryption` CRD and all TDE resources. The TLS secrets and your cert-manager
resources stay.

## Image Catalogs

EDB publishes image catalogs for the Postgres images of the EDB private registry. A catalog maps each major
version of Postgres to a specific image, and a cluster selects the image with `imageCatalogRef`, setting the
`major` version only. The catalogs are available for each distribution:

| Distribution                                       | Catalog             |
| -------------------------------------------------- | ------------------- |
| Community PostgreSQL distributed by EDB (PG)       | `pg-minimal-ubi9`   |
| EDB Enterprise Postgres (PGE)                      | `pge-minimal-ubi9`  |
| EDB Enterprise Postgres (Oracle Compatible) (EPAS) | `epas-minimal-ubi9` |

The catalogs are for the minimal images based on UBI9, the only ones available at the moment. Catalogs for UBI10
are planned.

Create the catalogs you need in the Kubernetes cluster, before creating the CloudNativePG clusters that use them:

```bash
kubectl apply -f https://get.enterprisedb.io/image-catalogs/pg-minimal-ubi9.yaml
kubectl apply -f https://get.enterprisedb.io/image-catalogs/pge-minimal-ubi9.yaml
kubectl apply -f https://get.enterprisedb.io/image-catalogs/epas-minimal-ubi9.yaml
```

These are `ClusterImageCatalog` resources: they are cluster-wide, and any namespace can use them.

### Inspect a catalog

The metadata of a catalog is in its labels, including the date on which EDB published it
(`images.cnpg.io/date`). To list the catalogs with their date, family, type and operating system:

```bash
kubectl get clusterimagecatalogs \
  --label-columns=images.cnpg.io/date,images.cnpg.io/family,images.cnpg.io/type,images.cnpg.io/os
```

To see all the labels of the catalogs, add `--show-labels` instead.

To see the image that a catalog gives to each major version of Postgres, read its `spec.images`:

```bash
kubectl get clusterimagecatalog epas-minimal-ubi9 -o jsonpath='{range .spec.images[*]}{.major}{"\t"}{.image}{"\n"}{end}'
```

For the catalogs in a namespace, use `imagecatalogs` and the `--namespace` option.

### Namespaced catalogs

If you do not want to create cluster-wide catalogs, you can create the catalog as an `ImageCatalog` in the
namespace of the cluster instead. Change the kind of the downloaded manifest with `sed`, and apply it to the
namespace. For example, for EPAS:

```bash
curl -sSfL https://get.enterprisedb.io/image-catalogs/epas-minimal-ubi9.yaml \
  | sed 's/^kind: ClusterImageCatalog$/kind: ImageCatalog/' \
  | kubectl apply --namespace <CLUSTER-NAMESPACE> -f -
```

Then change the `imageCatalogRef` of the Cluster resource: the `kind` is `ImageCatalog` instead of
`ClusterImageCatalog`, and the catalog is looked up in the namespace of the cluster:

```diff
 apiVersion: postgresql.cnpg.io/v1
 kind: Cluster
 metadata:
   name: cluster-epas
+  namespace: <CLUSTER-NAMESPACE>
 spec:
   instances: 1
   imageCatalogRef:
     apiGroup: postgresql.cnpg.io
-    kind: ClusterImageCatalog
+    kind: ImageCatalog
     name: epas-minimal-ubi9
     major: 18
   storage:
     size: 1Gi
```

The resulting Cluster resource is:

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-epas
  namespace: <CLUSTER-NAMESPACE>
spec:
  instances: 1
  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ImageCatalog
    name: epas-minimal-ubi9
    major: 18
  storage:
    size: 1Gi
  plugins:
    - name: cnpg.enterprisedb.io
      parameters:
        epas: "true"
```

## Create Cluster

To create a CloudNativePG cluster that uses the EDB Plugin, define a cluster manifest
and apply it to your Kubernetes cluster.

The plugin injects a sidecar container into every Postgres pod. The sidecar image, and the
EDB Postgres images are all in the same private EDB registry. By default, the content of the
`cnpg-pull-secret` from the operator namespace is used to create a new pull secret in the cluster
namespace to pull these images, you do not need to define an additional image pull secret in the
cluster namespace.

The `imageCatalogRef` section of the manifest refers to the `epas-minimal-ubi9` `ClusterImageCatalog`, which must
exist before you create the cluster, see [Image Catalogs](#image-catalogs).

Save the Cluster manifest as `cluster.yaml`:

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-epas
spec:
  instances: 1
  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ClusterImageCatalog
    name: epas-minimal-ubi9
    major: 18
  storage:
    size: 1Gi
  walStorage:
    size: 1Gi
  plugins:
    - name: cnpg.enterprisedb.io
      parameters:
        epas: "true"
        audit: "true"
```

Apply it:

```bash
kubectl -n <CLUSTER-NAMESPACE> apply -f cluster.yaml
```

If the `cnpg-pull-secret` does not exist under operator namespace, or the secrets contains
different credentials, you need to create a pull secret in the cluster namespace and referenced
in the cluster manifest as well.

```bash
kubectl create secret docker-registry registry-pullsecret \
  --namespace <CLUSTER-NAMESPACE> \
  --docker-server=docker.enterprisedb.com \
  --docker-username=k8s \
  --docker-password=$EDB_SUBSCRIPTION_TOKEN
```

Reference the `registry-pullsecret` in the cluster manifest as shown below (the `epas-minimal-ubi9`
`ClusterImageCatalog` must already exist, as described above):

```yaml
kind: Cluster
metadata:
  name: cluster-epas
spec:
  instances: 1
  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ClusterImageCatalog
    name: epas-minimal-ubi9
    major: 18
  imagePullSecrets:
    - name: registry-pullsecret
  storage:
    size: 1Gi
  walStorage:
    size: 1Gi
  plugins:
    - name: cnpg.enterprisedb.io
      parameters:
        epas: "true"
        audit: "true"

```

## Customization

### Watched Namespaces

By default the plugin serves the clusters of every namespace. If the CloudNativePG operator is
[configured to watch specific namespaces](https://cloudnative-pg.io/docs/1.31/operator_conf) (`WATCH_NAMESPACE`), give
the plugin the same list. The plugin does not read the operator's configuration, so the two must be set separately.

`WATCH_NAMESPACE` is a comma-separated list of namespaces. How you set it depends on how the plugin is installed:

- **Helm chart**: set `config.data.WATCH_NAMESPACE`, the same key as in the chart of CloudNativePG, for example
  `--set-string config.data.WATCH_NAMESPACE='team-a\,team-b'`. The chart writes it to the plugin's ConfigMap, and a
  change restarts the plugin.
- **Manifests**: set `WATCH_NAMESPACE` in the `edb-plugin-for-cnpg` ConfigMap in the plugin's namespace, then restart
  the plugin.
- **OLM**: nothing to set. The plugin takes the namespaces from the target namespaces of the OperatorGroup in its
  namespace, as the CloudNativePG operator does.

### Sidecar Image

The plugin adds a sidecar container to every Postgres pod of a cluster that uses it. By default the sidecar runs the
same image as the plugin, `plugin.image.repository:tag`, so with a copy of the plugin image in your own registry you
only set `plugin.image`.

To use another image, set `SIDECAR_IMAGE` in the `edb-plugin-for-cnpg` ConfigMap of the plugin namespace, then restart
the plugin. It applies to every cluster and can not be set in a `Cluster`. With the Helm chart, set
`config.data.SIDECAR_IMAGE`, as `helm upgrade` overwrites the ConfigMap. With the manifests:

```bash
kubectl patch configmap -n cnpg-system edb-plugin-for-cnpg --type merge \
  -p '{"data":{"SIDECAR_IMAGE":"localhost:5000/k8s/edb-plugin-for-cnpg:<tag>"}}'
kubectl rollout restart deployment -n cnpg-system edb-plugin-for-cnpg
```

Running Postgres pods get the new sidecar when CloudNativePG next rolls them out.

The sidecar is pulled with the credentials of the Postgres pod. When they do not cover the registry of the sidecar,
add them to `spec.imagePullSecrets` of the `Cluster`, as for the Postgres image.

## Configuration Reference

The following sections document all configurable Helm values.

### Global Configuration

| Parameter                 | Type   | Default               | Description                                          |
| ------------------------- | ------ | --------------------- | ---------------------------------------------------- |
| `nameOverride`            | string | `edb-plugin-for-cnpg` | Overrides the name of the Helm chart                 |
| `fullnameOverride`        | string | `""`                  | Overrides the fully qualified name of the Helm chart |
| `kubernetesClusterDomain` | string | `cluster.local`       | DNS domain of the Kubernetes cluster                 |

### Operator Deployment

| Parameter                                       | Type   | Default                                                                                                                 | Description                                                   |
| ----------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `operator.args`                                 | array  | See [values.yaml](https://github.com/EnterpriseDB/edb-plugin-for-cnpg/blob/main/charts/edb-plugin-for-cnpg/values.yaml) | Command line arguments for the operator container             |
| `operator.extraArgs`                            | array  | `[]`                                                                                                                    | Additional command line arguments for the operator container  |
| `operator.resources.limits.cpu`                 | string | `500m`                                                                                                                  | CPU limit for the operator container                          |
| `operator.resources.limits.memory`              | string | `128Mi`                                                                                                                 | Memory limit for the operator container                       |
| `operator.resources.limits.ephemeral-storage`   | string | `500Mi`                                                                                                                 | Ephemeral storage limit for the operator container            |
| `operator.resources.requests.cpu`               | string | `10m`                                                                                                                   | CPU request for the operator container                        |
| `operator.resources.requests.memory`            | string | `64Mi`                                                                                                                  | Memory request for the operator container                     |
| `operator.resources.requests.ephemeral-storage` | string | `500Mi`                                                                                                                 | Ephemeral storage request for the operator container          |
| `operator.replicas`                             | int    | `1`                                                                                                                     | Number of operator replicas (set to 3+ for high availability) |
| `operator.podSecurityContext`                   | object | See [values.yaml](https://github.com/EnterpriseDB/edb-plugin-for-cnpg/blob/main/charts/edb-plugin-for-cnpg/values.yaml) | Security context for the operator pod                         |
| `operator.containerSecurityContext`             | object | See [values.yaml](https://github.com/EnterpriseDB/edb-plugin-for-cnpg/blob/main/charts/edb-plugin-for-cnpg/values.yaml) | Security context for the operator container                   |
| `operator.nodeSelector`                         | object | `{}`                                                                                                                    | Node selector for operator pod scheduling                     |
| `operator.tolerations`                          | array  | `[]`                                                                                                                    | Tolerations for operator pod scheduling                       |
| `operator.affinity`                             | object | `{}`                                                                                                                    | Affinity rules for operator pod scheduling                    |

### Plugin Configuration

| Parameter                     | Type   | Default                                           | Description                                                                                                                                 |
| ----------------------------- | ------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `plugin.serverSecret`         | string | `edb-plugin-for-cnpg-server-tls`                  | Name of the secret containing the server TLS certificate                                                                                    |
| `plugin.clientSecret`         | string | `edb-plugin-for-cnpg-client-tls`                  | Name of the secret containing the client TLS certificate                                                                                    |
| `plugin.serverPort`           | int    | `9090`                                            | Port the plugin server listens on                                                                                                           |
| `plugin.image.repository`     | string | `docker.enterprisedb.com/k8s/edb-plugin-for-cnpg` | Plugin container image repository                                                                                                           |
| `plugin.image.tag`            | string | `""`                                              | Plugin container image tag, defaults to the chart `appVersion`                                                                              |
| `plugin.image.pullPolicy`     | string | `Always`                                          | Image pull policy (IfNotPresent, Always, Never)                                                                                             |
| `plugin.image.pullSecretName` | string | `cnpg-pull-secret`                                | Name of the image pull secret used by the plugin and migrator pods. Defaults to the default pull secret name of the CloudNativePG operator. |

### Plugin ConfigMap

| Parameter       | Type   | Default               | Description                                                                                                                                       |
| --------------- | ------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.create` | bool   | `true`                | Create the ConfigMap of the plugin. When `false`, `config.data` is ignored and the plugin reads the ConfigMap named `config.name`, when it exists |
| `config.name`   | string | `edb-plugin-for-cnpg` | Name of the ConfigMap                                                                                                                             |
| `config.data`   | object | `{}`                  | Content of the ConfigMap: `WATCH_NAMESPACE`, `SIDECAR_IMAGE`, `EXTERNAL_BACKUP_ADDON_CONFIGURATION`                                               |

### Service Configuration

| Parameter      | Type   | Default     | Description                                                 |
| -------------- | ------ | ----------- | ----------------------------------------------------------- |
| `service.type` | string | `ClusterIP` | Kubernetes service type (ClusterIP, NodePort, LoadBalancer) |

### Cert-Manager Integration

| Parameter                              | Type   | Default         | Description                                                    |
| -------------------------------------- | ------ | --------------- | -------------------------------------------------------------- |
| `certManager.enable`                   | bool   | `true`          | Enable cert-manager integration for automatic TLS certificates |
| `certManager.createPluginCertificates` | bool   | `true`          | Create plugin TLS certificates using cert-manager              |
| `certManager.duration`                 | string | `2160h`         | Certificate validity duration (90 days)                        |
| `certManager.renewBefore`              | string | `360h`          | Renew certificates this long before expiration (15 days)       |
| `certManager.clusterDomain`            | string | `cluster.local` | DNS domain used for certificate DNS names                      |

**Note**: If cert-manager is disabled, you must manually create the TLS secrets specified in `plugin.serverSecret` and `plugin.clientSecret`.

### Service Account

| Parameter                    | Type   | Default | Description                                                      |
| ---------------------------- | ------ | ------- | ---------------------------------------------------------------- |
| `serviceAccount.create`      | bool   | `true`  | Create a service account for the plugin                          |
| `serviceAccount.automount`   | bool   | `true`  | Automount the service account token                              |
| `serviceAccount.name`        | string | `""`    | Name of the service account (generated from chart name if empty) |
| `serviceAccount.annotations` | object | `{}`    | Annotations to add to the service account                        |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
