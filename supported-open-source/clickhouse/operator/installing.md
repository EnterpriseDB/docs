---
title: Installing EDB Postgres AI for ClickHouse® on Kubernetes
description: Install, upgrade, and uninstall the Kubernetes operator.
product: EDB Postgres AI for ClickHouse® Kubernetes Operator
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/installing/
lastModified: 2026-12-07T17:08:06Z
---

# Installing EDB Postgres AI for ClickHouse® on Kubernetes

Install the Kubernetes operator on your cluster with Helm. After you install it, you can [create a ClickHouse® cluster](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/).

The steps on this page are:

1. Create an image pull secret so Kubernetes can pull EDB container images.
2. Install the operator with the Helm chart.

## Prerequisites

- A running Kubernetes cluster (1.26 or later)
- `kubectl` configured to talk to your cluster
- [Helm](https://helm.sh/) 3.8 or later
- An EDB subscription token, available from the [EDB customer portal](https://www.enterprisedb.com/accounts/login). You'll use this both in the Helm chart repo URL and as the Docker password when Kubernetes pulls images.

## Creating the image pull secret

Kubernetes needs credentials to pull EDB container images from `docker.enterprisedb.com`. Create a `docker-registry` secret in the namespace you'll install the operator into:

```bash
export EDB_SUBSCRIPTION_TOKEN=<your-token>
kubectl create namespace clickhouse
kubectl create secret docker-registry cs-pull \
  --namespace=clickhouse \
  --docker-server=docker.enterprisedb.com \
  --docker-username=clickhouse \
  --docker-password="$EDB_SUBSCRIPTION_TOKEN"
```

You'll reference `cs-pull` in the Helm install so the operator pod can pull its own images, and in every `ClickHouseInstallation` so the ClickHouse pods can pull `altinity-clickhouse-server`.

> **Note**
>
> The username must match the repository you're pulling from. Docker stores credentials keyed by registry with no distinction between repositories, so each login overwrites the previous one. If you need to pull images from a different repository on `docker.enterprisedb.com`, log in again with the appropriate username.

## Installing the operator

1. Add the EDB Helm repository:

   ```bash
   helm repo add edb \
     "https://dl.cloudsmith.io/$EDB_SUBSCRIPTION_TOKEN/enterprisedb/clickhouse/helm/charts/"
   helm repo update edb
   ```

2. Install the chart:

   ```bash
   helm upgrade --install clickhouse-operator \
     edb/edb-clickhouse-operator-chart \
     --version 0.27.4+6edb1 \
     --namespace clickhouse \
     --set 'imagePullSecrets[0].name=cs-pull'
   ```

3. Verify the operator is running:

   ```bash
   kubectl get pods -n clickhouse
   ```

   The operator pod reports `2/2 Ready` within about 30 seconds — the two containers are the operator and the metrics-exporter sidecar.

4. Confirm the CRDs registered:

   ```bash
   kubectl get crds | grep clickhouse
   ```

   All four CRDs listed above appear in the output.

## Next steps

- [Create a ClickHouse cluster](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/)
- [Connect to ClickHouse and run your first queries](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/getting_started/)

## Upgrading

Check [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/) for the combination of `altinity-clickhouse-server` and operator versions validated together before you upgrade either.

1. Update the Helm repository and upgrade the release to the target operator version:

   ```bash
   helm repo update edb
   helm upgrade clickhouse-operator \
     edb/edb-clickhouse-operator-chart \
     --version <new-operator-version> \
     --namespace clickhouse \
     --set 'imagePullSecrets[0].name=cs-pull'
   ```

   Replace `<new-operator-version>` with the target version from [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/). `helm upgrade` updates the operator Deployment and its CRDs in place, without touching existing `ClickHouseInstallation` resources.

2. Confirm the operator pod restarted on the new version:

   ```bash
   kubectl rollout status deployment/clickhouse-operator -n clickhouse
   ```

Upgrading the operator doesn't upgrade the ClickHouse server pods it manages. To upgrade the pods:

1. Pull the new `altinity-clickhouse-server` image to confirm it's available before rolling it out to the cluster:

   ```bash
   docker pull docker.enterprisedb.com/clickhouse/altinity-clickhouse-server:<new-version>
   ```

   Replace `<new-version>` with the target version from [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/).

2. Edit the `image` field under `podTemplates` in your `ClickHouseInstallation` resource to the same tag, then reapply it:

   ```bash
   kubectl apply -f clickhouse-installation.yaml
   kubectl get chi -n clickhouse -w
   ```

The operator rolls the new image out to pods one at a time, respecting shard and replica placement, until `STATUS` shows `Completed` again.

## Uninstalling

```bash
kubectl delete chi my-clickhouse -n clickhouse        # operator deletes pods and services
helm uninstall clickhouse-operator -n clickhouse      # removes the operator Deployment; CRDs survive
kubectl delete secret cs-pull -n clickhouse           # optional
```

CRDs are intentionally not deleted by `helm uninstall`. Deleting CRDs deletes every dependent `ClickHouseInstallation`, including any in other namespaces. Remove them only if you have no other operator instances in the cluster:

```bash
kubectl delete crd \
  clickhouseinstallations.clickhouse.altinity.com \
  clickhouseinstallationtemplates.clickhouse.altinity.com \
  clickhouseoperatorconfigurations.clickhouse.altinity.com \
  clickhousekeeperinstallations.clickhouse-keeper.altinity.com
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
