---
title: Replication Manager (repmgr) 4.0.3 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.0.3_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.0.3 release notes

Released: 15 February 2018

repmgr 4.0.3 contains some bug fixes and and a number of usability enhancements related to logging/diagnostics, event notifications and pre-action checks.

This release can be installed as a simple package upgrade from repmgr 4.0 \~ 4.0.2; repmgrd (if running) should be restarted.

**Note:** It is not possible to perform a switchover where the demotion candidate is running repmgr 4.0.2 or lower; all nodes should be upgraded to 4.0.3. This is due to additional checks introduced in 4.0.3 which require the presence of 4.0.3 or later versions on all nodes.

For the upstream release notes, see [repmgr 4.0.3 release notes](https://www.repmgr.org/docs/current/release-4.0.3.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>improve <code>repmgr standby switchover</code> behaviour when <code>pg_ctl</code> is used to control the server and logging output is not explicitly redirected.</td><td></td></tr>
<tr><td>improve <code>repmgr standby switchover</code> log messages and provide new exit code <code>ERR_SWITCHOVER_INCOMPLETE</code> when old primary could not be shut down cleanly.</td><td></td></tr>
<tr><td>add check to verify the demotion candidate can make a replication connection to the promotion candidate before executing a switchover.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/370">#370</a></td></tr>
<tr><td>add check for sufficient walsenders and replication slots on the promotion candidate before executing <code>repmgr standby switchover</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/371">#371</a></td></tr>
<tr><td>add --dry-run mode to <code>repmgr standby follow</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/368">#368</a></td></tr>
<tr><td>provide information about the primary node for <code>repmgr standby register</code> and <code>repmgr standby follow</code> event notifications.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/375">#375</a></td></tr>
<tr><td>add <code>standby_register_sync</code> event notification, which is fired when <code>repmgr standby register</code> is run with the <code>--wait-sync</code> option and the new or updated standby node record has synchronised to the standby.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/374">#374</a></td></tr>
<tr><td>when running <code>repmgr cluster show</code>, if any node is unreachable, output the error message encountered in the list of warnings.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/369">#369</a></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>ensure an inactive data directory can be overwritten when cloning a standby.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/366">#366</a></td></tr>
<tr><td><code>repmgr node status</code> upstream node display fixed.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/363">#363</a></td></tr>
<tr><td><code>repmgr primary unregister</code>: clarify usage and fix <code>--help</code> output.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/373">#373</a></td></tr>
<tr><td>parsing of <code>pg_basebackup_options</code> fixed.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/376">#376</a></td></tr>
<tr><td>ensure the <code>pg_subtrans</code> directory is created when cloning a standby in Barman mode.</td><td></td></tr>
<tr><td><code>repmgr witness register</code>: fix primary node check.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/377">#377</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
