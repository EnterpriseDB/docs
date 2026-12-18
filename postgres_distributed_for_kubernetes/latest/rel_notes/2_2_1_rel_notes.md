---
title: EDB Postgres® AI for CloudNativePG™ Global Cluster 2.2.1 release notes
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 2.2.1
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/rel_notes/2_2_1_rel_notes/
lastModified: 2026-12-17T15:36:55Z
---

# EDB Postgres® AI for CloudNativePG™ Global Cluster 2.2.1 release notes

Released: 16 December 2026

## Upgrade notes

- If cert-manager runs with the `--enable-certificate-owner-ref` flag, or you may turn it on later, run the one-time step in [Certificates not renewed with cert-manager owner references](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/trouble_shooting/#certificates-not-renewed-with-cert-manager-owner-references) right after the upgrade. Without it, the certificates of EDB Postgres® AI Distributed (PGD) groups created before version 2.2.1 fail to renew.
- If an initial PGD group is in the `PGD - Waiting for node discovery` phase when the operator is upgraded, the operator deletes its `<group>-bootstrap` Job.
- If you set `POSTGRES_TIMEOUT=0`, set a positive value before you upgrade: the operator now refuses to start with 0. With 0, every operator query already failed at once.
- After the upgrade, a data node whose own catalog disagrees with its PGD group about the connection manager scheme gets its readiness probe corrected, which recreates its pod once.

## Supported versions

- Kubernetes: 1.34, 1.35, 1.36, and 1.37
- PostgreSQL: 18, 17, 16, 15, and 14
- The tested PG4K version is v1.28.7
- Update the default PGD image to PostgreSQL 18.7 and PGD 6.5.1 expanded (image `postgresql-pgd:18.7-pgd651-expanded-ubi9`)

This release of EDB Postgres® AI for CloudNativePG™ Global Cluster includes the following:

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Bump the go version to v1.27.5</td></tr>
<tr><td>Bump golang.org/x/crypto to v0.60.0</td></tr>
<tr><td>Bump golang.org/x/net to v0.64.0</td></tr>
<tr><td>Bump grpc go module version to v1.85.1</td></tr>
<tr><td>Update the operator base image to ubi-micro 9.9</td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>A rolling update can take about 10–20 seconds longer per node when the Raft consensus has no spare voting node (3 or 4 voting nodes): the operator restarts the next node only after the restarted one has rejoined the Raft consensus. Meanwhile the PGD group shows <code>PGD - Restart held, raft has no spare member</code>.</td></tr>
<tr><td>The <code>GlobalRaftHealthy</code> and <code>LocalRaftHealthy</code> conditions stay <code>False</code> until the Raft leader has heard from every voting node within one heartbeat interval, and name the silent nodes. They are also <code>False</code> while the operator can't ask the Raft leader, for example during an election. For the first 5 minutes that <code>GlobalRaftHealthy</code> is <code>False</code>, the completed Jobs of the PGD group are kept, so their logs stay available. <code>LocalRaftHealthy</code> counts too when the PGD group uses local routing.</td></tr>
<tr><td><code>status.pgd.raftConsensusLastChangedStatus</code> reports <code>WARNING</code> while a voting node is reachable but doesn't follow the Raft leader, and <code>CRITICAL</code> when fewer than a majority of the voting nodes follow it.</td></tr>
<tr><td>Only voting nodes count toward the Raft quorum. A PGD group that needed its subscriber-only or joining nodes to reach a majority shows <code>GlobalRaftConsensusCritical</code> until enough voting nodes are back. Restarting a joining, parting or subscriber-only node is no longer delayed.</td></tr>
<tr><td>Nodes added with the <code>physical</code> join method become available about 20 seconds sooner.</td></tr>
<tr><td>A physical join checks the global Raft consensus twice, one heartbeat interval plus 500 ms apart, before it starts, so it takes about 7 seconds longer. It no longer starts while a voting node has just stopped, for example right after another node joined.</td></tr>
<tr><td>The join request of a physical join now waits up to 60 seconds for the Raft consensus to commit it, instead of 20 seconds, so a short leader election no longer fails the join.</td></tr>
<tr><td>A PGD group that joins another location no longer fails its bootstrap Job when a join request timed out and committed later: the Job now waits for that join to complete instead of sending another one.</td></tr>
<tr><td><a href="https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/trouble_shooting/#physical-join">Troubleshooting</a> now explains how to recover from a physical join that failed after the non-retriable step started: delete the Cluster of the node. The physical join Job log and the troubleshooting hint of the <code>PGD - Failed in physical join job</code> phase now say so too. The retries of such a Job no longer log that it failed before the non-retriable step, which pointed to deleting the Job instead.</td></tr>
<tr><td>An initial PGD group (<code>parentGroup.create: true</code>) ignores its <code>discovery</code> section: it no longer runs the <code>&lt;group>-bootstrap</code> discovery Job or shows the <code>PGD - Waiting for node discovery</code> phase.</td></tr>
<tr><td>The Jobs that add a node with the <code>physical</code> join method, join a PGD group to another location, or restore a PGD group now use the operator's <code>POSTGRES_TIMEOUT</code>; before, they always used 15 seconds.</td></tr>
<tr><td><code>hostSuffix</code> and <code>domain</code> in <code>spec.connectivity.dns</code> can no longer be changed after the PGD group is created. Earlier versions accepted the change by mistake, and it could leave the PGD group unable to replicate. The webhook now rejects it.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>A Service with <code>updateStrategy: replace</code> is no longer recreated on every change under <code>spec.connectivity</code>. It is recreated only when the labels, annotations or spec of its own template change. Other changes, such as <code>tls.serverCert.certManager.spec.dnsNames</code> or another Service's template, leave it as is. The operator records this in the new <code>k8s.pgd.enterprisedb.io/serviceTemplateHash</code> annotation; after the upgrade it adds the annotation in place, without recreating the Service. A Service whose <code>spec.connectivity</code> changes before it has the annotation, for example together with the operator upgrade, is recreated once.</td></tr>
<tr><td>A change under <code>spec.connectivity</code> no longer updates the Services whose own template did not change, with either update strategy. A change under <code>spec.inheritedMetadata</code> updates the Services in place, including the <code>replace</code> Services. The Services no longer have the <code>k8s.pgd.enterprisedb.io/hash</code> annotation: the operator removes it when it adds <code>k8s.pgd.enterprisedb.io/serviceTemplateHash</code>.</td></tr>
<tr><td>When the operator patches the proxy, proxy-read, group and node Services, it now keeps the labels, annotations and finalizers that others added, such as the <code>service.kubernetes.io/load-balancer-cleanup</code> finalizer of a cloud controller. As a result, a label or annotation removed from a <code>patch</code> Service template, or from the inherited metadata, now stays on the Service; see <a href="https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/connectivity/">Connectivity</a>.</td></tr>
<tr><td>PGD groups no longer fail to issue their server and replication certificates when cert-manager runs with the <code>--enable-certificate-owner-ref</code> flag. The operator now creates the certificate Secrets with an owner reference to the PGDGroup that is not a controller reference (<code>controller: false</code>).</td></tr>
<tr><td>A new PGD group running PGD 6.3 or later no longer recreates its first data node to switch the connection manager readiness probe from HTTPS to HTTP. The probe now starts on HTTP, the scheme PGD serves on a group it creates.</td></tr>
<tr><td>A data node left NotReady by a stale connection manager probe scheme is now recreated also when a service mesh rewrites the probes of the pod.</td></tr>
<tr><td>Restoring a PGD group under the name of the source group no longer reads the PGD metadata of the source before the restore cleans it.</td></tr>
<tr><td>A physical join no longer fails with <code>Could not establish consensus leader</code> when it starts right after another node joined or restarted. The join now waits until the Raft consensus can accept requests. While it waits, the physical join Job logs <code>held back: the raft consensus of the target node cannot commit</code>. See <a href="https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/trouble_shooting/#physical-join">Physical join</a>.</td></tr>
<tr><td>A physical join into a PGD group with a single node no longer starts before the global Raft consensus is ready.</td></tr>
<tr><td>A rolling update no longer restarts the next node before the restarted one has rejoined the Raft consensus. That restart could leave the Raft consensus without a quorum.</td></tr>
<tr><td>A rolling update no longer restarts the next node before the restarted one has settled while a node of another PGD group doesn't answer. That node blocked the Raft details query, and without them the operator skipped the wait.</td></tr>
<tr><td>A PGD group that joins another location through a load-balanced <code>discovery</code> connection string, for example the <code>&lt;group>-group</code> service of another group, no longer fails the join or creates its node group twice. A node group created twice left PGD failing with <code>replication set ... already exists</code>.</td></tr>
<tr><td>An initial PGD group whose <code>discovery</code> section lists a group that joins with <code>groupJoinMethod: physical</code> no longer stays in <code>PGD - Waiting for node discovery</code> during bootstrap.</td></tr>
<tr><td>A PGD group using the <code>physical</code> join method no longer fails with <code>no eligible target node found</code> when a <code>discovery</code> entry reaches a witness node, for example through the <code>&lt;group>-group</code> service of another group. The join now uses a data node of that group instead.</td></tr>
<tr><td>When a node stops answering, the Jobs that add a node or join a PGD group to another location now retry after <code>POSTGRES_TIMEOUT</code> instead of hanging for up to 5 minutes, and the operator no longer stops reconciling the PGD group for up to about 2 hours.</td></tr>
<tr><td>A single node that drops network packets no longer makes the <code>GlobalRaftHealthy</code> and <code>LocalRaftHealthy</code> conditions report the Raft consensus of the whole PGD group as unknown.</td></tr>
<tr><td>The operator now reads and writes connection strings the same way libpq does. Values with spaces, quotes, or backslashes, for example a password in <code>spec.pgd.discovery</code>, the superuser password, or <code>spec.pgd.databaseName</code>, no longer break the connections and <code>interface_connstr</code> that the operator builds, and joining another location no longer copies wrong parameters from a remote node's <code>interface_connstr</code>.</td></tr>
<tr><td><details><summary>After an upgrade from PGD 5, a data node could stay NotReady</summary><p>its connection manager served HTTPS while the readiness probe used HTTP. The
operator now reads the connection manager scheme from each node's own catalog.</p></details></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
