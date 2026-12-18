---
title: Red Hat OpenShift
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/openshift/
lastModified: 2026-12-16T05:35:39Z
---

# Red Hat OpenShift

This page covers installing the EDB Postgres® AI Plugin for CloudNativePG™ (the EDB Plugin) on Red Hat OpenShift
Container Platform (OCP) with the Operator Lifecycle Manager (OLM), from the OpenShift web console or with the `oc`
command-line interface.

If you install with Helm instead, see the [installation guide](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/).

## Before you begin

You need:

- An OpenShift cluster with version 4.20 or later, and an account with `cluster-admin` permissions.
  Installing an operator with OLM, and creating the `Subscription` that does it, require them.
- The [CloudNativePG](https://cloudnative-pg.io/) operator, version 1.31 or later. The EDB Plugin declares it as an OLM
  dependency, so when it is not installed OLM installs it from the catalogs of the cluster together with the plugin,
  see [Installing the plugin](#installing-the-plugin).
- Credentials of the EDB container registry, for the pull secret described in
  [Create the pull secret](#create-the-pull-secret). You need a valid EDB subscription and your
  [EDB repository token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/).
- [cert-manager](https://cert-manager.io/) to create the TLS certificates, or your own certificates as secrets, see
  [Create the TLS certificates](#create-the-tls-certificates). On OpenShift, cert-manager is available as the
  **cert-manager Operator for Red Hat OpenShift**.
- The `oc` command-line interface, for the steps that use it. The web console shows how to download it from the
  question mark at its top right corner, see
  [Getting started with the OpenShift CLI](https://docs.redhat.com/en/documentation/openshift_container_platform/latest/html/cli_tools/openshift-cli-oc).
- **Entitlement** - The right to access the software, as defined by the
  [EDB End User License Agreement](https://www.enterprisedb.com/legal/EDB-Eula), which is included in every
  container image.

## Install modes and namespace

The EDB Plugin supports both `All namespaces` and `A specific namespace` install modes, keep the edb plugin install mode aligning with the install mode of the CloudNativePG operator. The plugin **must** be installed in the same namespace as the CloudNativePG operator, as the operator finds the plugin through its Service in its own namespace.

The steps below assume the CloudNativePG operator runs in the `openshift-operators` namespace. If your CloudNativePG operator runs in another namespace, use it instead of `openshift-operators`.

## How the installation works

The installation has the following steps, in this order:

1. [Create the pull secret](#create-the-pull-secret) in the namespace of the operator.
2. [Install the plugin](#installing-the-plugin), from the web console or with `oc`.
3. [Create the TLS certificates](#create-the-tls-certificates) that the plugin and CloudNativePG use to talk to each
   other.
4. [Create a cluster](#create-a-cluster) that uses the plugin.

Only the pull secret has to exist before the installation. The plugin reads its certificates on each TLS handshake,
so the TLS secrets can be created after the installation and the plugin needs no restart.

## Create the pull secret

The plugin pulls its images, and the sidecar images from the EDB container registry with the credentials of
the `cnpg-pull-secret` secret of the CloudNativePG operator namespace.

Create it with the repository token of your EDB account:

```bash
oc create secret docker-registry cnpg-pull-secret \
  -n openshift-operators \
  --docker-server=docker.enterprisedb.com \
  --docker-username=k8s \
  --docker-password="$EDB_SUBSCRIPTION_TOKEN"
```

To check that the credentials are valid, log in to the registry with the same token:

```bash
echo "$EDB_SUBSCRIPTION_TOKEN" | docker login docker.enterprisedb.com -u k8s --password-stdin
```

If the secret exists but its credentials are invalid or have expired, delete it and create it again before you install
or upgrade the plugin, or the images fail to pull.

## Installing the plugin

### Installation from the web console

1. In the web console, go to **Ecosystem → Software Catalog** and type `EDB Postgres® AI Plugin for CloudNativePG` in the
   **Filter by keyword** box.

   ![...](https://media.githubusercontent.com/media/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/edb_plugin_for_cnpg/0/images/image.png)

2. Select the **EDB Postgres® AI Plugin for CloudNativePG™** operator, read its information, and select **Install**.
   Its description summarizes the requirements, the pull secret, and the TLS certificates.

3. On the installation page, choose:
   - the **update channel**. To list the channels the catalog offers, see
     [Check the package in the catalog](#check-the-package-in-the-catalog);
   - the **installation mode**: keep it aligned with the install mode of the CloudNativePG operator;
   - the **installed namespace**: keep it aligned with the namespace of the CloudNativePG operator;
   - the **update approval**: **Automatic** upgrades the running operator when a new version is available,
     **Manual** waits for you to approve the upgrade in the **Installed Operators** page.

4. Select **Install**, and wait until the status of the operator in **Ecosystem → Installed Operators** is
   **Succeeded**.

When CloudNativePG is not installed, OLM installs it as well, because the plugin depends on it, in the namespace of
the plugin. Check the **Installed Operators** page for both operators.

### Installation with the `oc` CLI

#### Check the package in the catalog

Check that the plugin is available from the catalogs of the cluster, and read its catalog source, its channels and
its install modes:

```bash
oc get packagemanifests -n openshift-marketplace edb-plugin-for-cnpg
oc describe packagemanifests -n openshift-marketplace edb-plugin-for-cnpg
```

In the output of the second command, `Catalog Source` is the value of `spec.source` of the `Subscription` below,
`Catalog Source Namespace` the value of `spec.sourceNamespace`, and the `Default Channels` section of the second command
lists the values of `spec.channel`.

#### Create the subscription

OpenShift has a default `OperatorGroup` called `global-operators` in the `openshift-operators` namespace, which
makes the operators installed in it available in all namespaces, the install mode used in this example. Do not
create another `OperatorGroup` in that namespace: you only create a `Subscription`.

Save the following manifest as `subscription.yaml`. Set `channel` and `source` to the values you found in the
previous step:

```yaml
apiVersion: operators.coreos.com/v1alpha1
kind: Subscription
metadata:
  name: edb-plugin-for-cnpg
  namespace: openshift-operators
spec:
  channel: stable
  name: edb-plugin-for-cnpg
  source: certified-operators
  sourceNamespace: openshift-marketplace
```

Apply it:

```bash
oc apply -f subscription.yaml
```

By default OLM approves the upgrades. To approve them yourself, add `installPlanApproval: Manual` to `spec` and
approve each `InstallPlan` that OLM creates. When another `Subscription` of the namespace, such as the one of
CloudNativePG, is `Manual`, the `InstallPlan` of the plugin also waits for approval, and approving it can upgrade
CloudNativePG too.

When CloudNativePG is not installed, OLM installs it with the plugin, because the plugin depends on it, in the
namespace of the `Subscription`.

### Verify the installation

Check that the `ClusterServiceVersion` of the plugin succeeded, and that its deployment is available:

```bash
oc get csv -n openshift-operators
oc get deployment edb-plugin-for-cnpg -n openshift-operators
```

The `PHASE` of the `ClusterServiceVersion`, `edb-plugin-for-cnpg.v<version>`, must be `Succeeded`. If it does not
reach `Succeeded`, check the events and the logs of the pods of the plugin in **Workloads → Pods**, or with
`oc get pods -n openshift-operators`, and check that `cnpg-pull-secret` exists in the namespace and holds valid
credentials.

## Create the TLS certificates

The plugin and the CloudNativePG operator communicate over mutual TLS. Create these secrets in the namespace of the
operator, `openshift-operators`:

- `edb-plugin-for-cnpg-server-tls`: the server certificate, valid for the `edb-plugin-for-cnpg` DNS name;
- `edb-plugin-for-cnpg-client-tls`: the client certificate that the CloudNativePG operator uses.

The plugin starts to serve requests as soon as both secrets exist, with no restart.

An OLM bundle cannot ship cert-manager resources, so unlike with the Helm chart you create the certificates
yourself. The recommended way, which also renews them, is cert-manager. Install the **cert-manager Operator for Red
Hat OpenShift** from OperatorHub if it is not installed yet. The example below uses a self-signed issuer. Save it as
`tls_certificate.yaml`:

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
oc apply -n openshift-operators -f tls_certificate.yaml
```

Check that cert-manager issued both certificates:

```bash
oc get certificate -n openshift-operators
```

If you prefer to manage the certificates yourself, create the two secrets with the same names. They must have the type
`kubernetes.io/tls` with the keys `tls.crt` and `tls.key`, and the server certificate must be valid for the
`edb-plugin-for-cnpg` DNS name. The operator trusts the `tls.crt` of the server secret as its root, so the certificate
has to be self-signed or be its own CA.

## Create a cluster

Create the cluster in a namespace that the operator watches. With the All namespaces install mode that is any project,
and we recommend one other than the operator's. With A specific namespace, it is the namespace you selected at install
time. To use the plugin, reference it in the
`plugins` section of the `Cluster`.

**Note**: The `imageCatalogRef` section specifies the `ClusterImageCatalog` of EDB Enterprise Postgres (Oracle Compatible) (EPAS)
to use for the cluster.
You need to create the `epas-minimal-ubi9` `ClusterImageCatalog` in your Kubernetes cluster before creating the
CloudNativePG cluster.
See [Image Catalogs](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#image-catalogs), which also explains how to use a catalog in a namespace.
The images are pulled with the `cnpg-pull-secret` of the operator namespace, as described in
[Create Cluster](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#create-cluster).

```bash
kubectl apply -f https://get.enterprisedb.io/image-catalogs/epas-minimal-ubi9.yaml
```

Save the following manifest as `cluster.yaml`:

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
oc apply -n <CLUSTER-NAMESPACE> -f cluster.yaml
```

The plugin adds a sidecar container to every Postgres pod. The sidecar and the EDB Postgres images are in the same
private registry. The content of `cnpg-pull-secret` of the operator namespace is used to create a pull secret in the
cluster namespace, so you do not need to define one. If the secret does not exist in the operator namespace, or holds
different credentials, create a pull secret in the cluster namespace and reference it from the `Cluster`, as in the
[installation guide](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#create-cluster).

To use the other capabilities of the plugin, see [TDE](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/tde/), [EPAS](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/epas/) and
[backup add-ons](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/backup-addons/).

## Uninstall

To uninstall the plugin, delete its `Subscription` and its `ClusterServiceVersion`:

```bash
oc delete subscription edb-plugin-for-cnpg -n openshift-operators
oc delete csv -n openshift-operators -l operators.coreos.com/edb-plugin-for-cnpg.openshift-operators
```

From the web console, go to **Ecosystem → Installed Operators**, open the actions menu of the plugin and select
**Uninstall Operator**.

Uninstalling the plugin does not delete the TLS secrets and the `cnpg-pull-secret` secret. Delete them if you do not
need them anymore. Remove the `plugins` section from every `Cluster` that uses the plugin before you uninstall it.

!!!warning
Do not remove the `plugins` section from a `Cluster` that uses TDE. The plugin provides the key unwrap command of its
instances, which cannot start without it.
!!!

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
