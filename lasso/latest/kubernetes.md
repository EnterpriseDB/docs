---
title: Running Lasso on Kubernetes
description: Install Lasso in a Kubernetes cluster with the edb-lasso Helm chart, enroll database clusters, and request scans.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/kubernetes/
lastModified: 2026-12-17T13:19:36+01:00
---

# Running Lasso on Kubernetes

Install Lasso in a Kubernetes cluster as a read-only pod, using the `edb-lasso` Helm chart. Lasso
supports database clusters managed by CloudNativePG, [EDB Postgres AI for CloudNativePG Cluster
(PG4K)](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/), or [EDB Postgres AI for CloudNativePG Global Cluster
(PGD4K)](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/), including on Hybrid Manager (HM). It scans on request,
can monitor continuously, and sends what it collects to Systems Insights. EDB publishes the chart and
the image, `docker.enterprisedb.com/pgai-platform/lasso5`, to the `pgai-platform` repository. To
run Lasso on a server or virtual machine instead, see [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/).

You don't write a configuration file. The chart generates it from its values, as described in
[Scope and credentials](#scope-and-credentials). For every value, see
[Helm chart values](https://www.enterprisedb.com/docs/lasso/latest/reference/helm-chart-values/).

## How it works

Lasso runs as a single read-only pod in your Kubernetes cluster. It collects from the database
clusters you enroll and sends the result to Systems Insights.

![Lasso in a Kubernetes cluster](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/lasso/5/images/kubernetes-how-it-works.svg)

- One pod, `lasso` in the `lasso-system` namespace, runs ScanRequests one at a time and, with monitoring on,
  collects on a schedule.
- Lasso collects only what you name, which is the named database clusters, their Kubernetes
  objects, nodes, and operators.
- Lasso is read-only. It reads Kubernetes through the API, and it reads databases as a `lasso` role
  in `pg_monitor`, over TLS. On CloudNativePG and PG4K, the role is also a
  member of the operator's metrics exporter role, and on PGD4K it's also in `bdr_monitor`.
- Enrollment gives Lasso a database login per cluster, using your access. Without it, Lasso
  collects only the cluster's Kubernetes objects.
- Results go to Systems Insights with your company ID, or are kept for download where there's no
  internet access.

## Requirements

- Every Kubernetes version that's still supported. See
  [Platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility#pgk8s).
- Every supported version of PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended,
  CloudNativePG, PG4K, and PGD4K. See
  [Platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility) and
  [PGD4K supported versions](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/supported_versions/).
- Helm 3.14 or later, or you can
  [render the chart](#installing-in-air-gapped-environments-and-with-gitops).
- Cluster admin access for the install, because it creates a custom resource definition (CRD) and a
  ClusterRole. See [Permissions](#permissions) for enrolling and scanning.
- Your EDB subscription token, for the chart and image, and your company ID, from
  **Set up Lasso** in the **Collections** tab of [your company's page](https://systems-insights.enterprisedb.com/company/collections) in Systems Insights.
- `kubectl`, `helm`, and `openssl`, to make enrollment passwords.
- Network access from Lasso's pod to the Kubernetes API, to database pods on 5432, to operators'
  metrics on 8080, and to Systems Insights over HTTPS unless the cluster is air-gapped. The chart adds
  NetworkPolicies where namespaces restrict ingress. On Amazon Elastic Kubernetes Service (EKS),
  they apply only with the Amazon VPC CNI network policy agent on.

## Installing Lasso

Run the following commands to install Lasso. They add the EDB Helm repository, create the namespace
and Secrets, and install the chart:

```sh
export EDB_SUBSCRIPTION_TOKEN=<your EDB subscription token>
export COMPANY_ID=<your company ID>

helm repo add enterprisedb-edbpgai "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/pgai-platform/helm/charts/"
helm repo update

kubectl create namespace lasso-system
kubectl -n lasso-system create secret docker-registry edb-registry \
  --docker-server=docker.enterprisedb.com --docker-username=pgai-platform --docker-password="$EDB_SUBSCRIPTION_TOKEN"
kubectl -n lasso-system create secret generic lasso-company-id --from-literal=company-id="$COMPANY_ID"

helm install lasso enterprisedb-edbpgai/edb-lasso -n lasso-system \
  --set uploadUrl=https://systems-insights.enterprisedb.com \
  --set existingTokenSecret=lasso-company-id \
  --set 'imagePullSecrets={edb-registry}' \
  --set clusterName=<name shown in Systems Insights>

kubectl -n lasso-system rollout status deployment/lasso
kubectl -n lasso-system exec deploy/lasso -- lasso5 --version
```

Note the following about the `helm install` command:

- Use your own Secrets to keep tokens out of Helm values and Git. Alternatively, pass
  `--set companyId=... --set registryToken=...` and the chart creates Secrets named
  `lasso-token` and `lasso-registry`. Don't give your own Secrets those names.
- Set `tags: {env: prod}` to tag the Kubernetes cluster in Systems Insights. Lasso adds the `provider`,
  `distribution`, and `platform` tags itself. The `platform` tag can be `hybrid-manager`.

Next, [enroll the database clusters](#enrolling-a-database-cluster) to collect from, and
[request a scan](#requesting-scans) or
[turn on monitoring](#turning-on-continuous-monitoring).

## Enrolling a database cluster

Enroll each database cluster that Lasso collects from.

1. List the cluster in a values file and upgrade. With `passwordSecret: generate`, the chart also
   makes the password for Lasso's role, a Secret named `lasso-<cluster>` in the cluster's
   namespace, and keeps it on every upgrade. Save the following as `enroll.yaml`:

   ```yaml
   enroll:
     clusters:
       - name: shop-db
         namespace: shop
         passwordSecret: generate
         tags: {team: payments}
   ```

   The `name` is a Cluster, or a PGDGroup for PGD4K. The `namespace` is the Kubernetes namespace the
   cluster runs in. The optional `tags` are shown and filterable in
   Systems Insights. Then upgrade the release:

   ```sh
   helm upgrade lasso enterprisedb-edbpgai/edb-lasso -n lasso-system --reuse-values -f enroll.yaml
   ```

   Enroll a cluster once it's running, because the chart detects the operator and `DatabaseRole`
   support from the running cluster. Set `enroll.defaults.passwordSecret: generate` in `enroll.yaml` to apply `generate` to every
   cluster.

2. If you manage the Secret yourself, without `passwordSecret: generate`, create it, named
   `lasso-<cluster>`. Skip this step when the chart makes the Secret. With GitOps (`helm template`,
   Argo CD, Flux), leave `passwordSecret` out, because a render can't see the cluster and each
   render would make a new password. Until the Secret exists, the `lasso` role reports an error:

   ```sh
   kubectl -n shop create secret generic lasso-shop-db --type=kubernetes.io/basic-auth \
     --from-literal=username=lasso --from-literal=password="$(openssl rand -hex 24)"
   kubectl -n shop label secret lasso-shop-db cnpg.io/reload=true
   ```

   For PG4K and PGD4K, use the label `k8s.enterprisedb.io/reload=true` instead of
   `cnpg.io/reload=true`. To change the Secret, delete it and create it again.

3. Add the role to the cluster's manifest, only where the operator has no `DatabaseRole`. That
   condition applies to PGD4K, PG4K before 1.30, HM, and CloudNativePG without that API. As the install notes
   also show, its `passwordSecret` is the Secret from step 1 or 2, always named `lasso-<cluster>`,
   here `lasso-shop-db`:

   ```yaml
   - name: lasso
     login: true
     inRoles: [pg_monitor, cnpg_metrics_exporter]
     passwordSecret: { name: lasso-shop-db }
   ```

   For PG4K, use `cnp_metrics_exporter` instead of
   `cnpg_metrics_exporter`. For a Cluster, add the role under `spec.managed.roles`. For a PGDGroup,
   add it under `spec.cnp.managed.roles`, and set `inRoles` to `[pg_monitor, bdr_monitor]`.

   CloudNativePG 1.31 and later revokes `CONNECT` from `PUBLIC` on the databases it creates, and
   keeps it for the metrics exporter role. Without that membership, Lasso can't connect to those
   databases. Existing databases aren't affected.

The chart creates the following objects in the cluster's namespace:

| Object                                  | For                                                                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DatabaseRole` `lasso-<cluster>`        | The `lasso` login role, where the operator serves the `DatabaseRole` API.                                                                              |
| `ConfigMap` `lasso-<cluster>-tags`      | The cluster's tags.                                                                                                                                    |
| `Role`, `RoleBinding` `lasso-<cluster>` | Lets Lasso read only that Secret and those ConfigMaps.                                                                                                 |
| `NetworkPolicy` `lasso-<cluster>`       | Lasso may reach the instances on 5432. Only where the namespace already restricts ingress: a first policy would cut its pods off from everything else. |

The chart detects the operator and `DatabaseRole` support. To override the detection, set `operator`
to `cnpg`, `pg4k`, or `pgd`, and `role` to `databaseRole` or `manifest`.

Lasso requires TLS for database connections but doesn't verify the server's certificate.

You can set the following options per cluster:

- Set `auth: certificate` to have the operator issue Lasso a client certificate instead of a
  password. This option needs `DatabaseRole` and `hostssl all lasso all cert` in the Cluster's
  `spec.postgresql.pg_hba`.
- Teams that enroll their own clusters without cluster-wide rights use an enrollment-only release in
  their namespace, with a values file that lists their own clusters. Save the following as
  `billing-enroll.yaml`:

  ```yaml
  agent:
    enabled: false
  enroll:
    lassoNamespace: lasso-system
    clusters:
      - name: billing-db
        namespace: billing
  ```

  Set `lassoNamespace` if Lasso doesn't run in `lasso-system`. Then install the release:

  ```sh
  helm install lasso-enroll enterprisedb-edbpgai/edb-lasso -n billing -f billing-enroll.yaml
  ```

A replica cluster is a CloudNativePG cluster that replicates from another cluster. Replica
clusters take their roles from their source, so a role made for the replica is never created.
Enroll the source first, then the replica with `role: manifest` and no manifest change, and give the
replica's Secret `lasso-<replica>` the source's `lasso` password.

On HM, editing a database in the portal removes Lasso's role from its manifest. The role stays in
the database and collection continues, but password changes no longer apply. Add the role back after
changing it.

## Unenrolling a database cluster

Unenroll a database cluster when Lasso no longer needs to collect from it.

1. Remove the cluster from `enroll.clusters` in your values file, and from `monitor.clusters` if you
   set it, then run `helm upgrade`.
   - While the cluster is in `monitor.clusters`, Lasso still collects its Kubernetes objects.
   - If no enrolled clusters remain and monitoring is on, also set `monitor.enabled=false`, because
     monitoring needs a cluster.
2. Drop the role. With `DatabaseRole`, the operator drops it. In the manifest, set the role's
   `ensure: absent`, as in the following example, wait until it's dropped, then remove it:

   ```yaml
   - name: lasso
     ensure: absent
   ```

   On HM, if the portal already removed the role from the manifest, run `DROP ROLE lasso;` as a
   superuser.
3. Delete the password Secret, for example `kubectl -n shop delete secret lasso-shop-db`. With
   `passwordSecret: generate`, the upgrade already did.

## Requesting scans

Request a scan to run an ad hoc collection on demand. You create a `ScanRequest` in Lasso's
namespace, `lasso-system` by default. Lasso runs
ScanRequests one at a time, with or without [monitoring](#turning-on-continuous-monitoring). To let
someone start scans, bind them to the role that allows ScanRequests and nothing else:

```sh
kubectl -n lasso-system create rolebinding alice-scans --role=lasso-scan-requester --user=alice
```

Request a scan with the following command:

```sh
kubectl create -f - <<EOF
apiVersion: lasso.enterprisedb.com/v1alpha1
kind: ScanRequest
metadata:
  generateName: scan-
  namespace: lasso-system
spec:
  clusters:
    - shop/shop-db
  depth: deep
  output: upload
EOF
```

| Field           | Description                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.clusters` | Required. A list of the database clusters to scan, as `namespace/name` of Clusters or PGD groups.                                            |
| `spec.depth`    | `deep` (default, full catalogs) or `shallow`. See [Data collection depths](https://www.enterprisedb.com/docs/lasso/latest/data-collection/). |
| `spec.output`   | `upload` (default) sends the result to Systems Insights. `file` keeps it in Lasso, to [download](#downloading-a-scans-result).               |

Follow the request with the following command:

```sh
kubectl -n lasso-system get scanrequests
```

```output title="Output"
NAME         CLUSTERS           DEPTH   OUTPUT   PHASE       WARNINGS   AGE
scan-7qk2f   ["shop/shop-db"]   deep    upload   Succeeded   0          3m
```

The output above shows the `phase` and `warnings` fields. To see every status field, run
`kubectl -n lasso-system get scanrequest <name> -o yaml`. The status has the following fields:

- `phase` is `Pending`, `Running`, `Succeeded`, or `Failed`.
- `collectionId` is the ID that Systems Insights shows.
- `warnings` lists the parts Lasso couldn't collect. The log in Systems Insights says why.
- `message` says why the request failed, that it succeeded with warnings, or that a restart
  interrupted it.

To change or rerun a scan, create a new ScanRequest. Deleting old ScanRequests keeps what they
collected.

### Downloading a scan's result

With `spec.output: file`, Lasso keeps the result as a `.json.gz` file and serves it on its results port to
holders of the `lasso-result-reader` role. The port is `8081` by default, and you can change it with
the chart value [`results.port`](https://www.enterprisedb.com/docs/lasso/latest/reference/helm-chart-values/). After the request has succeeded, download the result through a
port-forward. If you changed `results.port`, use that port instead of `8081`:

```sh
result=$(kubectl -n lasso-system get scanrequest <name> -o jsonpath='{.status.result.name}')
kubectl -n lasso-system port-forward svc/lasso 8081:8081 >/dev/null & forward=$!
curl -fsS --retry 5 --retry-connrefused -o "$result" "http://127.0.0.1:8081/results/$result"
kill $forward
```

Upload the file from your company's page in Systems Insights, or read it locally. See
[Collection payload](https://www.enterprisedb.com/docs/lasso/latest/reference/payload/). Lasso keeps results for a week, set by [`results.retention`](https://www.enterprisedb.com/docs/lasso/latest/reference/helm-chart-values/)
with a default of `168h`, in the pod's temporary storage, so they're lost if the pod is replaced.
Download results promptly.

## Turning on continuous monitoring

Turn on monitoring with the following command:

```sh
helm upgrade lasso enterprisedb-edbpgai/edb-lasso -n lasso-system --reuse-values --set monitor.enabled=true
```

When monitoring is on, Lasso behaves as follows:

- Enrolled clusters get telemetry every minute and a deep scan every night. The cron schedules are
  [`monitor.schedule.telemetry` and `monitor.schedule.deep_scan`](https://www.enterprisedb.com/docs/lasso/latest/reference/helm-chart-values/), and each change restarts Lasso.
- A database that doesn't answer within [`concurrency.telemetryTimeout`](https://www.enterprisedb.com/docs/lasso/latest/reference/helm-chart-values/), 50s by default, is left out
  of that minute.
- To monitor only some clusters, another release's enrollments, or a cluster's Kubernetes objects
  without enrolling it, list them with `--set 'monitor.clusters={shop/shop-db}'`.

In Systems Insights, monitoring has the following effects:

- Pods and namespaces deleted from a monitored cluster are hidden, and their findings are closed.
- An enrolled cluster that's no longer found raises a High finding on its namespace.

## Scope and credentials

In Kubernetes, Lasso discovers what to collect from the cluster it runs in, rather than from listed
services. The chart writes its configuration, `environment.type: kubernetes`. The following keys are
what the chart's `clusterName`, `credentialsSecretPattern`, `tags`, and `monitor.clusters` settings
become. The `monitor.clusters` setting defaults to the clusters the release enrolls.

```yaml
environment:
  type: kubernetes
  config:
    cluster_name: prod-eu
    pg_credentials_secret_pattern: lasso-{cluster}
    clusters: [shop/shop-db, pgd/pgd-eu]
```

| Key                             | Description                                                                                                                                                                                                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cluster_name`                  | Shown as the cluster's name. The cluster's identity stays its `kube-system` namespace uid.                                                                                                                                                                                                                               |
| `clusters`                      | Database clusters to collect on the `schedule`, as `namespace/name` of CloudNativePG Clusters or PGD groups. Their namespaces, pods, and the nodes and volumes those pods use are collected. Required with a schedule; [ScanRequests](#requesting-scans) name their own clusters, so Lasso run only for them needs none. |
| `tags`                          | The cluster's tags, as for [any entity](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#adding-tags).                                                                                                                                                                                            |
| `pg_credentials_secret_pattern` | Name of the Secret holding a cluster's credentials, `{cluster}` replaced by its name.                                                                                                                                                                                                                                    |
| `operator_label_selector`       | Label selector finding the operator Deployments, replacing the defaults.                                                                                                                                                                                                                                                 |

With `clusters`, Lasso collects each named cluster's own Kubernetes objects, such as pods, volume
claims, services, poolers, backups, jobs, and events. For a PGD group, it also collects those of its
per-node clusters. Lasso also collects the nodes and persistent volumes the objects use, the
operators, and the databases of the clusters it has credentials for. Everything else in the cluster
is left out. The `--clusters` flag, or `LASSO_CLUSTERS`, overrides the setting for one run.

For each cluster, Lasso reads the Secret that the pattern names, in the cluster's namespace, then its
own. The Secret holds either a `username` and `password`, or a client certificate with `tls.crt` and
`tls.key`, which Lasso logs in with as its common name. Lasso also looks for the client certificate
as `<name>-client-cert`. Clusters without credentials are
collected at the Kubernetes level only, and listed as such in the cluster's `database_clusters`.

## Permissions

Lasso's service account is read-only and has the following permissions:

| Where                   | What                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cluster-wide            | get/list/watch namespaces, pods, nodes, services, endpoints, events, volumes and claims, storage classes, workloads, webhook configurations, cluster roles and bindings, and CNPG / PG4K / PGD resources; get/list `hybridcontrolplanes` in HM; get `nodes/proxy`, `pods/proxy` (pod usage from the kubelet, operator metrics) |
| `lasso-system`          | ScanRequests: read, update status                                                                                                                                                                                                                                                                                              |
| Each enrolled namespace | Its own Secret `lasso-<cluster>` (or `-client-cert`) and ConfigMaps                                                                                                                                                                                                                                                            |

Lasso reads no other Secrets and no pod logs, and it writes nothing.

The following operations need these permissions:

| Operation                | Required permissions                                                                                                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installing Lasso         | Cluster admin: it creates a CRD and a ClusterRole, and with `operatorNetworkPolicy: auto` lists Deployments cluster-wide and creates NetworkPolicies in operators' namespaces.                 |
| Enrolling a cluster      | In its namespace: create the objects above (including `DatabaseRole`s and NetworkPolicies) and the Secret; list NetworkPolicies; read the Cluster or PGDGroup; with `role: manifest`, edit it. |
| Starting scans           | Role `lasso-scan-requester` in `lasso-system`.                                                                                                                                                 |
| Downloading kept results | Role `lasso-result-reader` in `lasso-system`.                                                                                                                                                  |

## Uninstalling

To uninstall Lasso, run the following command:

```sh
helm uninstall lasso -n lasso-system
```

This removes Lasso and its enrollments, including their `DatabaseRole` roles. It keeps the following:

- The ScanRequest CRD. To delete it, run
  `kubectl delete crd scanrequests.lasso.enterprisedb.com`.
- The `lasso-system` namespace, with the Secrets you created there.
- The password Secrets you created.
- Other teams' enrollment releases.
- Roles in manifests. See [Unenrolling a database cluster](#unenrolling-a-database-cluster).

## Installing in air-gapped environments and with GitOps

To install Lasso in a cluster with no internet access, follow these steps:

1. Mirror the image `docker.enterprisedb.com/pgai-platform/lasso5:<version>`, using
   `skopeo copy --all` for amd64 and arm64, and the chart, using `helm pull`.
2. Install from the pulled `.tgz`, with `--set image.registry=... --set image.repository=...`. The
   chart still needs an `uploadUrl` and a company ID, but any placeholder works.
3. Request scans with `output: file` and
   [download their results](#downloading-a-scans-result).
4. Upload the `.json.gz` files from your company's page in Systems Insights.

When you render the chart, for example with `helm template` or Argo CD, the chart can't look
anything up. In that case, do the following:

- For each cluster, set `operator`, `role`, and `networkPolicy` (`true` or `false`).
- Keep the default `passwordSecret: existing`.
- Operator metrics policies aren't rendered, so where an operator's namespace restricts ingress,
  allow Lasso's pod to its port 8080 yourself.
- Use `existingTokenSecret` and `imagePullSecrets` to keep tokens out of Git.

## Troubleshooting

| Symptom                                                  | Cause, and fix                                                                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ScanRequest stays `Pending`                              | Lasso isn't running, or is busy with an earlier request. Check the logs with `kubectl -n lasso-system logs deploy/lasso`. |
| ScanRequest `Failed`, about uploading                    | Wrong `uploadUrl` or company ID, or Systems Insights unreachable.                                                         |
| Systems Insights shows a cluster not enrolled            | The cluster isn't in `enroll.clusters`, its Secret is missing, or, for manifest roles, the role isn't in the manifest.    |
| Instances down: `connection timeout`                     | A NetworkPolicy or service mesh blocks 5432. Set `networkPolicy: true`, or admit Lasso to the mesh.                       |
| Instances down: `no credentials`                         | The Secret `lasso-<cluster>` is missing. Create it again.                                                                 |
| Instances down: `password authentication failed`         | The operator didn't apply the Secret's password. On HM, add the role to the manifest again.                               |
| Warning: `operator metrics endpoint … deadline exceeded` | A NetworkPolicy blocks the operator's metrics port. Upgrade with `operatorNetworkPolicy: auto`, or allow it yourself.     |
| Log: `permission denied` on some catalogs                | Expected. See [Known limitations](#known-limitations).                                                                    |

## Known limitations

Lasso on Kubernetes has the following limits:

- Lasso doesn't collect catalogs that need more than `pg_monitor`, such as `pg_authid`,
  `pg_hba_file_rules`, `pg_file_settings`, `pg_config`, and `pg_subscription`. It also doesn't
  collect file-based sections, such as configuration files, `pg_controldata`, and server logs.
- Kept results live in the pod's temporary storage.
- Strict-mTLS service meshes can block Lasso's database connections.
- Certificate logins need `DatabaseRole`.
- On HM, Lasso's role leaves the manifest when the portal changes the database. See
  [Enrolling a database cluster](#enrolling-a-database-cluster).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
