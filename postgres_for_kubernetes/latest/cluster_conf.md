---
title: Instance Pod configuration
product: EDB Postgres® AI for CloudNativePG™ Cluster
version: 1.31.0
url: https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/cluster_conf/
lastModified: 2026-12-10T16:32:34Z
---

# Instance Pod configuration

## Projected volumes

EDB Postgres® AI for CloudNativePG™ Cluster supports mounting custom files inside the Postgres pods through
`.spec.projectedVolumeTemplate`. This ability is useful for several Postgres
features and extensions that require additional data files.
In EDB Postgres® AI for CloudNativePG™ Cluster, the `.spec.projectedVolumeTemplate` field is a
[projected volume](https://kubernetes.io/docs/concepts/storage/projected-volumes/)
template in Kubernetes that allows you to mount arbitrary data under the
`/projected` folder in Postgres pods.

This simple example shows how to mount an existing TLS secret (named
`sample-secret`) as files into Postgres pods. The values for the secret keys
`tls.crt` and `tls.key` in `sample-secret` are mounted as files into the  paths
`/projected/certificate/tls.crt` and `/projected/certificate/tls.key` in the
Postgres pod.

```yaml
apiVersion: postgresql.k8s.enterprisedb.io/v1
kind: Cluster
metadata:
  name: cluster-example-projected-volumes
spec:
  instances: 3
  projectedVolumeTemplate:
    sources:
      - secret:
          name: sample-secret
          items:
            - key: tls.crt
              path: certificate/tls.crt
            - key: tls.key
              path: certificate/tls.key
  storage:
    size: 1Gi
```

You can find a complete example that uses a projected volume template to mount
the secret and ConfigMap in the
[cluster-example-projected-volume.yaml](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/postgres_for_kubernetes/1/samples/cluster-example-projected-volume.yaml)
deployment manifest.

## Ephemeral volumes

EDB Postgres® AI for CloudNativePG™ Cluster relies on [ephemeral volumes](https://kubernetes.io/docs/concepts/storage/ephemeral-volumes/)
for part of the internal activities. Ephemeral volumes exist for the sole
duration of a pod's life, without persisting across pod restarts.

### Volume Claim Template for Temporary Storage

The operator uses  by default an `emptyDir` volume, which can be customized by using the `.spec.ephemeralVolumesSizeLimit field`.
This can be overridden by specifying a volume claim template in the `.spec.ephemeralVolumeSource` field.

In the following example, a `1Gi` ephemeral volume is set.

```yaml
apiVersion: postgresql.k8s.enterprisedb.io/v1
kind: Cluster
metadata:
  name: cluster-example-ephemeral-volume-source
spec:
  instances: 3
  ephemeralVolumeSource:
    volumeClaimTemplate:
      spec:
        accessModes: ["ReadWriteOnce"]
        # example storageClassName, replace with one existing in your Kubernetes cluster
        storageClassName: "scratch-storage-class"
        resources:
          requests:
            storage: 1Gi
```

Both `.spec.emphemeralVolumeSource` and `.spec.ephemeralVolumesSizeLimit.temporaryData` cannot be specified simultaneously.

### Volume for shared memory

This volume is used as shared memory space for Postgres and as an ephemeral
type but stored in memory. You can configure an upper bound on the size using
the `.spec.ephemeralVolumesSizeLimit.shm` field in the cluster spec.
Use this field only in case of
[PostgreSQL running with `posix` shared memory dynamic allocation](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/postgresql_conf/#dynamic-shared-memory-settings).

## ServiceAccount token mount

The `automountServiceAccountToken` field of the cluster specification
controls the automatic mount of the `ServiceAccount` token in the instance
Pods and in the Jobs run by the operator. Setting it to `false` helps comply
with admission policies enforced in hardened environments; the operator then
mounts an equivalent projected volume so that the instance manager can keep
working. See
["Disabling the automatic mount of the ServiceAccount token"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/security/#disabling-the-automatic-mount-of-the-serviceaccount-token)
for the details.

## Environment variables

> **Important**
>
> Environment variables reserved for operator usage (names starting with `PG` or
> `CNP_`, plus `POD_NAME`, `NAMESPACE`, and `CLUSTER_NAME`) cannot be set
> through the `env` and `envFrom` fields and are rejected at admission time.

You can customize some system behavior using environment variables. One example
is the `LDAPCONF` variable, which can point to a custom LDAP configuration
file. Another example is the `TZ` environment variable, which represents the
timezone used by the PostgreSQL container.

EDB Postgres® AI for CloudNativePG™ Cluster allows you to set custom environment variables using the `env`
and the `envFrom` stanza of the cluster specification.

This example defines a PostgreSQL cluster using the `Australia/Sydney`
timezone as the default cluster-level timezone:

```yaml
apiVersion: postgresql.k8s.enterprisedb.io/v1
kind: Cluster
metadata:
  name: cluster-example
spec:
  instances: 3

  env:
  - name: TZ
    value: Australia/Sydney

  storage:
    size: 1Gi
```

The `envFrom` stanza can refer to ConfigMaps or secrets to use their content as
environment variables:

```yaml
apiVersion: postgresql.k8s.enterprisedb.io/v1
kind: Cluster
metadata:
  name: cluster-example
spec:
  instances: 3

  envFrom:
  - configMapRef:
      name: config-map-name
  - secretRef:
      name: secret-name

  storage:
    size: 1Gi
```

The operator doesn't allow setting the following environment variables:

- `POD_NAME`
- `NAMESPACE`
- Any environment variable whose name starts with `PG`.

Any change in the `env` or in the `envFrom` section triggers a rolling
update of the PostgreSQL pods.

If the `env` or the `envFrom` section refers to a secret or a ConfigMap, the
operator doesn't detect any changes in them and doesn't trigger a rollout. The
kubelet uses the same behavior with pods, and you must trigger the pod rollout
manually.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
