---
title: EDB Postgres® AI for CloudNativePG™ Global Cluster 2.1.0 release notes
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 2.2.1
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/rel_notes/2_1_0_rel_notes/
lastModified: 2026-12-10T22:26:47Z
---

# EDB Postgres® AI for CloudNativePG™ Global Cluster 2.1.0 release notes

Released: 16 September 2026

## Highlights

- The connection manager (proxy) services now route only to data nodes that have joined the EDB Postgres® AI Distributed (PGD) group and are active members, so a node that is still joining or has no routing no longer receives client traffic. Once a node is a member, its pod readiness probe reports the connection manager's `/connection/is-ready` endpoint instead of Postgres readiness.
- The operator no longer restarts a PGD node when the raft cannot spare a member. Both the parent raft and, for locally routed groups, the local subgroup raft must still reach quorum after losing one more member. Nodes that do not answer the raft or have not joined yet are not counted, and a held node does not block others in the same pass.
- With the fix of [CVE-2026-55769](https://github.com/cloudnative-pg/cloudnative-pg/security/advisories/GHSA-x8c2-3p4r-v9r6) in CloudNativePG `1.28.4` or later, `search_path` is now pinned to `pg_catalog, public, pg_temp` on every operator-issued connection. The PGD4K operator's mutation reconciler now scopes `search_path` to `public` for the duration of each `PGDGroup` mutation transaction, so unqualified `CREATE` statements in user-authored mutations continue to land in the intended schema instead of failing with a permission error.

## Upgrade notes

- PGD Essential is no longer supported. Image catalogs are generated for the expanded edition only, so no new `*-essential-ubi9` catalog is published and essential operand images are no longer tested. The operator does not reject an essential operand image, but a group running one is no longer on a supported configuration and should be moved to the matching expanded image.
- Data node pods are recreated once, node by node, during the upgrade: repointing the readiness probe at the connection manager changes the pod definition. The write leader is updated last, as for any other node configuration change. On a new group the repoint happens before the group is created and before any node joins it, and the group waits for every pending recreation to complete before joining a node, so no node is recreated while it is joining. A node added through a physical join is repointed while it is still hibernated and is not recreated at all.
- A data node pod reports `NotReady` while its connection manager has no route to serve — for example when the group loses raft consensus, or when the node is fenced with `route_fence`. Consequences:
- Node services are now created with `publishNotReadyAddresses=true` so the operator can reach a node whose connection manager is not ready. Existing node services are healed in place, keeping any externally assigned `LoadBalancer` IP. `publishNotReadyAddresses` is operator-managed on `nodeServiceTemplate`: any value supplied in the template is overridden with `true`.
- Pausing a `PGDGroup` waits for every data node to be ready, and readiness now observes the connection manager: the operator compares each CloudNativePG cluster's `ReadyInstances` against its `Spec.Instances`, so a fenced or route-less data node delays the pause of the group until it can serve again.
- A node is promoted to routable only once, and only a part demotes it automatically: a transient loss of the PGD status, or a routing switch between the local and the parent group, does not rewrite the pod definition. Disabling `enable_routing` on a group whose nodes are already routable therefore leaves their pods reporting `NotReady`, because the connection manager has no route to serve; see the [`disableConnMgrReadinessProbe` annotation](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/labels_annotations/#predefined-annotations) to demote them back to the Postgres readiness probe.
- The `nodeRoutable` promotion label is applied to a data node pod together with the connection manager readiness probe, when the pod is created. A promoted node therefore never appears in the connection manager services one restart before it can serve them, so upgrading the operator does not empty their endpoints. A parted node is demoted on the running pod, without a restart.

## Supported versions

- Kubernetes: 1.34, 1.35, and 1.36
- PostgreSQL: 18, 17, 16, 15, and 14
- The tested PG4K version is v1.28.4
- Update the default PGD image to PostgreSQL 18.6 and PGD 6.5.0 expanded (image `postgresql-pgd:18.6-pgd650-expanded-ubi9`)

This release of EDB Postgres® AI for CloudNativePG™ Global Cluster includes the following:

## Features

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>The operator log level can now be set from the operator's ConfigMap or Secret with the <code>OPERATOR_LOG_LEVEL</code> key, which overrides the log level configured in the operator deployment. Accepted values are <code>trace</code>, <code>debug</code>, <code>info</code>, <code>warn</code>, and <code>error</code>.</td></tr>
<tr><td>The labels and annotations of a <code>PGDGroup</code> are now inherited by the physical join job it creates, so the job is selected by the same label-based tooling — network policies, cost allocation, monitoring — as the rest of the group.</td></tr>
<tr><td>The group phase <code>Waiting for Connection Manager to be ready</code> now names the nodes whose connection manager is not live or not ready.</td></tr>
</tbody></table>

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Bump the go version to v1.27.1</td></tr>
<tr><td>Bump grpc go module version to v1.83.2</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>The raft consensus verdict of a group is now decided from the fullest view of the raft the operator can read, instead of whatever the first node to answer reported. Raft health is group-wide, so one reachable node is enough: a lagging, minority, just-restarted or unreachable node no longer keeps a recovered group stuck in a critical phase or blocks a node from joining.</td></tr>
<tr><td>A PGD group in a failed phase is now re-evaluated every 10 seconds rather than every 60, so a group that has already recovered stops reporting the failure sooner.</td></tr>
<tr><td>A change that rewrites the pod definition of a data node is now applied to one node at a time. CloudNativePG accepts a cluster change before it deletes the pod, and the operator read that short interval as "done" and moved on to the next node, taking two nodes down at once. The group reconciliation now waits until the rollout of the previous node is visible, so a rolling change takes longer but never overlaps.</td></tr>
<tr><td>A node added through a physical join now waits for a source node that is an active PGD member. On a freshly restored group the only candidate could still be in point-in-time recovery, and its promotion restart aborted the base backup mid-copy; every retry then failed on a tablespace directory that was no longer empty, leaving the joining node permanently stuck.</td></tr>
<tr><td>The physical join job now retries transient failures on its own, with a <code>BackoffLimit</code> of <code>3</code>, and is reported as <code>Failed</code> only once those retries are exhausted. See <a href="https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/trouble_shooting/#physical-join">Physical join</a> for what to do with a job that has failed.</td></tr>
<tr><td>The pods the operator manages for a group are now selected by their instance role. A completed initdb or physical-join job pod carries the same group and cluster labels and keeps its pod IP until it is cleaned up, so it could be picked instead of the instance pod, and the connection manager probe of that node pinned the group at <code>Waiting for Connection Manager to be ready</code>.</td></tr>
<tr><td>The output of <code>bdr_init_physical</code> is now streamed to the container log as it is produced, instead of being written to a file on the pod's ephemeral volume that was lost with the pod. Physical join failures can be diagnosed from the pod logs, including when the pod is killed.</td></tr>
<tr><td>A node is bootstrapped into a new group, or joined to an existing one, only once the raft of the parent group has a leader, has consensus, and has no other node mid-join. The join job verifies this on the join target itself, and the cross-location group bootstrap is guarded the same way, so the request reaches a node that can commit it.</td></tr>
<tr><td>The <code>manager group</code> subcommands — barman restore, join, remote join and group bootstrap — now write their logs and honor <code>--log-level</code> and <code>--log-destination</code>.</td></tr>
<tr><td>Deleting a region no longer stalls a physical join group. A node deleted while the operator was reconciling the group's nodes failed the whole reconcile, which then retried on the same missing node, and the group stopped making progress on its removal. Such a node is now skipped.</td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
