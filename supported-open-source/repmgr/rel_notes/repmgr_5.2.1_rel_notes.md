---
title: Replication Manager (repmgr) 5.2.1 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.2.1_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.2.1 release notes

Released: 7 December 2020

repmgr 5.2.1 is a minor release.

For the upstream release notes, see [repmgr 5.2.1 release notes](https://www.repmgr.org/docs/current/release-5.2.1.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>repmgr standby clone: option <code>--recovery-min-apply-delay</code> added, overriding any setting present in <code>repmgr.conf</code>.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Configuration: fix parsing of <code>replication_type</code> configuration parameter.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/672">#672</a></td></tr>
<tr><td>repmgr standby clone: handle case where <code>postgresql.auto.conf</code> is absent on the source node.</td><td></td></tr>
<tr><td>repmgr standby clone: in PostgreSQL 11 and later, an existing data directory's permissions will not be changed to <code>0700</code> if they are already set to <code>0750</code>.</td><td></td></tr>
<tr><td>repmgrd: prevent termination when local node not available and <code>standby_disconnect_on_failover</code> is set.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/675">#675</a></td></tr>
<tr><td>repmgrd: ensure <code>reconnect_interval</code> is correctly handled.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/673">#673</a></td></tr>
<tr><td><code>repmgr witness --help</code>: fix <code>witness unregister</code> description.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/676">#676</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
