---
title: EDB CloudNativePG Cluster 1.28.7 release notes
product: EDB Postgres® AI for CloudNativePG™ Cluster
version: 1.31.0
url: https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/rel_notes/1_28_7_rel_notes/
lastModified: 2026-12-15T05:52:20Z
---

# EDB CloudNativePG Cluster 1.28.7 release notes

Released: 10 December 2026

This release of EDB Postgres® AI for CloudNativePG™ Cluster includes the following:

## Highlights

**PostgreSQL 19 support**: added support for PostgreSQL 19. The default
operand image doesn't change, it stays `18.7-standard-ubi9`.
([#12166](https://github.com/cloudnative-pg/cloudnative-pg/pull/12166))

**`.spec.smartStopDelay` is removed**: the field only migrated clusters from
1.18, which has been EOL since June 2024. Manifests that still set it must
drop it. (CNP-9748)

The 1.28 CRDs now match the 1.31 schema. The CRDs are shared by operators of
different versions, and a 1.28 CRD without the 1.31 fields made the API server
prune them, so a 1.31 operator running next to a 1.28 one lost data. 1.28
ignores the new fields and doesn't reconcile `DatabaseRole`, which stays
inert. The API server now stores `immediateShutdownTimeout: 30` on every
`Cluster`, which 1.28 doesn't read. The `.spec.postgresql.extensions` list is
now merged by `name` in server-side apply, and `name` is limited to 59
characters. (CNP-9748)

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Added an admission webhook warning for values of the <code>k8s.enterprisedb.io/skipEmptyWalArchiveCheck</code> annotation other than <code>enabled</code>
or <code>disabled</code>, which were silently ignored.
</summary><p>Contributed by @ManasBhole.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11968">#11968</a></td></tr>
<tr><td><code>kubectl cnp status</code> now shows readable labels for the <code>Instance Sidecar Injection</code>, <code>Instance Job Sidecar Injection</code> and <code>Metrics</code> plugin
capabilities, instead of the raw enumeration names.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12140">#12140</a></td></tr>
<tr><td><code>kubectl cnp promote</code> now handles a switchover in progress: it refuses to
promote an instance other than the target, and promoting the current primary
requires <code>--force</code>, which cancels the switchover and returns to the current
primary.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11956">#11956</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12040">#12040</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12067">#12067</a></td></tr>
<tr><td><details><summary><code>kubectl cnp promote</code> now refuses an instance whose Pod is not ready, with or
without <code>--force</code>, when no switchover or failover is in progress.
</summary><p>Before, a switchover to such an instance left the cluster without a primary,
for example with the previous primary of a switchover that has just completed.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12066">#12066</a></td></tr>
</tbody></table>

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary><code>GHSA-725c-v6f3-3fwv</code>: password verifiers kept out of the logs
</summary><p>fixed <code>bootstrap.initdb.import</code> of type <code>monolith</code> with a non-empty <code>roles</code>
list, which wrote the PostgreSQL password verifiers (SCRAM-SHA-256 or md5) of
all the user-created roles of the source, selected or not, to the logs of the
import. The import no longer logs them and runs the statements that carry a
password with PostgreSQL logging suppressed. That suppression, also used for
managed roles and the passwords sourced from Secrets, now covers duration,
sampled and parse tree logging too. If such an import ran on an affected
version and its logs were retained, change the passwords of all the source
roles that have one, and of the imported roles on the destination, and purge
the logs.</p>
</details></td><td><a href="https://github.com/EnterpriseDB/cloud-native-postgres/security/advisories/GHSA-725c-v6f3-3fwv">GHSA-725c-v6f3-3fwv</a></td></tr>
<tr><td><details><summary>Hardened the <code>Pooler</code> configuration: newlines and <code>NUL</code> bytes in <code>.spec.pgbouncer.authQuery</code>, in the <code>auth_user</code> name and in the names of <code>.spec.pgbouncer.parameters</code> can no longer inject settings into <code>pgbouncer.ini</code>.
</summary><p>A parameter name that cannot be a valid setting now makes the PgBouncer
configuration fail to build, instead of being written to the file. The webhook
already rejects names that are not allowed.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12011">#12011</a></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Fixed an endless rollout loop, and backups that never started, when an
admission webhook rewrites the container images of instance Pods, for example
to use a registry mirror.
</summary><p>An image changed directly on a running Pod no longer triggers a rollout.
Contributed by @Vince-Chenal.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12012">#12012</a></td></tr>
<tr><td><details><summary>Fixed a failover started when all the Pods of a cluster are deleted at once,
which could elect a replica that was just recreated, possibly without the last
WAL of the primary.
</summary><p>A pending failover is now canceled, with a <code>FailoverCancelled</code> event, when no
instance is ready and the Pod of the current primary exists, so the primary
starts again.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11940">#11940</a></td></tr>
<tr><td><details><summary>Fixed an instance shutdown that could hang for up to <code>.spec.stopDelay</code>.
</summary><p>A <code>postmaster.pid</code> left by a previous container can contain the PID of a live
process that is not PostgreSQL, and the shutdown signaled that process and
waited for it.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11992">#11992</a></td></tr>
<tr><td>Fixed the <code>min</code> and <code>max</code> values of the <code>cnp_collector_sync_replicas</code> metric,
which were reported as 0 for clusters configured through <code>.spec.postgresql.synchronous</code>.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11979">#11979</a></td></tr>
<tr><td><details><summary>Fixed failover logical replication slots left on a former primary after a
switchover or failover, which stopped the slot sync worker and retained WAL.
</summary><p>The operator now drops them on replicas, so PostgreSQL recreates them
(PostgreSQL 17 or later, with <code>synchronizeLogicalDecoding</code>). Contributed by
@jmealo.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/9998">#9998</a></td></tr>
<tr><td><details><summary>Fixed <code>kubectl wait --for=condition=Ready</code> succeeding right after a spec
change, before the operator had processed it.
</summary><p>The <code>Ready</code> condition of a <code>Cluster</code> now sets <code>observedGeneration</code>.
Contributed by @GellertBabel.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11560">#11560</a></td></tr>
<tr><td><details><summary>Fixed the failover quorum allowing a failover that could lose acknowledged
transactions.
</summary><p>The <code>FailoverQuorum</code> status was published before the synchronous standbys had
caught up with the primary, for example after a promotion. It now stays empty,
so no failover is allowed, until enough standbys have flushed the current WAL
position.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12023">#12023</a></td></tr>
<tr><td><details><summary>Fixed a failover being denied after a standby restarts, when failover quorum
is enabled.
</summary><p>The restart emptied the <code>FailoverQuorum</code> status, although the synchronous
standbys were the same, and the operator allows no failover while it is empty.
A primary that failed in that window was not replaced.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12123">#12123</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12154">#12154</a></td></tr>
<tr><td>Fixed reconciliation stopping with <code>unrecognized configuration parameter</code> when <code>failoverQuorum</code> is enabled, <code>dataDurability</code> is <code>preferred</code> and no replica is
healthy, which prevented the creation of the replica slot and the replica from
starting.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12039">#12039</a></td></tr>
<tr><td><details><summary>Fixed the validation of <code>standbyNamesPre</code> and <code>standbyNamesPost</code>: the webhook
now rejects the <code>*</code> entry when failover quorum is enabled, as the operator
cannot evaluate the quorum rule and a failover could lose acknowledged
transactions.
</summary><p>Existing clusters get a warning.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12063">#12063</a></td></tr>
<tr><td><details><summary>Fixed the default of <code>.spec.smartShutdownTimeout</code> when operators of different
versions share the same CRDs, for example in namespaced installations.
</summary><p>The operator now applies its own default (180 seconds in 1.30 and 1.28), and
the CRD no longer declares one, so a CRD from a newer release cannot change
it.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12064">#12064</a></td></tr>
<tr><td><details><summary>Fixed the server, replication and pooler certificates staying signed by the
previous CA after the CA of the cluster is replaced, for example when its
secret is deleted.
</summary><p>The cluster looked healthy until the operator restarted, and then the operator
could no longer read the status of the instances. The certificates are now
renewed when the CA changes. The certificate of the operator webhook is
renewed in the same way when the operator CA is replaced.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12118">#12118</a></td></tr>
<tr><td><details><summary>Fixed the <code>kubectl cnp</code> help examples of <code>fio</code>, <code>pgadmin4</code> and <code>pgbench</code>,
which used the binary name <code>kubectl-cnp</code> and the old <code>pgadmin</code> command name.
</summary><p>Contributed by @Utkarsh-sharma47.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/10944">#10944</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
