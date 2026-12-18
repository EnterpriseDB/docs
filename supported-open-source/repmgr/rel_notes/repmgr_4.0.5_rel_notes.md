---
title: Replication Manager (repmgr) 4.0.5 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.0.5_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.0.5 release notes

Released: 2 May 2018

repmgr 4.0.5 contains a number of usability enhancements related to `pg_rewind` usage, `recovery.conf` generation and (in repmgrd) handling of various corner-case situations, as well as a number of bug fixes.

For the upstream release notes, see [repmgr 4.0.5 release notes](https://www.repmgr.org/docs/current/release-4.0.5.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Various documentation improvements, with particular emphasis on the importance of setting appropriate service commands instead of relying on <code>pg_ctl</code>.</td><td></td></tr>
<tr><td>Poll demoted primary after restart as a standby during a switchover operation.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/408">#408</a></td></tr>
<tr><td>Add configuration parameter <code>config_directory</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/424">#424</a></td></tr>
<tr><td>Add sanity check if <code>--upstream-node-id</code> not supplied when executing <a href="https://www.repmgr.org/docs/current/repmgr-standby-register.html">repmgr standby register</a>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/395">#395</a></td></tr>
<tr><td>Enable pg_rewind to be used with PostgreSQL 9.3/9.4.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/413">#413</a></td></tr>
<tr><td>When generating replication connection strings, set <code>dbname=replication</code> if appropriate.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/421">#421</a></td></tr>
<tr><td>Enable provision of <code>archive_cleanup_command</code> in <code>recovery.conf</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/416">#416</a></td></tr>
<tr><td>Actively check for node to rejoin cluster.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/415">#415</a></td></tr>
<tr><td>repmgrd: set <code>connect_timeout=2</code> (if not explicitly set) when pinging a server.</td><td></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Fix display of conninfo parsing error messages.</td><td></td></tr>
<tr><td>Fix minimum accepted value for <code>degraded_monitoring_timeout</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/411">#411</a></td></tr>
<tr><td>Fix superuser password handling.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/400">#400</a></td></tr>
<tr><td>Fix parsing of <code>archive_ready_critical</code> configuration file parameter.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/426">#426</a></td></tr>
<tr><td>Fix <code>repmgr cluster crosscheck</code> output.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/389">#389</a></td></tr>
<tr><td>Fix memory leaks in witness code.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/402">#402</a></td></tr>
<tr><td>repmgrd: handle <code>pg_ctl promote</code> timeout.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/425">#425</a></td></tr>
<tr><td>repmgrd: handle failover situation with only two nodes in the primary location, and at least one node in another location.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/407">#407</a></td></tr>
<tr><td>repmgrd: prevent standby connection handle from going stale.</td><td></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
