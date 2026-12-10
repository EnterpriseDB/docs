---
title: Replication Manager (repmgr) 4.0.2 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.0.2_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.0.2 release notes

Released: 18 January 2018

repmgr 4.0.2 contains some bug fixes and small usability enhancements.

This release can be installed as a simple package upgrade from repmgr 4.0.1 or 4.0; repmgrd (if running) should be restarted.

For the upstream release notes, see [repmgr 4.0.2 release notes](https://www.repmgr.org/docs/current/release-4.0.2.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Recognize the <code>-t</code>/<code>--terse</code> option for <code>repmgr cluster event</code> to hide the <code>Details</code> column.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/360">#360</a></td></tr>
<tr><td>Add &quot;--wait-start&quot; option for <code>repmgr standby register</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/356">#356</a></td></tr>
<tr><td>Add <code>%p</code> event notification parameter for <code>repmgr standby switchover</code>.</td><td></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Add missing -W option to <code>getopt_long</code> invocation.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/350">#350</a></td></tr>
<tr><td>Automatically create slot name if missing.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/343">#343</a></td></tr>
<tr><td>Fixes to parsing output of remote repmgr invocations.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/349">#349</a></td></tr>
<tr><td>When registering BDR nodes, automatically create missing connection replication set.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/347">#347</a></td></tr>
<tr><td>Handle missing node record in <code>repmgr node rejoin</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/358">#358</a></td></tr>
</tbody></table>

## Other

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>The documentation can now be built as a single HTML file (GitHub pull request #353).</td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
