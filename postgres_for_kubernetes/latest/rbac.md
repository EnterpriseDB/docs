---
title: RBAC for Users
product: EDB Postgres® AI for CloudNativePG™ Cluster
version: 1.31.0
url: https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/rbac/
lastModified: 2026-12-10T16:32:34Z
---

# RBAC for Users

Human Database Administrators (DBAs) who inspect Clusters and connect to
PostgreSQL do not need to administer the Kubernetes platform. Granting them
`cluster-admin` gives unrestricted access to every API group in every
namespace, which is far more than the job requires. Instead, grant a narrowly
scoped, namespaced set of permissions, distinct from both platform
administrators and the operator's own service account (described in the
[Security](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/security/#role-based-access-control-rbac) page).

This page describes a read-only persona, and the editor roles for automation
(CI/CD, GitOps controllers, platform tooling) that needs to write EDB Postgres® AI for CloudNativePG™ Cluster
resources in a namespace without `cluster-admin`. Granting write access to
EDB Postgres® AI for CloudNativePG™ Cluster resources is a high-privilege decision, covered in
[RBAC on Custom Resources](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/security/#rbac-on-custom-resources).

## Available roles

The operator manifest installs `postgresql-operator-viewer-role`, a `ClusterRole` that grants
read-only access to every resource in the `postgresql.k8s.enterprisedb.io`,
`barmancloud.cnpg.io` and `klio.k8s.enterprisedb.io` API groups, including those added in
future releases. The Barman Cloud and Klio plugins are included because they
are EDB Postgres® AI for CloudNativePG™ Cluster projects, maintained alongside the operator. Rules for a group
that is not installed have no effect. The role does not cover third-party
plugins, and it covers only custom resources, so a DBA needs more than this role
to diagnose a Cluster.

> **Warning**
>
> `postgresql-operator-viewer-role` comes with the operator manifest, not with the Helm
> chart. If you install with Helm, the role does not exist in your cluster:
> the chart ships its own view ClusterRole instead (for example,
> `postgresql-operator-cloudnative-pg-view` for a release named `cnp`), which covers only
> the `postgresql.k8s.enterprisedb.io` group, not the Barman Cloud and Klio plugins. You
> can aggregate it into `view`, `edit` and `admin` with the
> `rbac.aggregateClusterRoles` value, which also aggregates the chart's edit
> role into `edit` and `admin`, giving them write access to EDB Postgres® AI for CloudNativePG™ Cluster
> resources. To get `postgresql-operator-viewer-role` with Helm, apply it from the operator
> manifest. The samples below do not depend on it.

EDB Postgres® AI for CloudNativePG™ Cluster also provides sample manifests that complete the persona. They
are split into separate roles so that each sensitive permission can be granted
(and revoked) on its own. Each sample contains an example `RoleBinding`.

| Sample                                                                                                                                                                                                    | Role                                  | Grants                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`rbac-dba-viewer.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/postgres_for_kubernetes/1/samples/rbac-dba-viewer.yaml)           | `postgresql-operator-dba-viewer`      | Self-contained read-only persona: EDB Postgres® AI for CloudNativePG™ Cluster, Barman Cloud and Klio resources, plus the Kubernetes objects needed to diagnose a Cluster (Pods and their logs, events, Services, ConfigMaps, PersistentVolumeClaims, Jobs, PodDisruptionBudgets, VolumeSnapshots, StatefulSets and leases). It also grants `get` on `pods/proxy`, which `kubectl cnp status` uses. |
| [`rbac-dba-portforward.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/postgres_for_kubernetes/1/samples/rbac-dba-portforward.yaml) | `postgresql-operator-dba-portforward` | Optional. `kubectl port-forward`, to open a local tunnel to PostgreSQL.                                                                                                                                                                                                                                                                                                                            |
| [`rbac-dba-app-secret.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/postgres_for_kubernetes/1/samples/rbac-dba-app-secret.yaml)   | `postgresql-operator-dba-app-secret`  | Optional. `get` on one named application credential Secret.                                                                                                                                                                                                                                                                                                                                        |

Instead of `postgresql-operator-dba-viewer`, you can combine `postgresql-operator-viewer-role` with the
Kubernetes built-in `view` role, which already covers most of the objects
above (and excludes Secrets), and add only what is missing.

Bind the `ClusterRole` objects with a `RoleBinding` (not a
`ClusterRoleBinding`) to limit the access to a single namespace. A Klio
`Server` is not necessarily in the same namespace as the `Cluster` that uses
it: if yours is not, bind `postgresql-operator-dba-viewer` in the namespace of the `Server`
too.

> **Warning**
>
> Kubernetes RBAC cannot select Pods by label, so these roles apply to every
> Pod in the namespace where they are bound, not only to PostgreSQL Pods. In
> particular, `get` on `pods/proxy` in `postgresql-operator-dba-viewer` allows HTTP `GET`
> requests to any port of any Pod in that namespace, and
> `postgresql-operator-dba-portforward` allows a tunnel to any Pod. Bind the roles only in
> namespaces that hold databases, and avoid sharing those namespaces with
> unrelated workloads.

`postgresql-operator-dba-viewer` deliberately does not grant:

- any write verb, on any resource
- any access to `secrets`
- `pods/exec` and `pods/attach`: Kubernetes RBAC handles subresources
  independently, so `pods/portforward` can be granted without giving a shell
  inside the database containers
- cluster-scoped resources such as `nodes`, which require a `ClusterRoleBinding`

> **Warning**
>
> Do not grant `list` or `watch` on `secrets`: both return the content of
> every Secret in the namespace, including the superuser, CA and replication
> credentials. The `postgresql-operator-dba-app-secret` sample grants only `get` on a named
> Secret. As the names are fixed, it must be maintained whenever Clusters are
> created or deleted. If you automate the Cluster lifecycle, consider
> granting no Secret access at all.

## What works with `postgresql-operator-dba-viewer`

The table below is derived from the Kubernetes API calls made by each
`kubectl cnp` command:

| Command                       |      `postgresql-operator-dba-viewer`      | Notes                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | :----------------------------------------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kubectl cnp status`          |               Yes, with gaps               | Needs `get` on `pods/proxy`. Two parts of the output run `kubectl exec`, so they need `pods/exec`: the database `Size` line, and, with `-v -v`, the PostgreSQL configuration and HBA rules. Without it, those parts report that the permission is missing, and the rest of the output is unaffected.     |
| `kubectl cnp logs cluster`    |                     Yes                    |                                                                                                                                                                                                                                                                                                          |
| `kubectl cnp report cluster`  |                     Yes                    | Includes events, Pods, Jobs and PVCs.                                                                                                                                                                                                                                                                    |
| `kubectl cnp psql`            |                     No                     | It runs `kubectl exec`, which needs `create` on `pods/exec`.                                                                                                                                                                                                                                             |
| `kubectl cnp backup`          |                     No                     | It creates a `Backup` resource, which is a write operation.                                                                                                                                                                                                                                              |
| `kubectl cnp report operator` |                     No                     | It first lists the operator `Deployment` in the operator namespace, and fails without `list` on `deployments` there, which this role does not grant. With that permission, it collects the rest (Pods, ConfigMaps, events, webhook configurations) on a best-effort basis, skipping what is not allowed. |
| `kubectl exec` (Pod shell)    |                     No                     | Needs `create` on `pods/exec`.                                                                                                                                                                                                                                                                           |
| `kubectl port-forward`        | With `postgresql-operator-dba-portforward` | Then connect with any PostgreSQL client.                                                                                                                                                                                                                                                                 |

Commands that change the state of a Cluster (`restart`, `promote`, `fence`,
`hibernate`, `maintenance`, and so on) are out of scope for a read-only
persona.

## Trying a role with impersonation

You can check what a role grants without creating a real user, by running
`kubectl` as a user and group through Kubernetes
[impersonation](https://kubernetes.io/docs/reference/access-authn-authz/user-impersonation/).
This requires an account allowed to impersonate, such as a cluster administrator.

Bind the role to a group in the namespace of your `Cluster`, as in the example
`RoleBinding` of the sample, and then pass the user and the group to `kubectl`
(`jane` and `dbas` are placeholders):

```sh
kubectl apply -f rbac-dba-viewer.yaml
kubectl --as=jane --as-group=dbas -n default get clusters
kubectl --as=jane --as-group=dbas -n default get pods
```

The plugin accepts the same flags, but `kubectl` requires them after the plugin
name:

```sh
kubectl cnp status cluster-example --as=jane --as-group=dbas
kubectl cnp logs cluster cluster-example --as=jane --as-group=dbas
```

> **Warning**
>
> Two plugin commands do not pass these flags on. `kubectl cnp psql` runs
> `kubectl exec` without them, and `kubectl cnp report` collects logs (with
> `--logs`) without them. Both run with your own identity, so they succeed
> even when the role does not allow them: do not use them to try a role.

A request that the role does not allow fails with a `Forbidden` error, for
example:

```sh
kubectl --as=jane --as-group=dbas -n default delete cluster cluster-example
kubectl --as=jane --as-group=dbas -n default get secrets
```

To ask the API server directly, without running the command, use
`kubectl auth can-i`:

```sh
kubectl auth can-i get clusters.postgresql.k8s.enterprisedb.io -n default --as=jane --as-group=dbas
kubectl auth can-i delete clusters.postgresql.k8s.enterprisedb.io -n default --as=jane --as-group=dbas
kubectl auth can-i create pods --subresource=exec -n default --as=jane --as-group=dbas
```

The answer is `yes` for the first command, and `no` for the other two. Pass a
subresource with `--subresource`: `kubectl auth can-i` reads `pods/exec` as the
Pod named `exec`, so it checks `pods`, not the subresource.

> **Note**
>
> Use `kubectl auth can-i` only for namespaced resources. For cluster-scoped
> resources, it sends the current namespace and can report that a request is
> allowed when it is not: run a real request, as above, instead.

## Kubernetes RBAC and PostgreSQL authentication

For this persona, Kubernetes RBAC decides who can inspect a Cluster and who can
open a tunnel to it. It does not decide who can do what inside PostgreSQL. Once
connected, authentication, roles, client certificates, `pg_hba.conf` rules and
auditing remain entirely the responsibility of PostgreSQL.

## Aggregating `postgresql-operator-viewer-role` into `view`

If your users already hold the built-in `view` ClusterRole, which excludes
Secrets but cannot see custom resources, you can extend it with read access to
EDB Postgres® AI for CloudNativePG™ Cluster and plugin resources by adding the standard aggregation label to
`postgresql-operator-viewer-role`:

```sh
kubectl label clusterrole postgresql-operator-viewer-role \
  rbac.authorization.k8s.io/aggregate-to-view=true
```

Everyone bound to `view` then gains read access to those resources,
without any additional binding. This widens `view` for the whole cluster, so it
should be a deliberate decision of the platform team. With the Helm chart, use
the `rbac.aggregateClusterRoles` value instead, which labels the chart's own
view role, but also gives everyone bound to `edit` or `admin` write access to
EDB Postgres® AI for CloudNativePG™ Cluster resources through the chart's edit role. Do not apply the label to
`postgresql-operator-dba-viewer`, which would also give every `view` user access to
`pods/proxy`, leases and VolumeSnapshots.

## Editor roles for automation

The operator manifest also installs editor roles, for automation that needs
write access to `postgresql.k8s.enterprisedb.io` resources in a namespace. Bind them with a
`RoleBinding` to limit them to a single namespace.

| Role                                                                                                                                                                              | Grants                                                                                                                                                                           | Notes                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `postgresql-operator-editor-role`                                                                                                                                                 | Write access to `Cluster`, `Pooler`, `DatabaseRole`, `Backup`, `ScheduledBackup`, `Database`, `Publication`, `Subscription` and `ImageCatalog`, and `patch` on `clusters/status` | The aggregate role, counterpart of `postgresql-operator-viewer-role`. **High privilege**: write access to `Cluster`, `Pooler` or `DatabaseRole` is equivalent to PostgreSQL superuser access (see below).                                                                                                                             |
| `cnp-cluster-editor-role`, `cnp-backup-editor-role`, `cnp-scheduledbackup-editor-role`, `cnp-database-editor-role`, `cnp-publication-editor-role`, `cnp-subscription-editor-role` | Write access to one resource                                                                                                                                                     | Use them to grant less than `cnp-editor-role`. `cnp-cluster-editor-role` is **high privilege**, like `cnp-editor-role`.                                                                                                                                                                                                               |
| `postgresql-operator-databaserole-editor-role`                                                                                                                                    | Write access to `DatabaseRole`                                                                                                                                                   | **High privilege**: `superuser: true` and `inRoles` make it equivalent to PostgreSQL superuser access on the namespace. It also lets the instance Pods read any Secret of the namespace by name. See [RBAC on Custom Resources](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/security/#rbac-on-custom-resources). |
| `postgresql-operator-pooler-editor-role`                                                                                                                                          | Write access to `Pooler`                                                                                                                                                         | **High privilege**: `spec.template` is a full Pod specification, so it allows creating arbitrary Pods (see below), and `authQuery` runs arbitrary SQL.                                                                                                                                                                                |
| `cnpg-imagecatalog-editor-role`                                                                                                                                                   | Write access to `ImageCatalog`                                                                                                                                                   | **High privilege**: a `Cluster` runs the image its catalog names, so it controls the code that runs in the Pods of the `Cluster`s using the catalog in the namespace.                                                                                                                                                                 |
| `cnp-clusterimagecatalog-editor-role`                                                                                                                                             | Write access to `ClusterImageCatalog`                                                                                                                                            | **High privilege**: same as `ImageCatalog`, for the `Cluster`s of every namespace. It is cluster-scoped, so this role needs a `ClusterRoleBinding`, which users who cannot create one cannot use.                                                                                                                                     |

> **Warning**
>
> Write access to a `Cluster` or a `Pooler` is equivalent to the ability to
> create arbitrary Pods in the namespace. The operator creates the Pods with
> its own identity, so the user's own RBAC on Pods does not limit them. On a
> `Cluster`, the `k8s.enterprisedb.io/podPatch` annotation applies a JSON Patch to every
> instance Pod. On a `Pooler`, `spec.template` is a full Pod specification.
> With either, a user can run any image and command, use any
> ServiceAccount of the namespace, and mount any Secret, including the
> credentials of every Cluster. Only the Pod Security admission level of the
> namespace and other admission controls still apply to the resulting Pods.
> See [RBAC on Custom Resources](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/security/#rbac-on-custom-resources).

Write access to `Cluster` can also set `superuser` and `inRoles` through
[inline managed roles](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/declarative_role_management/#inline-managed-roles), so
`DatabaseRole` adds no privilege to `postgresql-operator-editor-role`. `postgresql-operator-editor-role` is
not a low-privilege role. To avoid the `Cluster`, `Pooler` and `DatabaseRole`
paths to superuser access, bind the single-resource roles for `Backup`,
`ScheduledBackup`, `Database`, `Publication` and `Subscription` instead. These
are not a hard boundary either: for example, `Database` can install any
extension available in the image, which is outside the control of the operator.
`FailoverQuorum` has no editor role: the operator writes it, and users already
read it through the viewer roles.

> **Warning**
>
> Like `postgresql-operator-viewer-role`, these roles come with the operator manifest, not
> with the Helm chart.

Most `kubectl cnp` commands that change a Cluster work with `postgresql-operator-editor-role`
alone: `backup` creates a `Backup`, and `restart`, `reload`, `fence`,
`hibernate` and `maintenance` patch the `Cluster`. `promote` and `restart` of a
single replica instance read the target Pod, so they need `get` on Pods, for
example from `postgresql-operator-dba-viewer`. Then `promote` patches `clusters/status`, and
`restart` deletes the Pod, which needs `delete` on Pods. Commands that open a
shell (`psql`, `exec`) need `create` on `pods/exec`, which no role or sample on
this page grants, and `port-forward` needs `postgresql-operator-dba-portforward`.

### Aggregating `postgresql-operator-editor-role` into `edit` and `admin`

As an alternative to widening the operator's own `postgresql-operator-manager` role, you can
aggregate `postgresql-operator-editor-role` into the built-in `edit` and `admin` roles:

```sh
kubectl label clusterrole postgresql-operator-editor-role \
  rbac.authorization.k8s.io/aggregate-to-edit=true \
  rbac.authorization.k8s.io/aggregate-to-admin=true
```

This is off by default. It gives everyone bound to `edit` or `admin`, in every
namespace, write access to the resources above, including `Cluster`, so it must
be an explicit decision of the platform team: every namespace admin can then
obtain superuser access to PostgreSQL and create Pods through the operator.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
