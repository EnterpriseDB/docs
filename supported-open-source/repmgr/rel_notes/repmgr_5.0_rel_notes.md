---
title: Replication Manager (repmgr) 5.0 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.0_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.0 release notes

Released: 15 October 2019

repmgr 5.0 is a major release.

For details on how to upgrade an existing repmgr installation, see documentation section Upgrading a major version release.

If repmgrd is in use, a PostgreSQL restart _is_ required; in that case we suggest combining this repmgr upgrade with the next PostgreSQL minor release, which will require a PostgreSQL restart in any case.

For the upstream release notes, see [repmgr 5.0 release notes](https://www.repmgr.org/docs/current/release-5.0.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>Support for PostgreSQL 12 added.</summary><p>Beginning with PostgreSQL 12, replication configuration has been integrated into the main PostgreSQL configuraton system and the conventional <code>recovery.conf</code> file is no longer valid.</p> <p>repmgr has been modified to be compatible with this change.</p> <p>repmgr additionally takes advantage of the new <code>pg_promote</code> function, which enables a standby to be promoted to primary using an SQL command.</p> <p>For an overview of general changes to replication configuration, see this blog entry: <a href="https://www.2ndquadrant.com/en/blog/replication-configuration-changes-in-postgresql-12/">Replication configuration changes in PostgreSQL 12</a></p>
</details></td></tr>
<tr><td><details><summary>The repmgr configuration file is now parsed using <code>flex</code>, meaning it will be parsed in the same way as PostgreSQL parses its own configuration files.</summary><p>This makes configuration file parsing more robust and consistent.</p> <p>See item Configuration file parsing has been made stricter for details.</p>
</details></td></tr>
<tr><td><code>repmgr standby clone</code>: checks for availability of the repmgr extension on the upstream node have been improved and error messages improved.</td></tr>
<tr><td><details><summary>When executing repmgr remotely, if the repmgr log level was explicitly provided (with <code>-L</code>/<code>--log-level</code>), that log level will be passed to the remote repmgr.</summary><p>This makes it possible to return log output when executing repmgr remotely at a different level to the one defined in the remote repmgr's <code>repmgr.conf</code>.</p> <p>This is particularly useful when <code>DEBUG</code> output is required.</p>
</details></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><code>repmgr daemon pause</code> (now <code>repmgr service pause</code>).</td></tr>
<tr><td><code>repmgr daemon unpause</code> (now <code>repmgr service unpause</code>).</td></tr>
<tr><td><code>repmgr daemon status</code> (now <code>repmgr service status</code>).</td></tr>
<tr><td><code>--data-dir</code>.</td></tr>
<tr><td><code>--no-conninfo-password</code>.</td></tr>
<tr><td><code>--recovery-min-apply-delay</code>.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Check role membership when trying to read <code>pg_settings</code>.</summary><p>Previously repmgr assumed only superusers could read <code>pg_settings</code>, but from PostgreSQL 10, all members of the roles <code>pg_read_all_settings</code> or <code>pg_monitor</code> are permitted to do this as well.</p>
</details></td><td></td></tr>
<tr><td><details><summary>repmgrd: Fix handling of upstream node change check.</summary><p>repmgrd has a check to see if the upstream node has unexpectedly changed, e.g. if the repmgrd service is paused and the PostgreSQL instance has been pointed to another node.</p> <p>However this check was relying on the node record on the local node being up-to-date, which may not be the case immediately after a failover, when the node is still replaying records updated prior to the node's own record being updated. In this case it will mistakenly assume the node is following the original primary and attempt to restart monitoring, which will fail as the original primary is no longer available.</p> <p>To prevent this, the node's record on the upstream node is checked to see if the reported upstream <code>node_id</code> matches the expected <code>node_id</code>./#588.</p>
</details></td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/587">#587</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
