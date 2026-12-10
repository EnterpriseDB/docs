---
title: Replication Manager (repmgr) 5.1.0 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.1.0_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.1.0 release notes

Released: 13 April 2020

repmgr 5.1.0 is a major release.

For details on how to upgrade an existing repmgr installation, see documentation section Upgrading a major version release.

If repmgrd is in use, a PostgreSQL restart _is_ required; in that case we suggest combining this repmgr upgrade with the next PostgreSQL minor release, which will require a PostgreSQL restart in any case.

For the upstream release notes, see [repmgr 5.1.0 release notes](https://www.repmgr.org/docs/current/release-5.1.0.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>The requirement that the repmgr user is a database superuser has been removed as far as possible.</summary><p>In theory, repmgr can be operated with a normal database user for managing the repmgr database, and a separate replication user for managing replication connections (and replication slots, if these are in use).</p> <p>Some operations will still require superuser permissions, e.g. for issuing a <code>CHECKPOINT</code> as par of a switchover operation; in this case a valid superuser should be provided with the <code>-S</code>/<code>--superuser</code> option.</p>
</details></td><td></td></tr>
<tr><td><code>repmgr standby clone</code>: Warn if neither of data page checksums or <code>wal_log_hints</code> are active, as this will preclude later usage of <code>pg_rewind</code>.</td><td></td></tr>
<tr><td><code>repmgr standby promote</code>: when executed with <code>--dry-run</code>, the method which would be used to promote the node will be displayed.</td><td></td></tr>
<tr><td><code>repmgr standby follow</code>: Improve logging and checking of potential failure situations.</td><td></td></tr>
<tr><td><code>repmgr standby switchover</code>: Replication configuration files (PostgreSQL 11 and earlier: <code>recovery.conf</code>; PostgreSQL 12 and later: <code>postgresql.auto.conf</code>) will be checked to ensure they are owned by the same user who owns the PostgreSQL data directory.</td><td></td></tr>
<tr><td><code>repmgr standby switchover</code>: Provide additional information in <code>--dry-run mode</code> output.</td><td></td></tr>
<tr><td><code>repmgr standby switchover</code>: Checks that the demotion candidate's registered repmgr.conf file can be found, to prevent confusing references to an incorrectly configured data directory.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/615">#615</a></td></tr>
<tr><td><code>repmgr node check</code>: accept option <code>-S</code>/<code>--superuser</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/621">#621</a></td></tr>
<tr><td><code>repmgr node check</code>: add <code>--upstream</code> option to check whether the node is attached to the expected upstream node.</td><td></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Ensure <code>repmgr node rejoin</code> checks for available replication slots on the rejoin target.</td><td></td></tr>
<tr><td><code>repmgr standby follow</code> and <code>repmgr node rejoin</code> will now return an error code if the operation fails if a replication slot is not available or cannot be created on the follow/rejoin target.</td><td></td></tr>
<tr><td><code>repmgr standby promote</code>: in <code>--dry-run mode</code>, display promote command which will be executed.</td><td></td></tr>
<tr><td><code>repmgr standby promote</code> will check if the <code>repmgr</code> user has permission to execute <code>pg_promote</code> and fall back to <code>pg_ctl promote</code> if necessary.</td><td></td></tr>
<tr><td><code>repmgr standby switchover</code>: check for demotion candidate reattachment as late as possible to avoid spurious failure reports.</td><td></td></tr>
<tr><td>repmgrd: check for presence of <code>promote_command</code> and <code>follow_command</code> on receipt of <code>SIGHUP</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/614">#614</a></td></tr>
<tr><td>Fix situation where replication connections were not created correctly, which could lead to spurious replication connection failures in some situations, e.g. where password files are used.</td><td></td></tr>
<tr><td>Ensure <code>postgresql.auto.conf</code> is created with correct permissions (PostgreSQL 12 and later).</td><td></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
