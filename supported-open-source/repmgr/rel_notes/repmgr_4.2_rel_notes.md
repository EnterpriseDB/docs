---
title: Replication Manager (repmgr) 4.2 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.2_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.2 release notes

Released: 24 October 2018

repmgr 4.2 is a major release, with the main new feature being the ability to pause repmgrd, e.g. during planned maintenance operations. Various other usability enhancements and a couple of bug fixes are also included; see notes below for details.

A restart of the PostgreSQL server _is_ required for this release. For detailed upgrade instructions, see Upgrading a major version release.

On Debian-based systems, including Ubuntu, if using repmgrd please ensure that in the file `/etc/init.d/repmgrd`, the parameter `REPMGRD_OPTS` contains "`--daemonize=false`", e.g.:

```text
# additional options
REPMGRD_OPTS="--daemonize=false"
```

For further details, see repmgrd daemon configuration on Debian/Ubuntu.

For the upstream release notes, see [repmgr 4.2 release notes](https://www.repmgr.org/docs/current/release-4.2.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr cluster cleanup</code> now accepts the <code>--node-id</code> option to delete records for only one node.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/493">#493</a></td></tr>
<tr><td><details><summary>When running <code>repmgr cluster matrix</code> and <code>repmgr cluster crosscheck</code>, repmgr will report nodes unreachable via SSH, and emit return code <code>ERR_BAD_SSH</code>.</summary><p><strong>Note:</strong> Users relying on <code>repmgr cluster crosscheck</code> to return a non-zero return code as a way of detecting connectivity errors should be aware that <code>ERR_BAD_SSH</code> will be returned if there is an SSH connection error from the node where the command is executed, even if the command is able to establish that PostgreSQL connectivity is fine. Therefore the exact return code should be checked to determine what kind of connectivity error has been detected.</p>
</details></td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/246">#246</a></td></tr>
<tr><td><details><summary>repmgrd can now be &quot;paused&quot;, i.e. instructed not to take any action such as a failover, even if the prerequisites for such an action are detected.</summary><p>This removes the need to stop repmgrd on all nodes when performing a planned operation such as a switchover.</p> <p>For further details, see Pausing repmgrd.</p>
</details></td><td></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>New parameter <code>shutdown_check_timeout</code> (default: 60 seconds) added; this provides an explicit timeout for <code>repmgr standby switchover</code> to check that the demotion candidate (current primary) has shut down. Previously, the parameters <code>reconnect_attempts</code> and <code>reconnect_interval</code> were used to calculate a timeout, but these are actually intended for primary failure detection.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/504">#504</a></td></tr>
<tr><td><details><summary>New parameter <code>repmgr_bindir</code> added, to facilitate remote invocation of repmgr when the repmgr binary is located somewhere other than the PostgreSQL binary directory, as it cannot be assumed all package maintainers will install repmgr there.</summary><p>This parameter is optional; if not set (the default), repmgr will fall back to <code>pg_bindir</code> (if set).</p>
</details></td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/246">#246</a></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>repmgr: fix &quot;Missing replication slots&quot; label in <code>repmgr node check</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/507">#507</a></td></tr>
<tr><td>repmgrd: fix parsing of <code>-d/--daemonize</code> option.</td><td></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
