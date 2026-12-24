---
title: Replication Manager (repmgr) 5.3.0 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.3.0_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.3.0 release notes

Released: 12 October 2021

repmgr 5.3.0 is a major release.

This release provides support for [PostgreSQL 14](https://www.postgresql.org/docs/14/release-14.html), released in September 2021.

Note that this release includes changes to the repmgr shared library module, meaning a PostgreSQL restart _is_ required on all nodes where repmgr is installed.

For the upstream release notes, see [repmgr 5.3.0 release notes](https://www.repmgr.org/docs/current/release-5.3.0.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary><code>repmgr standby switchover</code>: Improve handling of node rejoin failure on the demotion candidate.</summary><p>Previously repmgr did not check whether <code>repmgr node rejoin</code> actually succeeded on the demotion candidate, and would always wait up to <code>node_rejoin_timeout</code> seconds for it to attach to the promotion candidate, even if this would never happen.</p> <p>This makes it easier to identify unexpected events during a switchover operation, such as the demotion candidate being unexpectedly restarted by an external process.</p> <p>Note that the output of the <code>repmgr node rejoin</code> operation on the demotion candidate will now be logged to a temporary file on that node; the location of the file will be reported in the error message, if one is emitted.</p>
</details></td></tr>
<tr><td><details><summary>repmgrd: at startup, if node record is marked as &quot;inactive&quot;, attempt to set it to &quot;active&quot;.</summary><p>This behaviour can be overridden by setting the configuration parameter <code>repmgrd_exit_on_inactive_node</code> to <code>true</code>.</p>
</details></td></tr>
<tr><td><details><summary><code>repmgr node rejoin</code>: emit rejoin target note information as <code>NOTICE</code>.</summary><p>This makes it clearer what repmgr is trying to do.</p>
</details></td></tr>
<tr><td>repmgr node check: option <code>--repmgrd</code> added to check repmgrd status.</td></tr>
<tr><td>Add <code>%p</code> event notification parameter providing the node ID of the former primary for the <code>repmgrd_failover_promote</code> event.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><code>repmgr standby clone</code>: if using <code>--replication-conf-only</code> on a node which was set up without replication slots, but the repmgr configuration was since changed to <code>use_replication_slots=1</code>, repmgr will now set <code>slot_name</code> in the node record, if it was previously empty.</td></tr>
<tr><td><details><summary>repmgrd: rename internal shared library functions to minimize the risk of clashes with other shared libraries.</summary><p>This does not affect user-facing SQL functions. Howe</p>
</details></td></tr>
<tr><td>repmgrd: ensure short option <code>-s</code> is accepted.</td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
