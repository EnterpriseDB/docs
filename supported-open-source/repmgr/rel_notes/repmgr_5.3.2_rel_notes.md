---
title: Replication Manager (repmgr) 5.3.2 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.3.2_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.3.2 release notes

Released: 25 May 2022

repmgr 5.3.2 is a minor release.

Any running repmgrd instances should be restarted following this upgrade.

If upgrading from repmgr 5.2.1 or earlier, a PostgreSQL restart _is_ required.

For the upstream release notes, see [repmgr 5.3.2 release notes](https://www.repmgr.org/docs/current/release-5.3.2.html).

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr node status</code>: fix output with <code>--downstream--nagios</code> option combination.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/749">#749</a></td></tr>
<tr><td><details><summary><code>repmgr standby clone</code>: don't treat inability to determine the cluster size as a fatal error.</summary><p>The cluster size is displayed for informational purposes and is not essential for execution of the clone operation. As the repmgr user may not have permissions for all databases in the cluster, ignore the cluster size query if it fails.</p>
</details></td><td></td></tr>
<tr><td>repmgrd: ensure the witness node record on the primary is always marked as <code>active</code> if previously marked <code>inactive</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/754">#754</a></td></tr>
<tr><td>repmgrd: if <code>standby_disconnect_on_failover</code> is set, verify repmgr is a superuser before attempting to disable the WAL receiver.</td><td></td></tr>
<tr><td>If the repmgr user is a non-superuser, and a replication-only user exists, ensure redundant replication slots are dropped correctly even if the <code>-S/--superuser</code> option is not provided.</td><td></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
