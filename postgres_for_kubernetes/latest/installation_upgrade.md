---
title: Installation and upgrades
product: EDB Postgres® AI for CloudNativePG™ Cluster
version: 1.31.0
url: https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/installation_upgrade/
lastModified: 2026-12-10T16:32:34Z
---

# Installation and upgrades

> **Note: OpenShift**
>
> For instructions on how to install Cloud Native PostgreSQL on Red Hat
> OpenShift Container Platform, please refer to the ["OpenShift"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/openshift/)
> section.

> **Warning**
>
> OLM (via [operatorhub.io](https://operatorhub.io/) is no longer supported
> as an installation method for EDB Postgres® AI for CloudNativePG™ Cluster.

## Installation on Kubernetes

### Obtaining an EDB subscription token

> **Note: Important**
>
> You must obtain an EDB subscription token to install EDB Postgres® AI for CloudNativePG™ Cluster. Without a token, you will not be able to access the EDB private software repositories.

Installing EDB Postgres Distributed for Kubernetes requires an EDB Repos 2.0 token to gain access to the EDB private software repositories.
For instructions on obtaining this token, see: [Get your token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/).

Then set the Repos 2.0 token as an environment variable `EDB_SUBSCRIPTION_TOKEN`:

```shell
EDB_SUBSCRIPTION_TOKEN=<your-token>
```

> **Warning**
>
> The token is sensitive information. Please ensure that you don't expose it to unauthorized users.

You can now proceed with the installation.

### Using the Helm Chart

The operator can be installed using the provided [Helm chart](https://github.com/EnterpriseDB/edb-postgres-for-kubernetes-charts).

### Directly using the operator manifest

#### Install the EDB pull secret

Before installing EDB Postgres® AI for CloudNativePG™ Cluster, you need to create a pull secret for EDB software in the `postgresql-operator-system` namespace.

The pull secret needs to be saved in the namespace where the operator will reside. Create the `postgresql-operator-system` namespace using this command:

```shell
kubectl create namespace postgresql-operator-system
```

To create the pull secret itself, run the following command:

```shell
kubectl create secret -n postgresql-operator-system docker-registry edb-pull-secret \
  --docker-server=docker.enterprisedb.com \
  --docker-username=k8s \
  --docker-password="$EDB_SUBSCRIPTION_TOKEN"
```

#### Install the operator

Now that the pull-secret has been added to the namespace, the operator can be installed like any other resource in Kubernetes,
through a YAML manifest applied via `kubectl`.

You can install the [latest operator manifest](https://get.enterprisedb.io/pg4k/pg4k-1.31.0.yaml)
for this minor release as follows:

```sh
kubectl apply --server-side -f \
  https://get.enterprisedb.io/pg4k/pg4k-1.31.0.yaml
```

You can verify that with:

```sh
kubectl rollout status deployment \
  -n postgresql-operator-system postgresql-operator-controller-manager
```

### Using the `cnp` plugin for `kubectl`

You can use the `cnp` plugin to override the default configuration options
that are in the static manifests.

For example, to generate the default latest manifest but change the watch
namespaces to only be a specific namespace, you could run:

```shell
kubectl cnp install generate \
  --watch-namespace "specific-namespace" \
  > cnp_for_specific_namespace.yaml
```

Please refer to ["`cnp` plugin"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/kubectl-plugin/#generation-of-installation-manifests) documentation
for a more comprehensive example.

> **Warning**
>
> If you are deploying EDB Postgres® AI for CloudNativePG™ Cluster on GKE and get an error (`... failed to
> call webhook...`), be aware that by default traffic between worker nodes
> and control plane is blocked by the firewall except for a few specific
> ports, as explained in the official
> [docs](https://cloud.google.com/kubernetes-engine/docs/how-to/private-clusters#add_firewall_rules)
> and by this
> [issue](https://github.com/cloudnative-pg/cloudnative-pg/issues/1360).
> You'll need to either change the `targetPort` in the webhook service, to be
> one of the allowed ones, or open the webhooks' port (`9443`) on the
> firewall.

## Details about the deployment

In Kubernetes, the operator is by default installed in the `postgresql-operator-system`
namespace as a Kubernetes `Deployment`. The name of this deployment
depends on the installation method.
When installed through the manifest or the `cnp` plugin, by default, it is called `postgresql-operator-controller-manager`.
When installed via Helm, by default, the deployment name is derived from the helm release name, appended with the suffix `-edb-postgres-for-kubernetes` (e.g., `<name>-edb-postgres-for-kubernetes`).

> **Note**
>
> With Helm you can customize the name of the deployment via the
> `fullnameOverride` field in the [_"values.yaml"_ file](https://helm.sh/docs/chart_template_guide/values_files/).

You can get more information using the `describe` command in `kubectl`:

```sh
$ kubectl get deployments -n postgresql-operator-system
NAME                READY   UP-TO-DATE   AVAILABLE   AGE
<deployment-name>   1/1     1            1           18m
```

```sh
kubectl describe deploy \
  -n postgresql-operator-system \
  <deployment-name>
```

As with any Deployment, it sits on top of a ReplicaSet and supports rolling
upgrades. The default configuration of the EDB Postgres® AI for CloudNativePG™ Cluster operator
comes with a Deployment of a single replica, which is suitable for most
installations. In case the node where the pod is running is not reachable
anymore, the pod will be rescheduled on another node.

If you require high availability at the operator level, it is possible to
specify multiple replicas in the Deployment configuration - given that the
operator supports leader election. Also, you can take advantage of taints and
tolerations to make sure that the operator does not run on the same nodes where
the actual PostgreSQL clusters are running (this might even include the control
plane for self-managed Kubernetes installations).

> **Note: Operator configuration**
>
> You can change the default behavior of the operator by overriding
> some default options. For more information, please refer to the
> ["Operator configuration"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/operator_conf/) section.

## Upgrades

> **Warning: CRITICAL WARNING: UPGRADING OPERATORS**
>
> OpenShift users, or any customer attempting an operator upgrade, MUST configure the new unified repository pull secret (docker.enterprisedb.com/k8s) before running the upgrade. If the old, deprecated repository path is still in use during the upgrade process, image pull failure will occur, leading to deployment failure and potential downtime. Follow the [Central Migration Guide](https://www.enterprisedb.com/docs/repos/working_with_repos/migrating_edb_registries/) first.

> **Note: Important**
>
> Please carefully read the [release notes](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/rel_notes/)
> before performing an upgrade as some versions might require
> extra steps.

Upgrading EDB Postgres® AI for CloudNativePG™ Cluster operator is a two-step process:

1. upgrade the controller and the related Kubernetes resources
2. upgrade the instance manager running in every PostgreSQL pod

Unless differently stated in the release notes, the first step is normally done
by applying the manifest of the newer version for plain Kubernetes
installations, or using the native package manager of the used distribution
(please follow the instructions in the above sections).

The second step is automatically triggered after updating the controller. By
default, this initiates a rolling update of every deployed PostgreSQL cluster,
upgrading one instance at a time to use the new instance manager. The rolling
update concludes with a switchover, which is governed by the
`primaryUpdateStrategy` option. The default value, `unsupervised`, completes
the switchover automatically. If set to `supervised`, the user must manually
promote the new primary instance using the `cnp` plugin for `kubectl`.

> **Note: Rolling updates**
>
> This process is discussed in-depth on the [Rolling Updates](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/rolling_update/) page.

> **Note: Important**
>
> In case `primaryUpdateStrategy` is set to the default value of `unsupervised`,
> an upgrade of the operator will trigger a switchover on your PostgreSQL cluster,
> causing a (normally negligible) downtime. If your PostgreSQL Cluster has only one
> instance, the instance will be automatically restarted as `supervised` value is
> not supported for `primaryUpdateStrategy`. In either case, your applications will
> have to reconnect to PostgreSQL.

The default rolling update behavior can be replaced with in-place updates of
the instance manager. This approach does not require a restart of the
PostgreSQL instance, thereby avoiding a switchover within the cluster. This
feature, which is disabled by default, is described in detail below.

### Spread Upgrades

By default, all PostgreSQL clusters are rolled out simultaneously, which may
lead to a spike in resource usage, especially when managing multiple clusters.
EDB Postgres® AI for CloudNativePG™ Cluster provides two configuration options at the [operator level](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/operator_conf/)
that allow you to introduce delays between cluster roll-outs or even between
instances within the same cluster, helping to distribute resource usage over
time:

- `CLUSTERS_ROLLOUT_DELAY`: Defines the number of seconds to wait between
  roll-outs of different PostgreSQL clusters (default: `0`).
- `INSTANCES_ROLLOUT_DELAY`: Defines the number of seconds to wait between
  roll-outs of individual instances within the same PostgreSQL cluster (default:
  `0`).

### In-place updates of the instance manager

By default, EDB Postgres® AI for CloudNativePG™ Cluster issues a rolling update of the cluster
every time the operator is updated. The new instance manager shipped with the
operator is added to each PostgreSQL pod via an init container.

However, this behavior can be changed via configuration to enable in-place
updates of the instance manager, which is the PID 1 process that keeps the
container alive.

Internally, each instance manager in EDB Postgres® AI for CloudNativePG™ Cluster supports the injection of a
new executable that replaces the existing one after successfully completing an
integrity verification phase and gracefully terminating all internal processes.
Upon restarting with the new binary, the instance manager seamlessly adopts the
already running _postmaster_.

As a result, the PostgreSQL process is unaffected by the update, refraining
from the need to perform a switchover. The other side of the coin, is that
the Pod is changed after the start, breaking the pure concept of immutability.

You can enable this feature by setting the `ENABLE_INSTANCE_MANAGER_INPLACE_UPDATES`
environment variable to `'true'` in the
[operator configuration](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/operator_conf/#available-options).

The in-place upgrade process will not change the init container image inside the
Pods. Therefore, the Pod definition will not reflect the current version of the
operator.

### Compatibility among versions

EDB Postgres® AI for CloudNativePG™ Cluster follows semantic versioning. Every release of the
operator within the same API version is compatible with the previous one.
The current API version is v1, corresponding to versions 1.x.y of the operator.

In addition to new features, new versions of the operator contain bug fixes and
stability enhancements. Because of this, **we strongly encourage users to upgrade
to the latest version of the operator**, as each version is released in order to
maintain the most secure and stable Postgres environment.

EDB Postgres® AI for CloudNativePG™ Cluster currently releases new versions of the operator at
least monthly. If you are unable to apply updates as each version becomes
available, we recommend upgrading through each version in sequential order to
come current periodically and not skipping versions.

The [release notes](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/rel_notes/) page contains a detailed list of the
changes introduced in every released version of EDB Postgres® AI for CloudNativePG™ Cluster,
and it must be read before upgrading to a newer version of the software.

Most versions are directly upgradable and in that case, applying the newer
manifest for plain Kubernetes installations or using the native package
manager of the chosen distribution is enough.

When versions are not directly upgradable, the old version needs to be
removed before installing the new one. This won't affect user data but
only the operator itself.

### Upgrading to 1.31.0

> **Warning**
>
> Upgrading to 1.31.0 triggers a one-time rolling update of every cluster, because
> two changes modify the Pod definition: the default termination grace period of
> the liveness probe, and the `ServiceAccount` token that is no longer mounted
> automatically. The update is governed by the `primaryUpdateStrategy` option, as
> described in the ["Upgrades"](#upgrades) section. You can plan it in a
> maintenance window, and use [Spread Upgrades](#spread-upgrades) to avoid rolling
> out all the clusters at the same time.

#### Default termination grace period of the liveness probe

Starting from version 1.31.0, the liveness probe of the `postgres` container
sets `terminationGracePeriodSeconds` by default to a third of the
`leaseDurationSeconds` of the primary lease (5 seconds with the default lease
of 15 seconds). Previously the kubelet used the pod-level grace period
(`.spec.stopDelay`, 1800 seconds by default) when it killed a container whose
liveness probe failed. An instance manager that could no longer receive signals
could keep the container running for that long while a replica was promoted.

Clusters that already set
`.spec.probes.liveness.terminationGracePeriodSeconds` keep their value. See
[Termination grace period of the liveness probe](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/instance_manager/#termination-grace-period-of-the-liveness-probe)
for details.

#### The `ServiceAccount` token is no longer mounted automatically

Starting from version 1.31.0, EDB Postgres® AI for CloudNativePG™ Cluster sets
`automountServiceAccountToken: false` on the instance Pods, on the `Job` that
runs a major version upgrade, and on the `ServiceAccount` it generates.
Clusters therefore comply out of the box with admission policies that forbid
the automatic mount of the token.

The instance manager keeps accessing the Kubernetes API as before, through an
explicit `kube-api-access` projected volume that the operator adds at the
canonical path `/var/run/secrets/kubernetes.io/serviceaccount` of the
containers that need it.
A `ServiceAccount` that you provide through `serviceAccountName` is left
untouched. Existing Pods don't have the new setting, so they are rolled out, as
described in the warning above.
If you have policies, sidecars, or tooling that depend on the automatic mount
in the instance Pods, review them before upgrading.

#### Instances are bootstrapped by an init container

Starting from version 1.31.0, a new primary or replica instance is bootstrapped
(`initdb`, recovery, `pg_basebackup`, join, and restore from a volume snapshot)
by an init container of the instance Pod, instead of by a separate Kubernetes
`Job` that ran before the Pod. As a result, EDB Postgres® AI for CloudNativePG™ Cluster no longer creates a
`Job` and a Pod for each new instance, and the instance starts without waiting
for the `Job` to complete.

Existing instances are not affected. If you have monitoring, alerts, or
automation that watches the `initdb`, `join`, `pgbasebackup`, `full-recovery`,
or `snapshot-recovery` Jobs, update them to follow the init container of the
instance Pod and the phase of the `Cluster` instead. A bootstrap that cannot
complete is reported with the phase
`Cluster is unrecoverable and needs manual intervention`, and a replica that
resumes a stalled bootstrap reports the phase `Creating a new replica`, with
an event.

#### Online volume snapshot backups no longer include the WAL volume

Starting from version 1.31.0, an online volume snapshot backup of a cluster with
a dedicated WAL volume (`.spec.walStorage`) snapshots only `PGDATA` and the
tablespaces. The WAL volume is left out, because recovering an online backup
requires the WAL archive anyway. Cold backups still include the WAL volume, and
the existing backups are not affected.

The snapshot set of these clusters therefore changes after the upgrade: the
`PG_WAL` element is missing from `.status.snapshotBackupStatus.elements` of a
new online `Backup`. Restoring such a backup creates an empty WAL volume and
fetches the WAL files from the archive, so make sure the recovery has a `source`
that points to a working WAL archive. If you copy volume snapshots to another
region or account, or script restores that expect a `PG_WAL` snapshot, review
them. See
["Online backups and the WAL volume"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/backup_volumesnapshot/#online-backups-and-the-wal-volume)
for details.

#### The status port always uses TLS

All instances have used TLS for the operator communication since version 1.24,
so the HTTP fallback has been removed in 1.31.0. This only matters in the
unlikely event that some Pods were created by an operator older than 1.24: if
you notice a problem after upgrading, perform a manual rolling update of the
affected Pods to recreate them with a TLS-enabled status port.

#### Default of `.spec.smartShutdownTimeout` changed to 0

Starting from version 1.31.0, the default value of `.spec.smartShutdownTimeout`
is `0` seconds instead of `180`. In a cluster using the new default, when a
PostgreSQL Pod is terminated or the primary is restarted in place, the instance
manager no longer waits for clients to disconnect during a smart shutdown: it
issues a `CHECKPOINT` and requests a fast shutdown right away.
See ["Shutdown control"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/instance_manager/#shutdown-control) for details.

Existing clusters are not affected, as the previous default is already stored
in their `.spec`. The new default applies to new `Cluster` resources, and
to resources created without the field. This includes clusters you recreate,
for example from a GitOps repository or a backup tool, if their manifests don't
set it explicitly. The new default also applies to an existing cluster when the
whole resource is replaced, rather than patched, with a definition that doesn't
set the field.

If you want new clusters to keep the previous behavior, set the field
explicitly in their manifests:

```yaml
apiVersion: postgresql.k8s.enterprisedb.io/v1
kind: Cluster
metadata:
  name: cluster-example
spec:
  smartShutdownTimeout: 180
  # <snip>
```

Make sure `.spec.stopDelay` is greater than `.spec.smartShutdownTimeout`,
otherwise the smart shutdown is skipped.

#### The deprecated `.spec.smartStopDelay` field was removed

Version 1.31.0 removes the deprecated `.spec.smartStopDelay` field. The
operator no longer converts it to `.spec.smartShutdownTimeout`. Depending on
the client, a manifest that still sets it is rejected by the field validation
or the field is silently dropped. Remove it from your manifests, and set
`.spec.smartShutdownTimeout` if you need a custom value.

A cluster that a previous operator already reconciled has its value migrated
and needs no action.

#### Deprecation of the legacy synchronous replication method

The legacy synchronous replication method, configured through
`.spec.minSyncReplicas` and `.spec.maxSyncReplicas`, is deprecated starting
from version 1.31.0 and will be removed in version 1.33.0, together with the
`.spec.postgresql.syncReplicaElectionConstraint` option.

The operator returns an admission warning when you create or update a `Cluster`
that uses any of these fields. Migrate those clusters to
`.spec.postgresql.synchronous` before upgrading to 1.33.0, as explained in
["Migrating from Deprecated Synchronous Replication Implementation"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/replication/#migrating-from-deprecated-synchronous-replication-implementation).

#### New databases no longer allow `PUBLIC` to connect

Starting from version 1.31.0, EDB Postgres® AI for CloudNativePG™ Cluster revokes `CONNECT` from `PUBLIC` on
the databases it creates, instead of letting every role connect to them, and
grants it to the `cnp_metrics_exporter` role so that monitoring keeps working.
This is a change for the clusters and databases that you create after
upgrading:

- the `postgres`, `template1` and application databases of a new cluster
  bootstrapped with `initdb`
- every database created from a `Database` resource, including in a cluster
  that already exists
- the application database of a cluster bootstrapped with `recovery` or
  `pg_basebackup`, when the source doesn't have it and EDB Postgres® AI for CloudNativePG™ Cluster creates it

Existing databases are not affected. This includes the databases of the clusters
that you upgrade, and those of a cluster bootstrapped with `recovery` or
`pg_basebackup`, which keep the privileges they had in the source.

In a restricted database, only superusers, the owner (and the roles that inherit
from it), and the roles that are granted `CONNECT` can connect. Any other role
is refused with a `permission denied for database` error. This includes
[managed roles](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/declarative_role_management/) and the roles that your
applications and tools use to reach the `postgres` database. For example, a
[Pooler with a custom authentication method](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/connection_pooling/#custom-authentication-method)
needs `CONNECT` on `postgres` for the role that runs its `auth_query`.

##### Granting access to the roles that need it

Following the principle of least privilege, grant `CONNECT` only to the roles
that need it, with the `permissions` field of a `Database` resource. See
[Managing Database Permissions](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/declarative_database_management/#managing-database-permissions)
for details. For example, the following manifest grants `CONNECT` on the `app`
database of a new cluster to the `reporting` role:

```yaml
apiVersion: postgresql.k8s.enterprisedb.io/v1
kind: Database
metadata:
  name: cluster-example-app
spec:
  name: app
  owner: app
  cluster:
    name: cluster-example
  permissions:
    connect:
      - name: reporting
        type: grant
```

A `Database` resource without `permissions` leaves the privileges of an existing
database as they are. To close a database that already exists, such as one
created before the upgrade, also revoke `CONNECT` from `public`, and list the
grants first. Include `cnp_metrics_exporter`: existing databases are not
granted `CONNECT` for it, so without that entry the `revoke` stops the metrics
of the database. The privileges are applied when the `Database` resource is
created or changed, not continuously:

```yaml
spec:
  # <snip>
  permissions:
    connect:
      - name: cnp_metrics_exporter
        type: grant
      - name: reporting
        type: grant
      - name: public
        type: revoke
```

The `postgres` and `template1` databases are reserved, so a `Database` resource
can't manage them. Grant `CONNECT` to the roles that need it with a SQL command
run as the superuser, once the roles exist.

> **Warning**
>
> If you revoke `CONNECT` from `PUBLIC` on the `postgres` database of an
> existing cluster, grant it to the `streaming_replica` role first:
>
> ```sql
> GRANT CONNECT ON DATABASE postgres TO streaming_replica;
> ```
>
> `pg_rewind` connects to the `postgres` database as that role, and a demoted
> primary can't rejoin the cluster without it. The replicas connect in the
> same way to synchronize the replication slots from the primary.
> EDB Postgres® AI for CloudNativePG™ Cluster grants it when it creates the role, so new clusters already
> have it, while existing ones don't.

##### Restoring the previous behavior for new clusters

Letting every role connect goes against the principle of least privilege, so we
don't recommend it. If you need it, restore it for each database:

- `postgres`: set `allowPublicConnectToPostgres` to `true` in the `initdb`
  bootstrap of the cluster, so that the operator doesn't revoke `CONNECT` from
  `PUBLIC`:

  ```yaml
  spec:
    bootstrap:
      initdb:
        allowPublicConnectToPostgres: true
    # <snip>
  ```

- the application database, and the databases created from a `Database`
  resource: grant `CONNECT` to `public` in the `Database` resource, which you
  create for the application database after the cluster:

  ```yaml
  spec:
    # <snip>
    permissions:
      connect:
        - name: public
          type: grant
  ```

- `template1`: run `GRANT CONNECT ON DATABASE template1 TO PUBLIC;` as the
  superuser.

#### Meaning of `observed` in `cnp_collector_sync_replicas` changed

Starting from version 1.31.0, the `observed` value of the
`cnp_collector_sync_replicas` metric reports the number of standbys currently
attached to the primary as synchronous, as shown by `sync_state` in the
`pg_stat_replication` system view. Previously, it reported the number found in
the `synchronous_standby_names` setting, which only tells what is requested.

With quorum-based replication (`method: any`), every attached standby that is
a candidate is reported as `quorum`, so `observed` can be higher than
`expected`. If you alert or graph on this metric, compare `observed` with
`expected` using `<`, not `!=`. For example, `observed` now drops to `0` when
a cluster with `dataDurability: required` loses all its synchronous standbys,
while commits are blocked, instead of staying at the configured number.

The `min` and `max` values are deprecated and are removed in EDB Postgres® AI for CloudNativePG™ Cluster
1.33.0. Until then, they are derived from `.spec.postgresql.synchronous` when
it is configured, instead of being `0`. Use `expected` and `observed` instead.
See ["Synchronous replication metrics"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/monitoring/#synchronous-replication-metrics)
for details and a recommended alert.

#### Default certificate keys changed to ECDSA P-384

Starting from version 1.31.0, the operator generates the cluster CA, the server
certificate, the streaming replication client certificate and the pooler
certificate using ECDSA keys on the NIST P-384 curve, signed with SHA-384.
Previous versions used the NIST P-256 curve. Certificates that you provide
yourself, or that cert-manager issues, are not affected.

Clusters created before 1.31.0 are not rotated. Their certificates and CA keep
the P-256 keys, which are kept when the certificates are renewed, and
certificates issued from a P-256 CA continue to be verified and renewed
correctly. No action is required.

Moving a cluster to P-384 replaces its CA, so plan for the impact on clients
first. Applications that verify the server using the previous `ca.crt` must be
given the new one, and the client certificates issued from the previous CA must
be issued again. The same applies to replica clusters and `externalClusters`
that hold a copy of the previous `ca.crt`.

To move a cluster, delete the operator-managed secrets with a single command:

```sh
kubectl delete secret -n <namespace> \
  <cluster-name>-ca <cluster-name>-server <cluster-name>-replication \
  <cluster-name>-pooler
```

Omit `<cluster-name>-pooler` if the cluster has no `Pooler`.

The operator issues the certificates again when the CA that signed them is no
longer the one in the CA secret, so the order in which the secrets are deleted
does not matter: a certificate left in place is signed again by the new CA on
the next reconciliation. Expect a short window of connection errors while the
instances load the new secrets. The instances are not restarted.

See ["Certificates"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/certificates/) for how to check the key algorithm in use.

### Upgrading to 1.30.0

> **Note: Important**
>
> We strongly recommend that all EDB Postgres® AI for CloudNativePG™ Cluster users upgrade to the latest
> 1.30 patch release.

This release introduces changes worth reviewing before you upgrade: operator-side
password encoding (`CVE-2026-55765`), `search_path` hardening
(`CVE-2026-55769`), the `DatabaseRole` resource for declarative role management,
safe primary election via a per-cluster Lease, and operator-to-instance
authentication on the instance manager's status port (`GHSA-7qwx-x8ff-3px9`).
In addition, if you are upgrading from a release **older than 1.29.1, 1.28.3, or
1.25.8**, the metrics-exporter privilege separation from `CVE-2026-44477` also
applies.
Each is covered in its own subsection below.

#### Operator-side password encoding (`CVE-2026-55765`)

Starting from version 1.30.0, for security reasons
(`CVE-2026-55765` / `GHSA-w3gf-xc94-wvmj`), EDB Postgres® AI for CloudNativePG™ Cluster SCRAM-SHA-256 encodes
role passwords **operator-side**
(client-side from PostgreSQL's point of view) before issuing
`CREATE`/`ALTER ROLE` statements. As a result, the literal that reaches
the PostgreSQL parser (and that extensions such as `pg_stat_statements`
or `pgaudit` may observe) is the same hash that ends up in
`pg_authid.rolpassword`, never the cleartext secret. The encoding is
applied to every basic-auth `Secret` the operator consumes: the
`postgres` superuser secret, the application-user secret, and any
managed-role password secret. Passwords already supplied in MD5 or
SCRAM-SHA-256 shadow form are passed through unchanged.

Since PostgreSQL [14](https://www.postgresql.org/docs/release/14.0/),
`password_encryption` defaults to `scram-sha-256`, so we do not expect
existing installations to be affected by this change.

If your cluster has explicitly overridden `password_encryption` to a
value other than `scram-sha-256` (for example, `md5`) and you want
PostgreSQL (not the operator) to decide how the password is hashed,
opt out by setting the annotation `k8s.enterprisedb.io/passwordPassthrough: "enabled"`
on each basic-auth `Secret` the operator consumes. The operator will
then forward the password value verbatim, and PostgreSQL will encode it
according to its own `password_encryption` GUC.

> **Warning**
>
> The `k8s.enterprisedb.io/passwordPassthrough` annotation must be set on the
> **basic-auth Secret** itself, not on the `Cluster` resource. Placing it
> on the `Cluster` has no effect, and the operator will continue to apply
> SCRAM-SHA-256 encoding to the password before sending it to PostgreSQL.

> **Warning**
>
> With `k8s.enterprisedb.io/passwordPassthrough: "enabled"` the operator forwards the
> Secret's `password` value verbatim. If that value is cleartext, as is
> common on `password_encryption = md5` clusters, extensions such as
> `pg_stat_statements` or `pgaudit` will observe it.

See ["Opting out of operator-side encoding"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/declarative_role_management/#opting-out-of-operator-side-encoding)
for details.

#### `search_path` hardening (`CVE-2026-55769`)

Also starting from version 1.30.0, for security reasons
(`CVE-2026-55769` / `GHSA-x8c2-3p4r-v9r6`), EDB Postgres® AI for CloudNativePG™ Cluster pins the `search_path`
to a fixed `pg_catalog, public,
pg_temp` on every connection it opens to PostgreSQL, so that a
tenant-controlled `ALTER DATABASE`/`ALTER ROLE` setting can no longer
influence how operator-issued queries resolve unqualified object names.
The `SECURITY DEFINER` lookup function used by the PgBouncer integration
is recreated automatically with its own pinned `search_path` during the
first reconciliation after the upgrade.
See [Schema resolution and `search_path` hardening](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/security/#schema-resolution-and-search_path-hardening)
for the rationale.

This change also affects custom monitoring queries, which now run inside
a transaction whose `search_path` is pinned to `pg_catalog, public,
pg_temp`. If any of your custom metrics reference objects that live in
other user-defined schemas through an unqualified name, schema-qualify
them (for example `myschema.mytable`) so they keep resolving after the
upgrade. User-authored bootstrap (`postInit*`) and logical-import
post-import SQL are unaffected: they continue to run with the standard
`"$user", public` resolution.

#### Declarative role management with the `DatabaseRole` resource

Starting from version 1.30.0, you can also manage a PostgreSQL role as a
standalone [`DatabaseRole`](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/declarative_role_management/) resource instead
of declaring it inline in the Cluster's `.spec.managed.roles` stanza. This is
an opt-in enhancement and requires no action on upgrade: existing inline roles
keep working unchanged, and the inline `managed.roles` method remains fully
supported.

To move an existing inline role under a `DatabaseRole` without disruption,
create the `DatabaseRole` first and only then remove the matching entry from
`.spec.managed.roles`. While both exist the Cluster spec always takes
precedence, so management is handed over only once the inline entry is gone.
See [Migrating from inline managed roles](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/declarative_role_management/#migrating-from-inline-managed-roles-to-a-databaserole)
for the full procedure.

A `DatabaseRole` does not support `ensure: absent`: where the inline
`managed.roles` stanza drops a role by setting `ensure: absent`, a
`DatabaseRole` instead relies on the `databaseRoleReclaimPolicy` field. Delete
the resource with `databaseRoleReclaimPolicy: delete` to drop the role from
PostgreSQL, or keep the default `retain` to leave the role in place.

#### Safe primary election

Starting from version 1.30.0, EDB Postgres® AI for CloudNativePG™ Cluster coordinates primary promotion
through a per-cluster Kubernetes `Lease`, ensuring that at most one instance
promotes itself at any given time. The behavior is enabled automatically and
requires no configuration; the lease timings can optionally be tuned via
`.spec.primaryLease` (see ["Safe primary election"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/failover/#safe-primary-election)).

> **Warning**
>
> This feature requires the operator to manage `Lease` objects in the
> `coordination.k8s.io` API group. The bundled operator manifest and the Helm
> chart grant the required permissions automatically. If you manage the
> operator's RBAC yourself, you must add the `create`, `delete`, `get`, `list`,
> `update` and `watch` verbs on `leases` in the `coordination.k8s.io` API group
> before upgrading, otherwise primaries will be unable to promote. The `delete`
> verb is needed when a `Cluster` is recreated over the resources left behind by
> a previous one, for example by a backup tool. The API server only lets the
> operator adopt the leftover `Lease` if it can delete it. When the `Cluster` is
> restored over orphan PVCs, the operator deletes the `Lease` along with the
> orphan Pods instead, and creates a new one.

#### Operator-to-instance authentication (`GHSA-7qwx-x8ff-3px9`)

Starting from version 1.30.0, the operator authenticates its calls to the
sensitive endpoints of the instance manager's status port (backup,
`pg_controldata`, partial WAL archive, and instance-manager upgrade) by pinning
an in-memory client certificate. This is enabled automatically and requires no
configuration. Status, health, and probe endpoints remain unauthenticated.
This protection has a hard requirement: the status port **must** be served
over TLS, which has been the default since v1.24. This hardening is not
backported; on releases earlier than 1.30.0, continue to restrict the status
port (TCP 8000) with a `NetworkPolicy`, which remains its security boundary
there. See
[Operator-to-instance authentication](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/security/#operator-to-instance-authentication)
for details.

#### Metrics exporter privilege separation (`CVE-2026-44477`)

This applies only if you are upgrading from a release **older than 1.29.1,
1.28.3, or 1.25.8** (for example 1.29.0, 1.28.2, 1.25.7, or any earlier
version); installations already on 1.29.1, 1.28.3, 1.25.8, or later already
have this change.

The fix for `CVE-2026-44477` / `GHSA-423p-g724-fr39` makes the metrics exporter
authenticate as a dedicated `cnp_metrics_exporter` role with `pg_monitor`
privileges only, instead of the `postgres` superuser.

Custom monitoring queries that read user-owned tables, or use
`target_databases: '*'` against databases where `PUBLIC` `CONNECT` has been
revoked, need explicit `GRANT` statements to `cnp_metrics_exporter`.
See ["Custom query privileges and safety"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/monitoring/#custom-query-privileges-and-safety)
and ["Manually creating the metrics exporter role"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/monitoring/#manually-creating-the-metrics-exporter-role)
in the monitoring documentation.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
