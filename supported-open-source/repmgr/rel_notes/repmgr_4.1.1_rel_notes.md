---
title: Replication Manager (repmgr) 4.1.1 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.1.1_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.1.1 release notes

Released: 5 September 2018

repmgr 4.1.1 contains a number of usability enhancements and bug fixes.

We recommend upgrading to this version as soon as possible. This release can be installed as a simple package upgrade from repmgr 4.0 \~ 4.1.0; repmgrd (if running) should be restarted. See [upgrading repmgr](https://www.repmgr.org/docs/current/upgrading-repmgr.html) for more details.

For the upstream release notes, see [repmgr 4.1.1 release notes](https://www.repmgr.org/docs/current/release-4.1.1.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr standby switchover --dry-run</code> no longer copies external configuration files to test they can be copied; this avoids making any changes to the target system.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/491">#491</a></td></tr>
<tr><td><code>repmgr cluster cleanup</code>: add <code>cluster_cleanup</code> event.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/492">#492</a></td></tr>
<tr><td><code>repmgr standby switchover</code>: improve detection of free walsenders.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/495">#495</a></td></tr>
<tr><td>Improve messages emitted during <code>repmgr standby promote</code>.</td><td></td></tr>
<tr><td>Always reopen the log file after receiving <code>SIGHUP</code>. Previously this only happened if a configuration file change was detected.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/485">#485</a></td></tr>
<tr><td>Report version number <em>after</em> logger initialisation.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/487">#487</a></td></tr>
<tr><td>Improve cascaded standby failover handling.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/480">#480</a></td></tr>
<tr><td>Improve reconnection handling after brief network outages; if monitoring data being collected, this could lead to orphaned sessions on the primary.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/480">#480</a></td></tr>
<tr><td>Check <code>promote_command</code> and <code>follow_command</code> are defined when reloading configuration. These were checked on startup but not reload by repmgrd, which made it possible to make repmgrd with invalid values. It's unlikely anyone would want to do this, but we should make it impossible anyway.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/486">#486</a></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr node rejoin</code>: remove new upstream's replication slot if it still exists on the rejoined standby.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/499">#499</a></td></tr>
<tr><td>repmgrd: fix startup on witness node when local data is stale.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/488">#488</a>, <a href="https://github.com/EnterpriseDB/repmgr/issues/489">#489</a></td></tr>
<tr><td>Truncate version string reported by PostgreSQL if necessary; some distributions insert additional detail after the actual version.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/490">#490</a></td></tr>
</tbody></table>

## Other

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Text of any failed queries will now be logged as <code>ERROR</code> to assist logfile analysis at log levels higher than <code>DEBUG</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/498">#498</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
