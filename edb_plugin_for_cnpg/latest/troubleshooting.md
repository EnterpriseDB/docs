---
title: Troubleshooting
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/troubleshooting/
lastModified: 2026-12-16T05:35:39Z
---

# Troubleshooting

In this page, you can find some basic information on how to troubleshoot the
EDB Postgres® AI Plugin for CloudNativePG™ (the EDB Plugin), and on the
problems that are known at the moment.

The plugin is a component next to the CloudNativePG operator: the operator calls
it when it creates or reconciles a `Cluster` that lists the plugin
`cnpg.enterprisedb.io`, and the plugin adds a sidecar to the Postgres pods. So a
problem is in the operator, in the plugin, or in the sidecar of a pod. The
sections below show how to look at each of them.

> **Note**
> For the problems of the operator, of the `Cluster` and of Postgres themselves,
> see the troubleshooting guide of
> [EDB Postgres® AI for CloudNativePG™ Cluster](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/troubleshooting/),
> which applies to CloudNativePG too.

## Before you start

### Kubernetes environment

Before you look at the plugin, know where it runs. The plugin and the
CloudNativePG operator have to be in the same namespace, `cnpg-system` unless you
chose another one, as the operator finds the plugin through its service. The
examples in this page use `cnpg-system`. Replace it with your namespace, and
`<NAMESPACE>` and `<CLUSTER>` with the namespace and the name of your cluster.

### Useful utilities

On top of `kubectl`, the plugin for it of CloudNativePG, `kubectl cnpg`, is useful
to see the status of a cluster and to fence instances, see
[Kubectl Plugin](https://cloudnative-pg.io/docs/1.31/kubectl-plugin/). `jq` helps to
read the JSON logs.

## First steps

1. Check that the plugin is running, and which version of it:

   ```sh
   kubectl get deployment,pod -n cnpg-system -l app=edb-plugin-for-cnpg
   kubectl get deployment -n cnpg-system edb-plugin-for-cnpg \
     -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
   ```

2. Check the `Cluster`, and the events that its namespace has:

   ```sh
   kubectl get cluster -n <NAMESPACE> <CLUSTER>
   kubectl get events -n <NAMESPACE> --sort-by=.lastTimestamp | tail -20
   ```

3. Read the logs of the plugin and of the operator, see [Logs](#logs).

## Logs

The plugin logs in JSON. To read its logs, and to follow them:

```sh
kubectl logs -n cnpg-system deployment/edb-plugin-for-cnpg
kubectl logs -n cnpg-system deployment/edb-plugin-for-cnpg -f
```

The plugin is called by the operator, so the answer of the plugin to a `Cluster`
that does not start is often in the logs of the operator. Its deployment is
`cnpg-controller-manager` when you install CloudNativePG from its manifest:

```sh
kubectl logs -n cnpg-system deployment/cnpg-controller-manager \
  | grep '"<CLUSTER>"'
```

The sidecar of a Postgres pod is an init container of the pod, named
`edb-plugin-for-cnpg`. It has `restartPolicy: Always`, so it keeps running next to
the `postgres` container. `kubectl logs` reads it with `-c` like any container:

```sh
kubectl logs -n <NAMESPACE> <CLUSTER>-1 -c edb-plugin-for-cnpg
```

To get the logs of a container that restarted, add `--previous`.

> **Tip**
> To raise the level of the logs of the plugin, add `--log-level=debug` to its
> arguments. The supported levels are `error`, `warning`, `info` (default) and
> `debug`. With Helm, use `operator.extraArgs`:
> `helm upgrade ... --reuse-values --set 'operator.extraArgs={--log-level=debug}'`.
> With the manifests, patch the deployment:
>
> ```sh
> kubectl patch deployment -n cnpg-system edb-plugin-for-cnpg --type=json \
>   -p '[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--log-level=debug"}]'
> ```

## Plugin information

The operator finds the plugin by a service of the namespace of the operator, with
the label `cnpg.io/pluginName`:

```sh
kubectl get service -n cnpg-system -l cnpg.io/pluginName=cnpg.enterprisedb.io
kubectl get endpointslice -n cnpg-system -l kubernetes.io/service-name=edb-plugin-for-cnpg
```

The service has to have an endpoint: it is the pod of the plugin, when it is
ready. The pod mounts two secrets with the certificates of the connection between
the operator and the plugin. See
[The plugin does not start](#the-plugin-does-not-start-or-its-certificates-are-missing).

The ConfigMap `edb-plugin-for-cnpg` holds the optional settings of the plugin,
like `SIDECAR_IMAGE` or `WATCH_NAMESPACE`, see [Installation](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/):

```sh
kubectl get configmap -n cnpg-system edb-plugin-for-cnpg -o yaml
```

## Cluster information

The plugin is enabled by the `spec.plugins` of the `Cluster`. To see how the
cluster refers to it, and the conditions that the cluster has:

```sh
kubectl get cluster -n <NAMESPACE> <CLUSTER> -o jsonpath='{.spec.plugins}{"\n"}'
kubectl describe cluster -n <NAMESPACE> <CLUSTER>
```

The parameters of the plugin are `epas`, `audit` and `tdeObjectName`, and the
`TransparentDataEncryption` objects of the namespace are:

```sh
kubectl get transparentdataencryption -n <NAMESPACE>
```

## Pod information

The sidecar `edb-plugin-for-cnpg` of a pod is an init container that keeps running.
To check the status of those init containers:

```sh
kubectl get pod -n <NAMESPACE> <CLUSTER>-1 \
  -o jsonpath='{range .status.initContainerStatuses[*]}{.name}{"\tready="}{.ready}{"\tstarted="}{.started}{"\trestarts="}{.restartCount}{"\n"}{end}'
kubectl describe pod -n <NAMESPACE> <CLUSTER>-1
```

The image of the sidecar is the one of the plugin unless `SIDECAR_IMAGE` sets
another one. A pod only gets a new sidecar image when CloudNativePG rolls it out.

## Some known issues

### The operator does not find the plugin

A `Cluster` that lists the plugin does not start, and `kubectl get cluster` shows the
status `Cluster cannot proceed to reconciliation due to an unknown plugin being required`.

The operator looks for a service with the label
`cnpg.io/pluginName: cnpg.enterprisedb.io` **in its own namespace**. It does not
find the plugin when:

- the plugin is installed in another namespace than the operator
- the service has no endpoint, as the pod of the plugin is not ready

Keep `WATCH_NAMESPACE` aligned with the operator (see
[Installation](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#watched-namespaces)), but a mismatch does not prevent discovery.

Check the service and its endpoint as in [Plugin information](#plugin-information),
and move the plugin to the namespace of the operator, or the other way round.

### The plugin does not start or its certificates are missing

The pod of the plugin is in `ContainerCreating` for long, or the connection
between the operator and the plugin fails with a TLS error.

The pod mounts the secrets `edb-plugin-for-cnpg-server-tls` and
`edb-plugin-for-cnpg-client-tls`, which are the defaults of `plugin.serverSecret`
and `plugin.clientSecret`. The Helm chart makes them with cert-manager when
`certManager.enable` is true. To see them and the certificates behind them:

```sh
kubectl get certificate,secret -n cnpg-system | grep edb-plugin-for-cnpg
kubectl describe certificate -n cnpg-system
```

A certificate that is not `Ready` means that its issuer failed: read the events of
the certificate. Without cert-manager, give the chart your own secrets, see
[Install with custom TLS certificates](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#install-with-custom-tls-certificates).

### Images cannot be pulled

A pod is in `ErrImagePull` or `ImagePullBackOff`. Find the image and the reason
with:

```sh
kubectl describe pod -n <NAMESPACE> <POD> | grep -A3 -i "failed to pull"
```

The images of the EDB registry need credentials:

- **The plugin** is pulled with the secret `cnpg-pull-secret` of the namespace of
  the plugin, see [Installation](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/).
- **The Postgres images of the catalogs** are pulled with the credentials of the
  `Cluster`: its `spec.imagePullSecrets`, or the default pull secret that your
  CloudNativePG installation gives to clusters.
- **The sidecar** is pulled with the credentials of the Postgres pod. If they do
  not cover the registry of the sidecar, add them to `spec.imagePullSecrets` of
  the `Cluster`.

### The image catalog is not found

The `Cluster` stays without pods and its events say that the image catalog cannot
be found. The `imageCatalogRef` of the examples names a `ClusterImageCatalog` like
`pge-minimal-ubi9`, which has to be created before the cluster:

```sh
kubectl get clusterimagecatalog
kubectl apply -f https://get.enterprisedb.io/image-catalogs/pge-minimal-ubi9.yaml
```

See [Image Catalogs](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#image-catalogs).

### Invalid plugin parameters prevent reconciliation

The plugin validates parameters while processing lifecycle hooks, not when a `Cluster`
is admitted. Check the operator logs for these messages:

- `unknown plugin parameter: <name>`: only `epas`, `audit` and `tdeObjectName` exist.
  Check the spelling; parameter names are case-sensitive.
- `invalid plugin parameter value`: `epas` and `audit` are `"true"` or `"false"`,
  strings, and `tdeObjectName` is a valid Kubernetes object name.
- `invalid plugin parameter value: EDB Audit can only be enabled on EDB Advanced Server`:
  set `epas: "true"` when enabling `audit`.

Use an EPAS image when enabling `epas`. The plugin does not validate the image
distribution, so a mismatch can fail at startup rather than during parameter validation.

### The TDE configuration is rejected

Use an image with TDE support, such as EPAS or PGE; image support is not validated
when creating a `TransparentDataEncryption` object. See
[Encryption Methods](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/tde/#encryption-methods).

The `TransparentDataEncryption` object is validated when you create or update it:

- `if wrapCommand or unwrapCommand is set, both must be set`.
- `transparentdataencryption is immutable, it cannot be changed after creation`:
  an object cannot be edited. Create a new one with another name, and refer to it from
  the cluster you create.

A restore from a physical backup needs the `keyLength` of the source cluster, see
[Physical Backup Restores](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/tde/#physical-backup-restores). A different value is
not applied or validated, and makes a later major upgrade fail.

### A backup add-on leaves an instance fenced

After a failed or interrupted backup with the `velero`, `kasten` or
`external-backup-adapter` add-on, a pod does not start Postgres again. The add-on
fences the instance for the snapshot, and the on-error hook lifts the fence when the
backup fails. If the hook did not run, check the fence and the conditions of the
cluster:

```sh
kubectl get cluster -n <NAMESPACE> <CLUSTER> \
  -o jsonpath='{.metadata.annotations.cnpg\.io/fencedInstances}{"\n"}'
```

and lift it:

```sh
kubectl cnpg fencing off -n <NAMESPACE> <CLUSTER> <CLUSTER>-<N>
```

Then look at why the hook did not run, see the hooks of
[Backup Add-ons](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/backup-addons/) and the hook execution output captured by your
backup tool. These hooks run in the `postgres` container, not the sidecar.

### A backup with the Barman Cloud Plugin stays pending or fails

The Barman Cloud Plugin is a plugin of its own, used next to the EDB Plugin in the
[examples](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/samples/). These are the failures that the example has shown:

- **The `Backup` is `pending`** and its events repeat
  `Unknown cluster <name>, will retry in 30 seconds`. The `spec.cluster.name` of
  the backup is not the name of a `Cluster` of the namespace. Fix the name and
  create the backup again, as it cannot be changed.
- **`ContinuousArchiving` is `False`** and the logs of the container
  `plugin-barman-cloud` of the pod say
  `WAL archive check failed for server <name>: Expected empty archive`. The path of
  the bucket already holds the archive of a cluster of the same name, for example
  the same example in another namespace. Give each cluster its own
  `destinationPath` or `serverName`. Do not empty an archive belonging to another
  cluster: deleting its contents removes backups and archived WAL needed for recovery.
  Only remove a confirmed disposable archive whose recovery data is no longer needed.

  ```sh
  kubectl get cluster -n <NAMESPACE> <CLUSTER> \
    -o jsonpath='{range .status.conditions[?(@.type=="ContinuousArchiving")]}{.status} {.message}{"\n"}{end}'
  kubectl logs -n <NAMESPACE> <CLUSTER>-1 -c plugin-barman-cloud --tail=20
  ```

### A cluster with Klio does not start

A `Cluster` with the plugin `klio.cnpg.io` in its `spec.plugins` stays empty:
`kubectl get cluster` shows no instances, no status and no primary, and no pod or
volume is created for it. The log of the operator says
`Pre-reconcile hook stopped the reconciliation loop`, which means that a plugin asked
the operator to wait, and to try again in a few seconds.

The `PluginConfiguration` that `pluginConfigurationRef` names has to be in **the
namespace of the cluster**, and so do the secrets of its client certificate. The log
of the Klio operator confirms it:

```sh
kubectl logs -n cnpg-system deployment/klio-operator-controller-manager \
  | grep -i "PluginConfiguration not found"
kubectl get pluginconfiguration -n <NAMESPACE>
```

Create the `PluginConfiguration` and the secrets in the namespace of the cluster, see
[`cluster-backup-with-klio.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-backup-with-klio.yaml).

A `PluginConfiguration` is for one cluster: its `clusterName` has to be the host of
the common name of the client certificate, `klio@<CLUSTER>`, and Klio refuses a
mismatch. A namespace can have several of them, for several clusters, when they have
different names, and each `Cluster` gives its own in `pluginConfigurationRef`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
