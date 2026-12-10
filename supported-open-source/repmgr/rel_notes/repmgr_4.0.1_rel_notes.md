---
title: Replication Manager (repmgr) 4.0.1 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.0.1_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.0.1 release notes

Released: 13 December 2017

repmgr 4.0.1 is a bugfix release.

For the upstream release notes, see [repmgr 4.0.1 release notes](https://www.repmgr.org/docs/current/release-4.0.1.html).

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>ensure correct return codes are returned for <code>repmgr node check --action=</code> operations.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/340">#340</a></td></tr>
<tr><td>Fix <a href="https://www.repmgr.org/docs/current/repmgr-cluster-show.html">repmgr cluster show</a> when <code>repmgr</code> schema not set in search path.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/341">#341</a></td></tr>
<tr><td>When using <code>--force-rewind</code> with <a href="https://www.repmgr.org/docs/current/repmgr-node-rejoin.html">repmgr node rejoin</a> delete any replication slots copied by <code>pg_rewind</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/334">#334</a></td></tr>
<tr><td>Only perform sanity check on accessibility of configuration files outside the data directory when <code>--copy-external-config-files</code> provided.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/342">#342</a></td></tr>
<tr><td>Initialise &quot;voting_term&quot; table in application, not extension SQL.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/344">#344</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
