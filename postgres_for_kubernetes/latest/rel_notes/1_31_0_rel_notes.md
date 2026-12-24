---
title: EDB CloudNativePG Cluster 1.31.0 release notes
product: EDB Postgres® AI for CloudNativePG™ Cluster
version: 1.31.0
url: https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/rel_notes/1_31_0_rel_notes/
lastModified: 2026-12-15T05:52:20Z
---

# EDB CloudNativePG Cluster 1.31.0 release notes

Released: 10 December 2026

This release of EDB Postgres® AI for CloudNativePG™ Cluster includes the following:

## Highlights

Upgrading to 1.31.0 triggers a one-time rolling update of every cluster,
because two changes below modify the Pod definition: the liveness probe grace
period and the `ServiceAccount` token. Each change below has a section in
"Upgrading to 1.31.0" in the documentation.

**`CONNECT` is revoked from `PUBLIC` on the databases created by the
operator**: new clusters and new databases no longer accept connections from
every role. The operator revokes `CONNECT` from `PUBLIC` on `postgres`,
`template1`, and the application database of a cluster bootstrapped with
`initdb`, and on every database created from a `Database` resource. The
`cnp_metrics_exporter` role keeps `CONNECT` on all of them, so monitoring
continues to work. The `streaming_replica` role is granted `CONNECT` on
`postgres`. Any other role, such as a managed role, must own the database or
be granted `CONNECT`, for example with the `.spec.permissions` of a
`Database`. Existing databases are never changed, so an operator upgrade does
not change any privilege. A cluster bootstrapped with `recovery` or
`pg_basebackup` is changed only when the operator creates the application
database because the source does not have it. A `Pooler` with a custom
authentication method needs `CONNECT` on `postgres` for the role that runs its
`auth_query`. Grant it with SQL after the role exists, or set
`.spec.bootstrap.initdb.allowPublicConnectToPostgres` to `true` to keep
`CONNECT` for `PUBLIC` on `postgres`.
([#11976](https://github.com/cloudnative-pg/cloudnative-pg/pull/11976))

**`automountServiceAccountToken` is disabled on instance Pods**: the operator
now always sets `automountServiceAccountToken: false` on instance Pods, the
major upgrade `Job`, and the `ServiceAccount` it generates. Clusters now
comply by default with admission policies that forbid the automatic mounting
of the token. The containers that need access to the Kubernetes API still get
a token, through an explicit projected volume. Review any sidecar or tooling
in the instance Pods that depends on the automatic mount. A `ServiceAccount`
supplied through `serviceAccountName` is not changed. Clusters upgraded from a
previous release go through a one-time rolling update.
([#11115](https://github.com/cloudnative-pg/cloudnative-pg/pull/11115))

**Default `smartShutdownTimeout` is now 0 seconds**: the default of
`.spec.smartShutdownTimeout` changed from 180 to 0. New clusters skip the
smart shutdown phase and request a fast shutdown (still preceded by a
`CHECKPOINT`) as soon as a PostgreSQL Pod is terminated. The smart phase waits
for clients to disconnect. With long-lived application and pooler connections
it rarely completes, and it delays node drains and rolling updates. Existing
clusters keep the value already stored in their spec. To keep the previous
behavior, set `.spec.smartShutdownTimeout` to `180`.
([#11944](https://github.com/cloudnative-pg/cloudnative-pg/pull/11944),
[#12064](https://github.com/cloudnative-pg/cloudnative-pg/pull/12064))

**The legacy synchronous replication configuration is deprecated**: the method
based on `.spec.minSyncReplicas`, `.spec.maxSyncReplicas`, and
`.spec.postgresql.syncReplicaElectionConstraint` is deprecated starting from
1.31.0 and will be removed in 1.33.0. The admission webhook now warns when a
cluster uses these fields. Migrate to `.spec.postgresql.synchronous`. For the
same reason, the `min` and `max` values of the `cnp_collector_sync_replicas`
metric are deprecated and will be removed in 1.33.0.
([#11978](https://github.com/cloudnative-pg/cloudnative-pg/pull/11978),
[#11990](https://github.com/cloudnative-pg/cloudnative-pg/pull/11990))

**Instances are bootstrapped by an init container, not a Job**: new primary
and replica instances (`initdb`, recovery, `pg_basebackup`, join, and snapshot
restore) are now bootstrapped by an init container of the instance Pod. The
operator no longer creates a separate `Job`, with its own Pod, for every new
instance, and no longer waits for it to complete. A stuck bootstrap is now
reported in the `Cluster` status with the phase `Cluster is unrecoverable and
needs manual intervention`. A replica that resumes a stalled bootstrap reports
the phase `Creating a new replica`, with an event. A Pod restored by a backup
tool together with its PVCs does not run the bootstrap again on its data.
Tooling that watches the bootstrap `Job`s must be updated.
([#11319](https://github.com/cloudnative-pg/cloudnative-pg/pull/11319),
[#11549](https://github.com/cloudnative-pg/cloudnative-pg/pull/11549),
[#11608](https://github.com/cloudnative-pg/cloudnative-pg/pull/11608),
[#11801](https://github.com/cloudnative-pg/cloudnative-pg/pull/11801))

**Online volume snapshot backups no longer include the WAL volume**: an online
volume snapshot backup of a cluster with a dedicated WAL volume
(`.spec.walStorage`) now includes only `PGDATA` and the tablespaces, because
the recovery of an online backup needs the WAL archive in any case. The
restore of such a backup creates an empty WAL volume and fetches the WAL files
from the archive, so the recovery needs a `source` that points to a working
WAL archive. Cold backups still include the WAL volume. Existing backups are
not affected.
([#11734](https://github.com/cloudnative-pg/cloudnative-pg/pull/11734))

**The status port always uses TLS**: all instances have used TLS to
communicate with the operator since 1.24, so the HTTP fallback has been
removed. This affects you only if some Pods were created by an operator older
than 1.24. In that unlikely case, run a manual rolling update of those Pods to
recreate them with a TLS-enabled status port. Contributed by @GellertBabel.
([#11370](https://github.com/cloudnative-pg/cloudnative-pg/pull/11370),
[#11946](https://github.com/cloudnative-pg/cloudnative-pg/pull/11946))

**The `observed` value of `cnp_collector_sync_replicas` has a new meaning**:
it now counts the standbys attached to the primary in the `sync` or `quorum`
state, and no longer the number requested in `synchronous_standby_names`. With
quorum-based replication every attached candidate is counted, so `observed`
can be higher than `expected`. Alerts that compare the two with `!=` must use
`observed < expected`.
([#11990](https://github.com/cloudnative-pg/cloudnative-pg/pull/11990))

**Default certificates use ECDSA P-384**: new clusters get the cluster CA, the
server, the streaming replication client, the operator-to-instance client and
the pooler certificates generated with ECDSA keys on the NIST P-384 curve,
signed with SHA-384, instead of P-256. Existing clusters are not rotated:
their keys are kept on renewal, and certificates issued from a P-256 CA
continue to be verified and renewed correctly. Certificates you provide, or
that cert-manager issues, are not affected. Moving an existing cluster to
P-384 replaces its CA and requires clients to trust the new one: follow the
upgrade notes.
([#12112](https://github.com/cloudnative-pg/cloudnative-pg/pull/12112))

**Liveness probe has a short termination grace period by default**: the
`postgres` container now sets the `terminationGracePeriodSeconds` of its
liveness probe to a third of the primary lease duration, at least 1 second (5
seconds with the default timings), instead of the Pod grace period
(`.spec.stopDelay`, 1800 seconds by default). A stuck instance manager is now
killed quickly, so in a failover started by the operator it stops before a
replica is promoted. A value set in
`.spec.probes.liveness.terminationGracePeriodSeconds` takes precedence.
Clusters go through a one-time rolling update. Later, a change of
`.spec.primaryLease.leaseDurationSeconds` that changes this default also
triggers a rolling update.
([#12117](https://github.com/cloudnative-pg/cloudnative-pg/pull/12117),
[#12146](https://github.com/cloudnative-pg/cloudnative-pg/pull/12146))

**`.spec.smartStopDelay` is removed**: the field only migrated clusters from
1.18, which has been EOL since June 2024. Manifests that still set it must
drop it. (CNP-9748)

## Features

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>PostgreSQL 19 support
</summary><p>added support for PostgreSQL 19. The default operand image doesn't change, it
stays <code>18.7-standard-ubi9</code>.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12166">#12166</a></td></tr>
<tr><td><details><summary>Failover and switchover improvements based on the primary <code>Lease</code>
</summary><p>failover and switchover are more reliable and easier to follow. The changes
build on the primary <code>Lease</code> introduced in 1.30.0.</p> <ul> <li> <p><em>Failover:</em></p> <ul> <li>Reduced the failover time when the primary is cut off from the network
but its replication connections stay open. The replicas now start timing
the primary <code>Lease</code> when the failover starts, not after the election.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11798">#11798</a>)</li> <li>Changed the primary isolation check to use the primary <code>Lease</code>. The time
an isolated primary takes to stop now depends on the <code>.spec.primaryLease</code> timings, like the time a replica waits before it
promotes, and no longer on the liveness probe periods. A primary that
cannot renew its <code>Lease</code> first tries a fast shutdown, and uses an
immediate shutdown only if the fast one does not complete in time. The
remaining WAL can then reach the new primary when only the API server
was unreachable. A primary also stops when another instance reports that
the primary was replaced, even when the isolation check is disabled.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11357">#11357</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11805">#11805</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11795">#11795</a>)</li> <li>Added the detection of replicas that diverged from the timeline of the
primary. This can happen when the promoted replica is not the most
advanced one. A diverged replica is excluded from the read services, the
election, and the failover quorum. It is reported in the new <code>divergedInstances</code> status field, the <code>ReplicasHealthy</code> condition, a <code>ReplicaDiverged</code> event, and the <code>cnp_collector_replicas_diverged</code>
metric. The operator then fences the instance and drops its replication
slot on the primary. The instance stays fenced until its PVC is
replaced: rebuild the replica with <code>kubectl cnp destroy CLUSTER INSTANCE</code>. Replica clusters do not report or fence diverged instances.
When the primary is lost and every active instance has diverged, no
primary can be elected: the new <code>NoPromotableInstance</code> condition says so
and names the primary and the diverged instances.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11251">#11251</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12028">#12028</a>)</li> <li>Fixed a failover started when all the Pods of a cluster are deleted at
once, which could elect a replica that was just recreated, possibly
without the last WAL of the primary. A pending failover is now canceled,
with a <code>FailoverCancelled</code> event, when no instance is ready and the Pod
of the current primary exists, so the primary starts again.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11940">#11940</a>)</li> <li>Fixed a failover that never completed when the operator picked another
replica to promote before the first one was promoted. The first replica
kept the primary <code>Lease</code>, so the second could not promote, and the
cluster had no primary until the first replica restarted.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11677">#11677</a>)</li> <li>Made the liveness probe fail, so that the kubelet restarts the
container, when the primary <code>Lease</code> loop stops working, for example
after a deadlock, or when PostgreSQL is still running <code>.spec.immediateShutdownTimeout</code> seconds after an immediate shutdown
request. <code>.spec.immediateShutdownTimeout</code> is a new field, 30 seconds by
default.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11358">#11358</a>)</li> </ul> </li> <li> <p><em>Switchover:</em></p> <ul> <li>Made a switchover wait until the new primary has all the data that the
previous primary published on the <code>Lease</code>, in the <code>k8s.enterprisedb.io/position</code> annotation (LSN, timeline, instance
state, and Pod). A candidate that is still receiving WAL, for example
from the archive, promotes as soon as it has all of it. The instance log
and a <code>PromotionHeldBack</code> event on the <code>Cluster</code> report the status and
the available options: wait, remove the <code>k8s.enterprisedb.io/position</code>
annotation from the <code>Lease</code> to promote without waiting (the replica then
promotes without the data that only the previous primary has), or cancel
the switchover (see the next item). Failovers, and cases where the
position is unknown, are not affected. The documentation lists when a
switchover promotes without this check.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11885">#11885</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11932">#11932</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12087">#12087</a>)</li> <li><code>cnp</code> plugin: <code>kubectl cnp promote</code> now handles a switchover in
progress. It refuses to promote an instance other than the target, and
promoting the current primary requires <code>--force</code>, which cancels the
switchover and returns to the current primary.
(<a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11956">#11956</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12040">#12040</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12067">#12067</a>)</li> </ul> </li> </ul>
</details></td><td></td></tr>
<tr><td><details><summary>Export logs via OpenTelemetry
</summary><p>the operator, the instance manager, and the PgBouncer instance manager can now
send their logs via OTLP (gRPC or HTTP, with TLS and headers) directly to an
OpenTelemetry collector. The export is enabled with the standard <code>OTEL_*</code>
environment variables. They are read from the operator <code>Deployment</code>, from the <code>env</code> and <code>envFrom</code> of a <code>Cluster</code> (so each cluster can use its own
collector), and from the Pod template of a <code>Pooler</code>. PostgreSQL and PGAudit
records are exported as structured attributes. The configured log level
applies, and the standard output is unchanged. The export never slows down
PostgreSQL: records that the collector cannot receive in time are dropped.
Pending records are flushed for up to 5 seconds when a process exits. A
rotated client certificate is used from the next connection.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11783">#11783</a>, <a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12042">#12042</a></td></tr>
<tr><td><details><summary>In-place resource resizing of instance Pods
</summary><p>a new <code>.spec.resourcesUpdateStrategy</code> field accepts <code>recreate</code> (the default)
or <code>inPlace</code>. With <code>inPlace</code>, when only the container resources of a running
Pod change, the operator resizes the Pod and does not delete it. Nothing
restarts, and the primary needs no switchover. The Pod is recreated when the
change cannot be applied in place. <code>inPlace</code> requires Kubernetes 1.33 or
later, and the <code>patch</code> verb on <code>pods/resize</code> for the operator. Without it,
every change of the resources is applied with a rolling update. Check it if
the operator RBAC comes from a Helm chart or from manifests you manage.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11116">#11116</a></td></tr>
<tr><td><details><summary>Failure domain-aware synchronous replication
</summary><p>added the mutually exclusive <code>podFailureDomainKeys</code> and <code>nodeFailureDomainKeys</code> options to <code>.spec.postgresql.synchronous</code>. They
restrict the selection of synchronous standbys to instances in a failure
domain (such as an availability zone) different from the one of the primary.
An outage of a single zone can then no longer stop the primary and all its
synchronous replicas at once. The constraint applies only when it can be fully
satisfied. Otherwise the operator uses the regular selection. The new <code>SyncReplicationTopologySatisfied</code> condition reports whether the constraint is
met, and <code>kubectl cnp status</code> groups the instances by failure domain.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11144">#11144</a></td></tr>
<tr><td><details><summary>Generated passwords for declarative roles
</summary><p>a <code>DatabaseRole</code> can now include a <code>password</code> stanza, so that the operator
generates the password and no existing <code>Secret</code> is required. The password is
stored in a <code>kubernetes.io/basic-auth</code> <code>Secret</code> (named <code>&lt;databaserole-name&gt;-password</code> by default), with configurable generation
criteria, and with <code>duration</code> and <code>renewBefore</code> for automatic rotation. On a <code>DatabaseRole</code>, the <code>passwordSecret</code> and <code>disablePassword</code> fields still work
but are deprecated in favor of the <code>password</code> stanza. A role cannot use both.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11337">#11337</a></td></tr>
<tr><td><details><summary>Database privileges in the <code>Database</code> resource
</summary><p>a new <code>.spec.permissions</code> stanza declaratively grants and revokes the <code>CONNECT</code>, <code>CREATE</code>, and <code>TEMPORARY</code> privileges on a database. You no longer
need to run SQL scripts after the database is created. You can also revoke <code>CONNECT</code> from <code>public</code> on an existing database and grant it to specific
roles. The operator reads the current privileges, runs a <code>GRANT</code> or <code>REVOKE</code>
only when needed, and reports the outcome in the status.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11906">#11906</a></td></tr>
<tr><td><details><summary>Schema privileges in the <code>Database</code> resource
</summary><p>schema entries in the <code>Database</code> CRD accept a new <code>permissions</code> field to
declaratively grant or revoke the <code>USAGE</code> and <code>CREATE</code> privileges on a schema,
in addition to the existing <code>owner</code> and <code>ensure</code> management. Contributed by
@BRGOVIND.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/10910">#10910</a></td></tr>
</tbody></table>

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Added an admission webhook warning when a multi-instance cluster has no
synchronous replication configured.
</summary><p>It explains the durability trade-off of asynchronous replication.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11148">#11148</a></td></tr>
<tr><td>Added <code>.spec.bootstrap.pg_basebackup.additionalArgs</code> to append custom
arguments (for example <code>--max-rate</code> or <code>--checkpoint</code>) to the <code>pg_basebackup</code>
command built by the operator.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11595">#11595</a></td></tr>
<tr><td><details><summary>Added <code>.spec.bootstrap.pg_basebackup.tablespaceMapping</code> to clone a source
instance whose tablespaces are not in the EDB Postgres for Kubernetes
location.
</summary><p>It maps each tablespace declared in <code>.spec.tablespaces</code> to its source path.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11649">#11649</a></td></tr>
<tr><td><details><summary>Added optional <code>duration</code> and <code>renewBefore</code> fields to the <code>clientCertificate</code>
stanza of a <code>DatabaseRole</code>.
</summary><p>Each role can now have its own certificate lifetime and renewal window,
different from the operator-wide <code>CERTIFICATE_DURATION</code> and <code>EXPIRING_CHECK_THRESHOLD</code> values.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11342">#11342</a></td></tr>
<tr><td><details><summary>Added a set of editor roles for automation: <code>postgresql-operator-editor-role</code>,
an aggregate role for the namespaced resources, plus the <code>ImageCatalog</code>, <code>ClusterImageCatalog</code>, and <code>DatabaseRole</code> editor roles.
</summary><p>The documentation explains the opt-in aggregation into the built-in <code>edit</code> and <code>admin</code> roles. Write access to a <code>Cluster</code>, a <code>Pooler</code> or a <code>DatabaseRole</code> is
equivalent to PostgreSQL superuser access, so bind these roles only to trusted
automation.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11784">#11784</a></td></tr>
<tr><td>Added the <code>postgresql-operator-viewer-role</code> <code>ClusterRole</code>, with read-only
access to the EDB Postgres for Kubernetes, Barman Cloud, and Klio API groups,
and documented read-only DBA personas with sample <code>RoleBinding</code>s.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11684">#11684</a></td></tr>
<tr><td><details><summary>Added an admission webhook warning for values of the <code>k8s.enterprisedb.io/skipEmptyWalArchiveCheck</code> annotation other than <code>enabled</code>
or <code>disabled</code>, which were silently ignored.
</summary><p>Contributed by @ManasBhole.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11968">#11968</a></td></tr>
<tr><td><code>kubectl cnp status</code> now shows readable labels for the <code>Instance Sidecar Injection</code>, <code>Instance Job Sidecar Injection</code> and <code>Metrics</code> plugin
capabilities, instead of the raw enumeration names.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12140">#12140</a></td></tr>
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
managed roles, <code>DatabaseRole</code> resources and the passwords sourced from
Secrets, now covers duration, sampled and parse tree logging too. If such an
import ran on an affected version and its logs were retained, change the
passwords of all the source roles that have one, and of the imported roles on
the destination, and purge the logs.</p>
</details></td><td><a href="https://github.com/EnterpriseDB/cloud-native-postgres/security/advisories/GHSA-725c-v6f3-3fwv">GHSA-725c-v6f3-3fwv</a></td></tr>
<tr><td><details><summary>Documented that a user who can write <code>DatabaseRole</code> objects can make the
instance <code>ServiceAccount</code> read any <code>Secret</code> of the namespace whose name they
know, through <code>password.secret</code>.
</summary><p>Give write access to <code>DatabaseRole</code> only to users who are allowed to read
those <code>Secret</code>s.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/12010">#12010</a></td></tr>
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
<tr><td><details><summary>Fixed instances stuck forever with a provisioned PVC and no Pod.
</summary><p>This could happen to any instance, not only to the first primary, when the
operator was interrupted during the bootstrap.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11142">#11142</a></td></tr>
<tr><td><details><summary>Fixed an instance shutdown that could hang for up to <code>.spec.stopDelay</code>.
</summary><p>A <code>postmaster.pid</code> left by a previous container can contain the PID of a live
process that is not PostgreSQL, and the shutdown signaled that process and
waited for it.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11992">#11992</a></td></tr>
<tr><td>Fixed the <code>min</code> and <code>max</code> values of the <code>cnp_collector_sync_replicas</code> metric,
which were reported as 0 for clusters configured through <code>.spec.postgresql.synchronous</code>.</td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11979">#11979</a></td></tr>
<tr><td><details><summary>Fixed major upgrades failing with <code>undefined symbol</code> when an extension
library, for example GEOS with PostGIS, exists in both the source and the
target version.
</summary><p>The target-version libraries now take precedence. Contributed by @mbiagetti.</p>
</details></td><td><a href="https://github.com/cloudnative-pg/cloudnative-pg/pull/11286">#11286</a></td></tr>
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
