---
title: Installing and upgrading Analytics Accelerator
description: Step-by-step instructions to install and upgrade the PGAA extension.
product: EDB Postgres AI Analytics Accelerator
version: "1.12"
url: https://www.enterprisedb.com/docs/pgaa/latest/installing/
lastModified: 2026-12-23T14:04:12Z
---

# Installing and upgrading Analytics Accelerator

To use the Postgres Analytics Accelerator (PGAA), you must install the extension on your Postgres instance and enable the background worker for the query engine. See [Compatibility](https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/) for a full list of supported platforms.

> **Important**
>
> PGAA 1.12.0 requires Postgres 18.7 or later, 17.12 or later, or 16.16 or later. On earlier minor versions, `CREATE EXTENSION` fails with an `undefined symbol: heap_datum_check` error. See [Compatibility](https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/#postgres-compatibility).

You can install PGAA in either of these ways:

- [Using packages](#installing-with-packages): install the RPM or DEB package on your host.
- [Using container images](#installing-with-container-images): deploy PGAA on Kubernetes with the EDB Postgres® AI for CloudNativePG™ Cluster operator.

> **Note**
>
> If you are installing PGAA on a WarehousePG cluster, follow the [WarehousePG-specific installation instructions](https://www.enterprisedb.com/docs/pgaa/latest/whpg/installing/) instead, as the installation and configuration process differs from a standard Postgres deployment.

## Installing with packages

Install the PGAA extension from the EDB RPM or DEB packages, then add it to `shared_preload_libraries` and create the extension. For supported platforms, see [Compatibility](https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/#platform-compatibility).

### Prerequisites

- A [supported Postgres distribution and version](https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/#postgres-compatibility), installed and running on a [supported platform](https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/#platform-compatibility).
- `sudo` or root access on the host.
- An EDB subscription token. See [Get your token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/).

### Downloading and installing the package

Download the package from the EDB repository:

#### Debian/Ubuntu

```shell
export EDB_SUBSCRIPTION_TOKEN=<your-token>
export EDB_SUBSCRIPTION_PLAN=postgres_distributed
curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.deb.sh" | sudo -E bash
sudo apt-get install -y <postgres-distribution>-pgaa
```

#### CentOS/RHEL

```shell
export EDB_SUBSCRIPTION_TOKEN=<your-token>
export EDB_SUBSCRIPTION_PLAN=postgres_distributed
curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
sudo dnf install -y <postgres-distribution>-pgaa
```

Where

- `$EDB_SUBSCRIPTION_TOKEN` is the token you received when you registered for the EDB subscription.
- `$EDB_SUBSCRIPTION_PLAN` is `postgres_distributed`, the repository that hosts the PGAA packages for EDB Postgres Advanced Server (EPAS), EDB Postgres Extended (PGE), and [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD). PGAA for WarehousePG is in the `analytics` repository. See [Installing PGAA on WarehousePG](https://www.enterprisedb.com/docs/pgaa/latest/whpg/installing/).
- `<postgres-distribution>` is the package name prefix for your distribution and version, for example `postgresql-16` (community Postgres), `edb-as16` (EDB Postgres Advanced Server), or `edb-postgresextended-16` (EDB Postgres Extended).

### Enabling the extension

To initialize PGAA, you must update your `postgresql.conf` file. Adding `pgaa` to `shared_preload_libraries` allows Postgres to manage the life cycle of the Seafowl query engine as a background worker.

1. Edit `postgresql.conf` and append PGAA and PGFS to the list of shared libraries using a comma separator:

   ```ini
   shared_preload_libraries = '<other_libraries>,pgaa,pgfs'
   pgaa.autostart_seafowl = on
   ```

2. Restart your Postgres service to load the new library.

3. Log in to your Postgres instance. Depending on whether you are working on a new installation or an update, run the appropriate command:

   - For new installations:

     ```sql
     CREATE EXTENSION IF NOT EXISTS pgaa CASCADE;
     ```

     Using `CASCADE` ensures that required dependencies, such as the Postgres File System (`PGFS`), are automatically installed.

   - For upgrading an existing installation:

     ```sql
     ALTER EXTENSION pgaa UPDATE;
     ```

### Verifying the installation

Confirm that the extension is active using the `\dx` meta-command or by calling the version function:

```sql
SELECT pgaa.pgaa_version();
```

Once installed, you can [configure a storage location](https://www.enterprisedb.com/docs/pgaa/latest/read_no_catalog/#creating-a-storage-location) to grant PGAA access to your data lake, or integrate Postgres [with an Iceberg catalog](https://www.enterprisedb.com/docs/pgaa/latest/catalog/).

## Installing with container images

Deploy PGAA on Kubernetes by adding the PGAA container images to a Postgres cluster managed by the [EDB Postgres® AI for CloudNativePG™ Cluster](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/) operator. The images are extension images, so they don't contain Postgres. The operator mounts them into your Postgres pods as [image volume extensions](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/imagevolume_extensions/). Each image contains only the extension files, and the PGAA image also includes the Seafowl query engine binary.

To install PGAA, you need the PGAA image and the image for the [Postgres File System (PGFS)](https://www.enterprisedb.com/docs/pg_extensions/pgfs/) extension, which PGAA requires. The images are in the `k8s` repository of the EDB container registry, `docker.enterprisedb.com/k8s`. Access depends on your EDB subscription. For supported platforms, see [Compatibility](https://www.enterprisedb.com/docs/pgaa/latest/overview/compatibility/#container-image-compatibility).

> **Note**
>
> PGAA container images work only with the EDB Postgres® AI for CloudNativePG™ Cluster operator on Kubernetes, not as standalone containers. To install PGAA on a standalone Postgres instance, see [Installing with packages](#installing-with-packages).

### Prerequisites

- A Kubernetes cluster, version 1.35 or later, with a container runtime that supports image volumes (`containerd` 2.1.0 or later, or `CRI-O` 1.31 or later). On Kubernetes 1.33 and 1.34, enable the `ImageVolume` feature gate. See [Image volume extensions](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/imagevolume_extensions/#requirements).
- The EDB Postgres AI for CloudNativePG Cluster operator, installed. See [Installation and upgrades](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/installation_upgrade/).
- An EDB subscription token. See [Get your token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/).

### Deploying PGAA

1. Create a pull secret for the EDB container registry in the namespace where you'll create the cluster:

   ```shell
   export EDB_SUBSCRIPTION_TOKEN=<your-token>
   kubectl create secret docker-registry edb-pull-secret \
     --docker-server=docker.enterprisedb.com \
     --docker-username=k8s \
     --docker-password="$EDB_SUBSCRIPTION_TOKEN"
   ```

2. List the available tags for the PGAA and PGFS images that match your Postgres distribution:

   ```shell
   curl -s -u "k8s:$EDB_SUBSCRIPTION_TOKEN" \
     https://docker.enterprisedb.com/v2/k8s/<image-name>/tags/list | jq
   ```

   Where `<image-name>` is one of:

   | Postgres distribution        | PGAA image  | PGFS image  |
   | :--------------------------- | :---------- | :---------- |
   | PostgreSQL (PG)              | `pgaa-pg`   | `pgfs-pg`   |
   | EDB Postgres Extended        | `pgaa-pge`  | `pgfs-pge`  |
   | EDB Postgres Advanced Server | `pgaa-epas` | `pgfs-epas` |

   The PGAA image, the PGFS image, and the Postgres image must all be for the same Postgres distribution and major version.

   PGAA tags have the format `<pgaa-version>-<build-timestamp>-<postgres-major-version>-el-<el-version>`, for example `1.12.0-202611180655-18-el-9`. PGFS tags use the same format with the PGFS version. Choose tags with the same Postgres major version and EL version as your Postgres image.

3. Add the PGAA and PGFS images as extensions to a `Cluster` resource, and preload both libraries. If you already have a cluster, add the `imagePullSecrets`, [`shared_preload_libraries`](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/postgresql_conf/#shared-preload-libraries), [`parameters`](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/postgresql_conf/), and [`extensions`](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/imagevolume_extensions/#adding-an-extension-to-a-postgres-cluster) settings from the following example to its spec, keeping any values you already have. Otherwise, create a new cluster that uses a minimal Postgres image. For example, to create a cluster with community PostgreSQL 18:

   ```yaml
   apiVersion: postgresql.k8s.enterprisedb.io/v1
   kind: Cluster
   metadata:
     name: pgaa-example
   spec:
     instances: 1
     imageName: docker.enterprisedb.com/k8s/postgresql:18.7-minimal-ubi9
     imagePullSecrets:
       - name: edb-pull-secret
     storage:
       size: 1Gi
     postgresql:
       shared_preload_libraries:
         - pgaa
         - pgfs
       parameters:
         pgaa.autostart_seafowl: "on"
         pgaa.autostart_seafowl_path: /extensions/pgaa/bin/seafowl
       extensions:
         - name: pgaa
           image:
             reference: docker.enterprisedb.com/k8s/pgaa-pg:<pgaa-tag>
         - name: pgfs
           image:
             reference: docker.enterprisedb.com/k8s/pgfs-pg:<pgfs-tag>
   ```

   Where:

   - `<pgaa-tag>` is the tag of the PGAA image you chose in the previous step.
   - `<pgfs-tag>` is the tag of the PGFS image you chose in the previous step.

   The example uses community PostgreSQL, so `pgaa-pg`, `pgfs-pg`, and the `postgresql` Postgres image are the values for that distribution. For EDB Postgres Extended or EDB Postgres Advanced Server, replace them with the matching image names from the table in the previous step and a Postgres image of the same distribution.

   The operator mounts each extension at `/extensions/<name>`. You must set the `pgaa.autostart_seafowl_path` parameter, which points PGAA to the Seafowl binary in the PGAA image. The binary isn't on the `PATH`, so without this parameter PGAA can't find it and the query engine doesn't start.

   When you add extensions to a running cluster, the operator performs a rolling update of its pods.

4. Apply the manifest and wait for the pods to be ready:

   ```shell
   kubectl apply -f pgaa-example.yaml
   kubectl get pods -w
   ```

5. When the pod status is `Running`, create the extension in your database. Using `CASCADE` ensures that PGFS is installed too:

   ```shell
   kubectl exec -it pgaa-example-1 -c postgres -- psql -c "CREATE EXTENSION IF NOT EXISTS pgaa CASCADE;"
   ```

### Verifying the deployment

Confirm that the extension is active by calling the version function:

```shell
kubectl exec -it pgaa-example-1 -c postgres -- psql -c "SELECT pgaa.pgaa_version();"
```

Once installed, you can [configure a storage location](https://www.enterprisedb.com/docs/pgaa/latest/read_no_catalog/#creating-a-storage-location) to grant PGAA access to your data lake, or integrate Postgres [with an Iceberg catalog](https://www.enterprisedb.com/docs/pgaa/latest/catalog/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
