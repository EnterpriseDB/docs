---
title: Trusted Postgres Architect 23.46.0 release notes
product: Trusted Postgres Architect
version: 23.45.0
url: https://www.enterprisedb.com/docs/tpa/latest/rel_notes/tpa_23.46.0_rel_notes/
lastModified: 2026-12-15T16:05:26Z
---

# Trusted Postgres Architect 23.46.0 release notes

Released: 17 December 2026

> **Warning: Potential restart of Postgres on deploy**
>
> On existing PGD 6 clusters that rely on the default values, running `tpaexec deploy` with TPA 23.46.0 raises `max_worker_processes`, `max_replication_slots`, `max_wal_senders` and, on PostgreSQL 18 and later, `max_active_replication_origins` to the minimums that PGD 6 requires, and restarts Postgres on every node where a value went up. Plan the deploy for a maintenance window, or set these values directly in `cluster_vars`, to what the cluster runs today, to postpone the restart. Setting them only under `postgres_conf_settings` does not prevent the restart.

> **Warning: Debian 11 is now a legacy distribution**
>
> EDB no longer publishes new packages for Debian 11 (bullseye). TPA can still deploy to it, but this is no longer supported and is not suitable for production. On AWS, an unqualified `Debian` on x86 now selects Debian 12.

New features, enhancements, bug fixes, and other changes in Trusted Postgres Architect 23.46.0 include the following:

## Highlights

- Added a direct upgrade path from PGD 4 to PGD 6, with batched upgrades using `update_hosts` and single-step `tpaexec reconfigure` support
- Added support for Postgres 19 in `tpaexec configure`, and changed the default EFM version to 5.5
- Added a command journal that records `tpaexec` invocations, and support for upgrading clusters that use a shared Barman or PEM server

## Features

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>TPA now supports a direct upgrade path from PGD 4 to PGD 6.</summary><p>Clusters running BDR/PGD version 4 with HARP can now be upgraded
straight to PGD 6, migrating the proxy layer from HARP to the
built-in Connection Manager in a single <code>tpaexec upgrade</code> run,
without stopping at PGD 5 as an intermediate step.</p>
</details></td></tr>
<tr><td><details><summary>tpaexec configure now accepts Postgres 19.</summary><p><code>tpaexec configure</code> now accepts 19 as a Postgres version for all
flavours, through <code>--postgres-version 19</code> or the flavour options such
as <code>--postgresql 19</code>, <code>--epas 19</code>, <code>--edbpge 19</code> and <code>--pgextended 19</code>.</p> <p>Postgres 19 is available for architectures that do not use BDR/PGD,
such as M1. The BDR and PGD architectures do not support Postgres
19, and configure stops with an error if it is requested for them.</p>
</details></td></tr>
<tr><td><details><summary>TPA now records a journal of tpaexec command invocations and adds a tpaexec journal command to display it.</summary><p>Every tpaexec command now automatically appends an entry to <code>tpaexec.log</code> in the cluster directory, recording the command name,
timestamp, exit code, duration, and a config.yml hash for change
detection.  Values that look like secrets in <code>-e</code> and <code>-a</code> options
are masked in the recorded arguments.  A new <code>tpaexec journal</code>
command displays a filtered, human-readable summary of the command
history for a cluster.  The cluster's git repository lists <code>tpaexec.log</code> in its <code>.gitignore</code>, so the journal is not committed
or pushed to a Tower remote.
See <a href="https://www.enterprisedb.com/docs/tpa/latest/tpaexec-journal/">Command journal</a> for details.</p>
</details></td></tr>
</tbody></table>

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>TPA now supports the pgaudit and postgis extensions on Postgres 19.</summary><p>The postgis extension now defaults to postgis 3.7 on Postgres 19
and later, which is the version PGDG publishes for Postgres 19
(there is no postgis 3.6 package for it). The pgaudit package name
lookup also includes Postgres 19. You can still set <code>default_postgis_version</code> to another supported version.</p>
</details></td><td></td></tr>
<tr><td><details><summary>TPA now supports upgrading a subset of nodes at a time when moving a cluster from BDR 4 to PGD 6.</summary><p>The direct BDR 4 to PGD 6 upgrade of a PGD-X cluster (<code>tpaexec upgrade</code>
after <code>tpaexec reconfigure</code>) can now be run in several batches with <code>-e update_hosts=&lt;nodes&gt;</code>. Previously, the first batch failed as soon as
the cluster-wide PGD 6 configuration step ran on a node that was still on
BDR 4, and the HARP cleanup step could remove HARP from nodes that still
depended on it.</p> <p>The move from HARP to Connection Manager now waits until every BDR node
reports PGD 6 (checked with <code>bdr.bdr_version()</code> on each node, never
inferred from <code>update_hosts</code>). Until then, each batch only upgrades the
selected nodes, HARP keeps routing, and the run prints which steps are
deferred. The batch that upgrades the last node creates the node groups,
enables routing, retires harp-proxy, removes HARP and runs the final
health check. A node that cannot be reached counts as not upgraded.</p> <p>The check that a cluster starts from BDR 4.4 or later now ignores nodes
that already run PGD 6, so the second and later batches no longer fail
with a version comparison error.</p> <p>When <code>enable_proxy_monitoring</code> is set, the proxy monitor no longer runs
its <code>create table if not exists</code> statement if the table already exists.
That statement is DDL, which PGD rejects on a PGD 6 node while a BDR 4
node is still in the group, so in a later batch the monitor spent up to
a minute retrying and logging errors.</p> <p>The upgrade now stops with a clear error if the nodes do not agree on
the Raft protocol version within the timeout, or if the query that
checks it fails. Previously the failure was ignored and the upgrade went
on to enable Connection Manager.</p>
</details></td><td></td></tr>
<tr><td><details><summary>tpaexec reconfigure can now convert a BDR-Always-ON cluster to PGD-X in a single step.</summary><p><code>tpaexec reconfigure --architecture PGD-X</code> now accepts a
BDR-Always-ON cluster running BDR 4.4 or later as a starting point,
in addition to the already-supported PGD-Always-ON cluster.
Previously, moving a BDR-Always-ON cluster to PGD-X required three
separate <code>tpaexec reconfigure</code> commands (<code>--architecture PGD-Always-ON</code>, then <code>--enable-connection-manager</code>, then <code>--architecture PGD-X</code>). This one command now produces the same
config.yml changes in a single step: the bdr_node_groups hierarchy
with Connection Manager routing, the Connection Manager GUC, and
the conversion of any legacy CAMO pairings to commit-scope CAMO.</p> <p><code>--pgd-proxy-routing</code> is required when starting from a
BDR-Always-ON cluster, the same as for the existing <code>--architecture PGD-Always-ON</code> path.</p> <p>Also, <code>--bdr-package-version</code> on <code>tpaexec reconfigure</code> now removes
any existing <code>bdr_package_version</code> pin from config.yml when the
option is not given, instead of leaving it in place. A pin left
over from a previous major-version line otherwise made the next <code>tpaexec upgrade</code> a silent no-op, since the already-installed
package appeared to already satisfy the stale pin.</p>
</details></td><td></td></tr>
<tr><td><details><summary>The PGD 5-to-6 major upgrade now confirms that Raft consensus has converged.</summary><p>Once every node in the cluster runs PGD 6, the PGD 5-to-6 major upgrade
playbook now waits for the top-level group's Raft consensus protocol
version (<code>bdr.group_raft_details</code>) to converge on a PGD 6 version, matching
the last step of EDB's documented &quot;Moving to Connection Manager&quot; upgrade
procedure. The upgrade fails if the cluster does not converge. When only
some nodes have been upgraded, for example after a partial upgrade with <code>update_hosts</code>, the check is skipped with a message, because the protocol
version does not change until the last node is upgraded.</p>
</details></td><td></td></tr>
<tr><td><details><summary>tpaexec reconfigure --bdr-package-version can now remove the BDR package pin when given no value.</summary><p><code>tpaexec reconfigure --bdr-package-version</code> can now be given without a
value. This removes the <code>bdr_package_version</code> pin from config.yml so the
next <code>tpaexec upgrade</code> installs the latest version, without changing the
architecture. On a PGD-Always-ON cluster that uses pgd-proxy, it also adds
the <code>read_listen_port</code> option that PGD 5.5 and later require, so a cluster
pinned to an older version (for example 5.3) no longer fails the <code>read_listen_port</code> check when it is upgraded to the latest version.</p>
</details></td><td></td></tr>
<tr><td><details><summary>tpaexec switch2cm now supports topologies where pgd-proxy runs on separate nodes.</summary><p>The <code>tpaexec switch2cm</code> command now accepts a <code>--standalone-proxy</code> flag
for PGD 5.9+ clusters where <code>pgd-proxy</code> runs on nodes separate from the <code>bdr</code> nodes, rather than co-hosted on the same instances. In this mode,
the command does not require <code>tpaexec reconfigure</code> or any change to <code>config.yml</code>, works only on nodes with the <code>bdr</code> role, restarts each
node only once, and assumes the default Connection Manager ports
(<code>&lt;postgres_port&gt;+1000</code>, <code>+1001</code>, <code>+1002</code>). Nodes still running <code>pgd-proxy</code> separately are left untouched.</p> <p>This flag does not by itself lead to PGD 6: a cluster with <code>pgd-proxy</code>
on separate nodes does not fit the PGD-X architecture out of the box,
since PGD 6's Connection Manager runs on the bdr nodes themselves.
Users should not use <code>--standalone-proxy</code> without first agreeing
a migration plan with EDB.</p> <p><code>switch2cm</code> now also re-encrypts login role passwords and confirms
replication before enabling Connection Manager, in both modes, as
required by the official Connection Manager migration procedure.</p>
</details></td><td></td></tr>
<tr><td><details><summary>tpaexec upgrade now works on clusters that use a shared Barman or PEM server.</summary><p><code>tpaexec upgrade</code> previously refused to run at all on a cluster whose
config.yml declares a Barman server with <code>barman_shared: true</code> or a PEM
server with <code>pem_shared: true</code>. Such an instance is deployed and
managed by another cluster, and the upgrade now treats it as read-only
instead of refusing the whole cluster:</p> <ul> <li>Postgres and every other component on the cluster's own instances
are upgraded as before.</li> <li>The <code>barman</code>, <code>pg-backup-api</code> and <code>pem-server</code> components are never
upgraded on a shared instance. Naming one of them explicitly in <code>--components</code> aborts before anything is changed, with a message
saying to run that upgrade from the cluster that deployed the
shared server; <code>--components=all</code> skips them with a warning.</li> <li>On a shared Barman server only this cluster's scheduled backups are
paused during the upgrade, and the Barman health checks cover only
the servers that back up this cluster, so other clusters using the
same Barman server are not affected.</li> <li>PEM is upgraded agents first, then server, as EDB's PEM upgrade
instructions require: upgrade the <code>pem-agent</code> component in each
cluster that uses the shared PEM server, then upgrade the PEM
server from the cluster that deployed it.</li> </ul>
</details></td><td></td></tr>
<tr><td><details><summary>TPA can now pass a PEM monitoring profile when it registers a PEM agent or a monitored Postgres server.</summary><p>TPA can now pass a PEM monitoring profile to <code>pemworker</code> when it registers
a PEM agent or a Postgres server for monitoring.</p> <p>Set <code>monitoring_agent_profile_name</code> or <code>monitoring_agent_profile_id</code> on an
instance to pass <code>--profile-name</code> or <code>--profile-id</code> when its PEM agent is
registered. Set <code>monitoring_profile_name</code> or <code>monitoring_profile_id</code> to
pass the same options when the Postgres server is registered.</p> <p>Each option is passed only when its variable is set, so existing clusters
register as before. The profile applies when the agent or server is first
registered, not to ones that are already registered.</p>
</details></td><td></td></tr>
<tr><td><details><summary>TPA now lets you declare extra routes for the AWS route table that it creates, using ec2_vpc_routes.</summary><p>On AWS, <code>tpaexec provision</code> makes the route table that TPA creates for the
cluster match its own routes, and removes any other route. A route added
by hand, for example to a VPC peering connection, was therefore removed
by the next provision, and the instances lost connectivity through it.</p> <p>You can now declare extra routes in <code>ec2_vpc_routes</code>, either for every
region or per region. TPA adds them to the default route to the internet
gateway and keeps them on every provision. You can also set <code>ec2_vpc_routes_replace_defaults: yes</code> to use only your own routes. With no
new settings, the route table is unchanged.</p> <p>These settings apply when <code>ec2_instance_reachability</code> is <code>public</code>. Setting
them with <code>private</code> now stops <code>tpaexec provision</code> with an error, because
no route table is created in that case.</p>
</details></td><td>67594</td></tr>
<tr><td><details><summary>You can now set the Postgres timezone and log_timezone with cluster variables.</summary><p>The <code>timezone</code> cluster variable sets the server's default time zone
for displaying and interpreting <code>timestamp with time zone</code> values,
and <code>log_timezone</code> sets the time zone of timestamps in the server
log (previously fixed at <code>UTC</code>). Both are written to TPA's <code>conf.d/0000-tpa.conf</code> and take effect with a reload, so they no
longer need <code>postgres_conf_settings</code>, which restarts Postgres on
every change.</p>
</details></td><td></td></tr>
<tr><td><details><summary>TPA now retries repository package downloads that fail because of network errors.</summary><p>On RedHat-family systems, TPA installs the EPEL, PGDG, and EDB
repository packages from a URL. A short network failure, such as <code>dl.fedoraproject.org</code> being briefly unreachable, made the deploy
fail at this step. TPA now retries the download up to five times,
ten seconds apart, before it fails.</p>
</details></td><td></td></tr>
</tbody></table>

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>Fixed an issue whereby the PEM web server's TLS private key was left readable by all users.</summary><p>Every deploy after the first left the PEM web server's TLS private key
(server-pem.key, or the file named by pem_server_ssl_key) world-readable,
because TPA recursively set owner pem and mode 0755 on everything under
/usr/edb/pem. A user-provided key was also copied with mode 0644.</p> <p>TPA no longer changes ownership or permissions under /usr/edb/pem, which
stays as the PEM packages install it. The key is now owned by root with
mode 0600, and the next deploy fixes keys exposed by earlier deploys.</p>
</details></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>TPA now raises the default Postgres worker, replication slot and WAL sender limits to the minimums that PGD 6 requires.</summary><p>For PGD 6 clusters, TPA now calculates the default values of <code>max_worker_processes</code>, <code>max_replication_slots</code>, <code>max_wal_senders</code> and
(on PostgreSQL 18 and later) <code>max_active_replication_origins</code> from the
minimums that PGD 6 itself computes
(<code>bdr.get_min_required_settings()</code>). The previous defaults fell below
those minimums as the cluster grew: <code>max_worker_processes</code> from three
nodes, and <code>max_replication_slots</code> and <code>max_wal_senders</code> from five nodes
with the default of two writers per subscription. As a result <code>pgd cluster verify --settings</code>, and therefore <code>tpaexec test</code>, reported
critical settings on clusters that were deployed or upgraded with PGD
6.5.1.</p> <p><strong>WARNING: running <code>tpaexec deploy</code> can restart Postgres.</strong> These
settings only take effect after a restart. On an existing PGD 6
cluster, <code>tpaexec deploy</code> with this version writes the new values and
restarts Postgres on every node where they went up, which means a
short interruption on each of those nodes.</p> <ul> <li>Who is affected: every PGD 6 cluster that relies on the default
values, whatever its size. <code>max_replication_slots</code> and <code>max_wal_senders</code> go up at every size, and <code>max_worker_processes</code>
from two nodes. The defaults never go down.</li> <li>Who is not affected: clusters on BDR 4 or PGD 5, and settings you
set directly as variables in <code>config.yml</code>, which are never changed.
Settings defined only under <code>postgres_conf_settings</code> do not prevent
the restart, because TPA still calculates and writes its own default
values for them.</li> <li>What to do: plan the deploy for a maintenance window, or set the four
values directly in <code>cluster_vars</code>, not only under <code>postgres_conf_settings</code>, to what the cluster runs today if you want
to postpone the restart.</li> </ul> <p>Physical replicas now raise <code>max_wal_senders</code> and <code>max_replication_slots</code> to at least the values of their upstream, as a
hot standby requires.</p>
</details></td></tr>
<tr><td><details><summary>TPA now installs EFM 5.5 by default.</summary><p>TPA now installs EFM 5.5 by default. Previously <code>tpaexec configure</code>
defaulted to EFM 5.1 and the role default was 4.9 (5.0 on Ubuntu 24.04),
none of which are packaged for every supported platform; in particular
EFM 5.1 is not available for RHEL 10 and Debian 13, so a default
M1 + EFM deployment failed there with &quot;No package edb-efm51 available&quot;.</p> <p>EFM 5.5 is available for all fully supported platforms on x86. Existing
clusters keep the <code>efm_version</code> already set in their <code>config.yml</code>. To
keep another version for a new cluster, use <code>--efm-version</code>.</p>
</details></td></tr>
<tr><td><details><summary>Debian 11 (bullseye) is now a legacy distribution.</summary><p>Debian 11/bullseye is now listed as a legacy distribution, like Debian 10.
EDB no longer publishes new packages for it (for example, the newest EFM
available for bullseye is 5.2). TPA can still recognise and deploy to
Debian 11, but this is no longer a supported use and is not suitable for
production. The BDR-Always-ON (BDR4) architecture keeps being tested on
Debian 11, because no newer Debian supports BDR4.</p> <p>On AWS, an unqualified <code>Debian</code> on x86 now selects Debian 12 instead of
Debian 11. Use <code>--os-version 11</code> to select Debian 11 explicitly.</p>
</details></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Fixed an issue whereby reconfigure counted a read-only node as a data node when converting a CAMO pair.</summary><p>When reconfiguring a BDR4 cluster to PGD-Always-ON, converting a CAMO
pair to a commit scope incorrectly counted a bdr+readonly (logical
standby) node sharing the CAMO pair's subgroup as a third data node.
This caused reconfigure to fail with &quot;Cannot enable CAMO for subgroup
... Group must contain exactly 2 data nodes + 1 optional witness only&quot;
even though the CAMO pair itself was valid. Read-only nodes are now
excluded from the data node count. Read-only nodes also now get the
correct <code>standby</code> node_kind on the PGD side at deploy/create-node
time, instead of silently being recorded as <code>data</code> there too.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby reconfigure overwrote an instance's bdr_node_options.</summary><p>When reconfiguring a BDR4 cluster to PGD-Always-ON, setting route_priority
on a bdr_node_options entry replaced the instance's entire bdr_node_options
dict, silently dropping any other key that had been set there by hand
(e.g. a custom weight). The new route_priority value is now merged into
any existing bdr_node_options dict instead.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby a minor upgrade of a PGD-X cluster failed when the cluster used global routing.</summary><p><code>tpaexec upgrade</code> no longer aborts with &quot;Invalid empty host name
provided&quot; when it runs a minor upgrade on a PGD-X cluster configured
with <code>--pgd-routing global</code>. The upgrade now looks for the write leader
in the first node group that has routing enabled, instead of assuming
it is the second group in the list. It also stops with a clear message
if no write leader can be found.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby tpaexec configure dropped bdr_node_groups entries supplied with --overrides-from on PGD-X.</summary><p>When <code>tpaexec configure</code> was given a Connection Manager option such as <code>--read-write-port</code> for a PGD-X, the generated <code>bdr_node_groups</code> list replaced any <code>bdr_node_groups</code> entries supplied
through <code>--overrides-from</code>, so extra node groups were silently dropped.
The architecture's top-level group options are now merged into the
existing list, and the override's other groups are kept. For PGD-X, an
override subgroup with the same name as a location subgroup is now merged
with it instead of creating a duplicate entry.</p>
</details></td><td>63306</td></tr>
<tr><td><details><summary>Fixed an issue whereby bdr.alter_node_option() calls could fail while Raft consensus was restoring.</summary><p>During PGD upgrades, <code>bdr.alter_node_option()</code> calls, such as unfencing
a node after the PGD 5-to-6 major upgrade, could fail with &quot;could not
establish consensus leader&quot; when Raft consensus was briefly lost after a
restart. TPA now retries these calls for up to a minute, and only for that
error, instead of failing the upgrade. The <code>tpaexec test</code> DDL check now
also retries when consensus is not yet restored.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby tpaexec start-postgres and stop-postgres failed on EFM clusters.</summary><p><code>tpaexec start-postgres</code> and <code>tpaexec stop-postgres</code> tried to start or
stop the <code>repmgr</code> service on every non-BDR primary and replica,
whatever the cluster's <code>failover_manager</code>, so on an EFM cluster both
commands failed with &quot;Could not find the requested service repmgr&quot;.
They now manage repmgr only when <code>failover_manager</code> is <code>repmgr</code>, and
on EFM clusters stop the EFM agent before stopping Postgres and start
it again after Postgres is up, so EFM does not treat the stopped
primary as a failure.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby tpaexec upgrade --components=efm could fail or trigger an unnecessary switchover.</summary><p>Upgrading EFM on an M1 cluster (for example from 4.9 to 5.5) could fail in
three ways, and now completes without these problems:</p> <ul> <li>The EFM health check that runs before the upgrade looked for the status
field of the new EFM version in the output of the old one, so it retried
until it timed out.</li> <li>An EFM-only upgrade started a switchover between the Postgres nodes even
though Postgres was not being upgraded. The switchover now runs only when
Postgres is part of the upgrade.</li> <li>The EFM health check that runs after the upgrade read stale status data
from before the upgrade and failed on a healthy cluster.</li> </ul>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby EFM standbys stopped following the primary after a second switchover.</summary><p>On an M1 cluster that uses EFM and has more than one standby attached
directly to the primary, <code>tpaexec switchover</code> and <code>tpaexec upgrade</code> could
leave some standbys unable to follow a later switchover. After the first
switchover, TPA wrote <code>auto.reconfigure=false</code> and <code>promotable=false</code> to
the EFM properties of every standby whose configured upstream was the
original primary, as if it were a cascading replica. At the next
switchover those standbys kept following the node that had just become a
standby again. That node was marked non-promotable, so EFM dropped its
replication slots and did not recreate them, and the standbys stopped
replicating. EFM also had no standby it could fail over to. TPA now treats
only standbys that replicate from another standby, as declared by <code>upstream</code> in config.yml, as cascading replicas. The other standbys keep <code>auto.reconfigure=true</code> and <code>promotable=true</code> after any number of
switchovers, and a <code>tpaexec deploy</code> after a switchover no longer changes
these settings. Because the settings no longer depend on which node is
the primary, <code>tpaexec switchover</code> no longer rewrites the EFM
configuration after the switchover.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby deploy failed on an EFM node that had a properties file but no other EFM configuration files.</summary><p><code>tpaexec deploy</code> could fail on an EFM node that had an EFM <code>&lt;cluster&gt;.properties</code> file but no <code>&lt;cluster&gt;.nodes</code> file and no <code>raw</code>
directory, for example after configuration files were removed by hand or
restored from a partial image. TPA created the <code>raw</code> directory only when
the <code>.properties</code> file was missing, but then tried to write the new
configuration files into it, so the deployment stopped with a
&quot;destination directory does not exist&quot; error. TPA now creates the <code>raw</code>
directory whenever it writes the configuration files there, and the
deployment completes and starts EFM.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby pemagent_registration_opts values were missing from the PEM agent's agent.cfg.</summary><p>When configuring a PEM agent, TPA runs <code>pemworker --register-agent</code>,
which writes an initial <code>agent.cfg</code>, and then templates over that
file with the settings TPA wants.
Any <code>-o key=value</code> defined via <code>pemagent_registration_opts</code> were written
to <code>agent.cfg</code> by <code>pemworker</code>, but never merged into the final configuration
template.</p> <p>This fix ensures that any <code>-o key=value</code> options are merged into the final <code>agent.cfg</code> template, so that the agent will use those values when it starts,
and can be overridden by the user via <code>pemagent_registration_opts</code> in the TPA config.</p> <p>In addition, this fix adds support for three new PEM agent configuration options, previously
not supported by TPA, which are now available to be set via <code>pemagent_registration_opts</code>
(batch_script_user, batch_script_dir, enable_heartbeat_connection).</p>
</details></td><td>57852, 59309</td></tr>
<tr><td><details><summary>Fixed an issue whereby the PEM agent password update failed when the PEM server held duplicate server entries.</summary><p><code>tpaexec deploy</code> no longer fails with &quot;more than one row returned by a
subquery used as an expression&quot; at the task &quot;Update the agent-server
binding password for the monitoring server&quot; when the PEM server has more
than one <code>pem.server</code> entry with the same host and port for a node. TPA
now finds the server through the agent-server binding of the agent it
registered (the <code>agent_id</code> in the agent's <code>agent.cfg</code>), and updates only
that binding. Other server entries, and bindings that belong to other
agents, are left unchanged.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby the PEM server's self-signed certificate ignored the configured filenames.</summary><p>The PEM server's self-signed TLS certificate generation, and the Debian
GnuTLS webserver configuration, ignored the pem_server_ssl_certificate
and pem_server_ssl_key settings and always used the default
server-pem.crt/server-pem.key filenames. Both now honor the configured
filenames.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby a user-provided PEM web server key was installed world-readable, a renewed certificate was not deployed, and the PEM agent lost its agent_user setting.</summary><p>A user-provided PEM web server certificate and key
(<code>pem_server_ssl_certificate</code>, <code>pem_server_ssl_key</code>) were copied only
once, so a renewed certificate was never deployed, and the private key
was installed world-readable. Both files are now copied on every deploy,
the key is installed with mode 0600, and the web server is restarted
when they change.</p> <p>When a PEM agent is registered with <code>--pem-agent-user</code> in <code>pemagent_registration_opts</code>, the <code>agent_user</code> setting written by
pemworker was dropped when TPA rewrote agent.cfg, so the agent fell
back to its per-agent database user. The setting is now preserved and
can be set through the registration options.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby pg-backup-api could use the wrong TLS certificate on a node that also runs Postgres.</summary><p>On an instance that runs both Postgres and Barman with pg-backup-api
enabled, pg-backup-api's apache proxy could pick up the cluster's
generic legacy certificate instead of its own, causing client
certificate validation to fail. pg-backup-api now always uses its own
certificate.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby pg-backup-api was unreachable when it ran on the same instance as a PEM server.</summary><p>On a barman instance that also runs a PEM server, pg-backup-api's apache
proxy and PEM's own web server both defaulted to port 443, so PEM's
certificate was served for pg-backup-api requests and client certificate
validation failed. pg-backup-api now defaults to a different port
automatically in this case, and the port is configurable via
pg_backup_api_ssl_port.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby deploy failed when search_path named no usable schema.</summary><p>When <code>search_path</code> was set to only <code>&quot;$user&quot;</code> in <code>postgres_conf_settings</code>, the deploy failed at the step that creates
the default extensions with <code>no schema has been selected to create in</code>, because no schema is named after the superuser in the <code>postgres</code> and <code>template1</code> databases. This happened whenever an
extension had to be created: on a first deploy, on a new node, or
during an upgrade. TPA now checks each database for a schema on the <code>search_path</code> and, where there is none, creates the extensions in <code>public</code>. Clusters whose <code>search_path</code> already has a usable schema
see no change.</p>
</details></td><td>67145</td></tr>
<tr><td><details><summary>Fixed an issue whereby tpaexec download-packages left the --download-dir directory empty.</summary><p><code>tpaexec download-packages --download-dir &lt;path&gt;</code> reported success but
left <code>&lt;path&gt;</code> empty, because the packages were downloaded inside the
temporary container and discarded with it. Packages and repository
metadata are now written to the given directory. A relative path is
now taken relative to the cluster directory; previously, Docker
treated it as the name of a volume.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby cluster discovery logged a Postgres error on clusters that do not use BDR.</summary><p>Cluster discovery ran <code>SHOW bdr.enable_builtin_connection_manager</code> on
every instance so that the PGD upgrade playbooks could inspect the
setting. On clusters without BDR the parameter does not exist, and
although TPA ignored the resulting error, Postgres still logged an
ERROR and STATEMENT pair in its log several times per deploy. The
setting is now read with <code>current_setting(..., true)</code>, which returns
NULL for an unknown parameter without logging anything.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby TPA wrote escape_string_warning, which prevents Postgres 19 from starting.</summary><p>PostgreSQL 19 removed the <code>escape_string_warning</code> setting, and a
server whose configuration contains it does not start. TPA no longer
writes <code>escape_string_warning</code> to the Postgres configuration (or to
the Patroni parameters) when the Postgres version is 19 or later. A
value set through the <code>escape_string_warning</code> variable is ignored on
those versions. Earlier versions are unchanged.</p>
</details></td><td></td></tr>
</tbody></table>

## Other

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>Barman 3.20 and later cannot be installed on Debian 11 from EDB's apt repository.</summary><p>Since Barman 3.20, EDB's own repository ships Barman's Python client
library under the new package name <code>edb-python312-barman</code> instead of <code>python3-barman</code>. That package is published for
Ubuntu 22.04 (jammy) and resolves correctly via dnf on the RedHat
family, but is not currently published for Debian 11 (bullseye) --
any install that needs Barman &gt;= 3.20 on Debian 11 via EDB's apt
repository will fail with &quot;Unable to locate package
edb-python312-barman&quot;. This is a known limitation of Debian 11 support.</p>
</details></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
