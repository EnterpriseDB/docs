---
title: Failure Modes
product: EDB Postgres® AI for CloudNativePG™ Cluster
version: 1.31.0
url: https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/failure_modes/
lastModified: 2026-12-10T16:32:34Z
---

# Failure Modes

> **Note**
>
> In previous versions of EDB Postgres® AI for CloudNativePG™ Cluster, this page included specific failure
> scenarios. Since these largely follow standard Kubernetes behavior, we have
> streamlined the content to avoid duplication of information that belongs to the
> underlying Kubernetes stack and is not specific to EDB Postgres® AI for CloudNativePG™ Cluster.

EDB Postgres® AI for CloudNativePG™ Cluster adheres to standard Kubernetes principles for self-healing and
high availability. We assume familiarity with core Kubernetes concepts such as
storage classes, PVCs, nodes, and Pods. For EDB Postgres® AI for CloudNativePG™ Cluster-specific details,
refer to the ["Postgres Instance Manager" section](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/instance_manager/), which
covers startup, liveness, and readiness probes, as well as the
[self-healing](#self-healing) section below.

> **Note: Important**
>
> If you are running EDB Postgres® AI for CloudNativePG™ Cluster in production, we strongly recommend
> seeking [professional support](https://cloudnative-pg.io/support/).

## Self-Healing

### Primary Failure

If the primary Pod fails:

- The operator promotes the most up-to-date standby with the lowest replication
  lag.
- The `-rw` service is updated to point to the new primary.
- The failed Pod is removed from the `-r` and `-rw` services.
- Standby Pods begin replicating from the new primary.
- The former primary uses `pg_rewind` to re-synchronize if its PVC is available;
  otherwise, a new standby is created from a backup of the new primary.

### Standby Failure

If a standby Pod fails:

- It is removed from the `-r` and `-ro` services.
- The Pod is restarted using its PVC if available; otherwise, a new Pod is
  created from a backup of the current primary.
- Once ready, the Pod is re-added to the `-r` and `-ro` services.

## Manual Intervention

For failure scenarios not covered by automated recovery, manual intervention
may be required.

> **Note: Important**
>
> Do not perform manual operations without [professional support](https://cloudnative-pg.io/support/).

### Rebuilding a Diverged Replica

In rare cases, after a failover, a replica may have replayed more WAL than the
replica that was promoted. Such a replica cannot follow the new primary.
EDB Postgres® AI for CloudNativePG™ Cluster detects it and contains it: it removes the replica from the `-r`
and `-ro` services, excludes it from promotion, and fences it. It also sets the
`ReplicasHealthy` condition of the `Cluster` to `False` and raises a
`ReplicaDiverged` event. The primary keeps running.

If the primary is then lost and only diverged replicas are left, no instance
can be promoted. EDB Postgres® AI for CloudNativePG™ Cluster reports it with the `NoPromotableInstance`
condition of the `Cluster`, which lists the diverged instances.

To bring the replica back, rebuild it from the current primary with the
[`cnp` plugin](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/kubectl-plugin/#destroy):

```sh
kubectl cnp destroy CLUSTER INSTANCE
```

The operator keeps the replica fenced until it is rebuilt or removed. If you
lift the fence, the operator applies it again on the next reconciliation.
A fence on the whole cluster (`*`) is left untouched by the operator and stays
in place while you rebuild the replica.

In a replica cluster, a diverged instance is also removed from the `-r` and
`-ro` services, but the operator does not report or fence it.

### Disabling Reconciliation

The `k8s.enterprisedb.io/reconciliationLoop` annotation allows you to temporarily disable
the reconciliation loop for EDB Postgres® AI for CloudNativePG™ Cluster resources. When set to `"disabled"`,
the operator will stop processing updates for the annotated resource, preventing
any automated changes or self-healing actions.

Use this annotation **with extreme caution** and only during emergency
operations.

> **Warning**
>
> This annotation should be removed as soon as the issue is resolved. Leaving
> it in place prevents the operator from managing the annotated resource. On a
> Cluster, this includes self-healing actions and failover.

The following resources support this annotation:

- **Cluster**: Disables reconciliation of the PostgreSQL cluster
- **Backup**: Disables reconciliation of backup operations

Example usage:

```yaml
metadata:
  name: cluster-example-no-reconcile
  annotations:
    k8s.enterprisedb.io/reconciliationLoop: "disabled"
spec:
  # ...
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
