---
title: Replication Manager (repmgr) 5.2.0 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.2.0_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.2.0 release notes

Released: 22 October 2020

repmgr 5.2.0 is a major release.

This release provides support for [PostgreSQL 13](https://www.postgresql.org/docs/13/release-13.html), released in September 2020.

This release removes support for PostgreSQL 9.3, which was [designated EOL in November 2018](https://www.postgresql.org/docs/9.3/release-9-3-25.html).

For the upstream release notes, see [repmgr 5.2.0 release notes](https://www.repmgr.org/docs/current/release-5.2.0.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Configuration: support <code>include</code>, <code>include_dir</code> and <code>include_if_exists</code> directives (see <a href="https://www.repmgr.org/docs/current/configuration-file-include-directives.html">configuration file include directives</a>).</td></tr>
<tr><td><details><summary><code>repmgr standby switchover</code>: Improve sanity check failure log output from the demotion candidate.</summary><p>If database connection configuration is not consistent across all nodes, it's possible remote repmgr invocations (e.g. during switchover, from the promotion candidate to the demotion candidate) will not be able to connect to the database. This will now be explicitly reported as a database connection failure, rather than as a failure of the respective sanity check.</p>
</details></td></tr>
<tr><td>repmgr cluster crosscheck / repmgr cluster matrix: improve text mode output format, in particular so that node identifiers of arbitrary length are displayed correctly.</td></tr>
<tr><td>repmgr primary unregister: the <code>--force</code> can be provided to unregister an active primary node, provided it has no registered standby nodes.</td></tr>
<tr><td>repmgr standby clone: new option <code>--verify-backup</code> to run PostgreSQL's <a href="https://www.postgresql.org/docs/13/app-pgverifybackup.html">pg_verifybackup</a> utility after cloning a standby to verify the integrity of the copied data (PostgreSQL 13 and later).</td></tr>
<tr><td>repmgr standby clone: when cloning from Barman, setting <code>--waldir</code> (PostgreSQL 9.6 and earlier: <code>--xlogdir</code>) in <code>pg_basebackup_options</code> will cause repmgr to create a WAL directory outside of the main data directory and symlink it from there, in the same way as would happen when cloning using <code>pg_basebackup</code>.</td></tr>
<tr><td><details><summary>repmgr standby follow: In PostgreSQL 13 and later, a standby no longer requires a restart to follow a new upstream node.</summary><p>The old behaviour (always restarting the standby to follow a new node) can be restored by setting the configuration file parameter <code>standby_follow_restart</code> to <code>true</code>.</p>
</details></td></tr>
<tr><td>repmgr node rejoin: enable a node to attach to a target node even the target node has a lower timeline (PostgreSQL 9.6 and later).</td></tr>
<tr><td>repmgr node rejoin: in PostgreSQL 13 and later, support <code>pg_rewind</code>'s ability to automatically run crash recovery on a PostgreSQL instance which was not shut down cleanly.</td></tr>
<tr><td>repmgr node check: option <code>--db-connection</code> added to check if repmgr can connect to the database on the local node.</td></tr>
<tr><td>repmgr node check: report database connection error if the <code>--optformat</code> was provided.</td></tr>
<tr><td>Improve handling of pg_control read errors.</td></tr>
<tr><td>It is now possible to dump the contents of repmgr metadata tables with <code>pg_dump</code>.</td></tr>
<tr><td><details><summary>Following additional parameters can be provided to <code>failover_validation_command</code>:</summary><ul> <li><code>%n</code>: node ID</li> <li><code>%a</code>: node name</li> <li><code>%v</code>: number of visible nodes</li> <li><code>%u</code>: number of shared upstream nodes</li> <li><code>%t</code>: total number of nodes</li> </ul>
</details></td></tr>
<tr><td>Configuration option <code>always_promote</code> (default: <code>false</code>) to control whether a node should be promoted if the repmgr metadata is not up-to-date on that node.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>repmgr standby clone: fix issue with cloning from Barman where the tablespace mapping file was not flushed to disk before attempting to retrieve files from Barman.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/650">#650</a></td></tr>
<tr><td>repmgr node rejoin: ensure that when verifying a standby node has attached to its upstream, the node has started streaming before confirming the success of the rejoin operation.</td><td></td></tr>
<tr><td>repmgrd: ensure primary connection is reset if same as upstream.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/633">#633</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
