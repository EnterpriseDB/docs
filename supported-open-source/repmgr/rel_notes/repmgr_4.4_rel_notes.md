---
title: Replication Manager (repmgr) 4.4 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.4_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.4 release notes

Released: 27 June 2019

repmgr 4.4 is a major release.

For details on how to upgrade an existing repmgr installation, see documentation section Upgrading a major version release.

If repmgrd is in use, a PostgreSQL restart _is_ required; in that case we suggest combining this repmgr upgrade with the next PostgreSQL minor release, which will require a PostgreSQL restart in any case.

On Debian-based systems, including Ubuntu, if using repmgrd please ensure that in the file `/etc/init.d/repmgrd`, the parameter `REPMGRD_OPTS` contains "`--daemonize=false`", e.g.:

```text
# additional options
REPMGRD_OPTS="--daemonize=false"
```

For further details, see repmgrd configuration on Debian/Ubuntu.

For the upstream release notes, see [repmgr 4.4 release notes](https://www.repmgr.org/docs/current/release-4.4.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><code>repmgr standby clone</code>: prevent a standby from being cloned from a witness server (PostgreSQL 9.6 and later only).</td></tr>
<tr><td><details><summary><code>repmgr witness register</code>: prevent a witness server from being registered on the replication cluster primary server (PostgreSQL 9.6 and later only).</summary><p>Registering a witness on the primary node would defeat the purpose of having a witness server, which is intended to remain running even if the cluster's primary goes down.</p>
</details></td></tr>
<tr><td><code>repmgr standby follow</code>: note that an active, reachable cluster primary is required for this command; and provide a more helpful error message if no reachable primary could be found.</td></tr>
<tr><td>repmgr: when executing <code>repmgr standby switchover</code>, if <code>--siblings-follow</code> is not supplied, list all nodes which repmgr considers to be siblings (this will include the witness server, if in use), and which will remain attached to the old primary.</td></tr>
<tr><td><details><summary>repmgr: when executing <code>repmgr standby switchover</code>, ignore nodes which are unreachable and marked as inactive. Previously it would abort if any node was unreachable, as that means it was unable to check if repmgrd is running.</summary><p>However if the node has been marked as inactive in the repmgr metadata, it's reasonable to assume the node is no longer part of the replication cluster and does not need to be checked.</p>
</details></td></tr>
<tr><td><code>repmgr standby switchover</code> and <code>repmgr standby promote</code>: when executing with the <code>--dry-run</code> option, continue checks as far as possible even if errors are encountered.</td></tr>
<tr><td><details><summary><code>repmgr standby promote</code>: add <code>--siblings-follow</code> (similar to <code>repmgr standby switchover</code>).</summary><p><strong>Note:</strong> If using repmgrd, when invoking <code>repmgr standby promote</code> (either directly via the <code>promote_command</code>, or in a script called via <code>promote_command</code>), <code>--siblings-follow</code> <em>must not</em> be included as a command line option for <code>repmgr standby promote</code>.</p>
</details></td></tr>
<tr><td><code>repmgr standby switchover</code>: add <code>--repmgrd-force-unpause</code> to unpause all repmgrd instances after executing a switchover. This will ensure that any repmgrd instances which were paused before the switchover will be unpaused.</td></tr>
<tr><td><code>repmgr daemon status</code>: make output similar to that of <code>repmgr cluster show</code> for consistency and to make it easier to identify nodes not in the expected state.</td></tr>
<tr><td><code>repmgr cluster show</code>: display each node's timeline ID (PostgreSQL 9.6 and later only).</td></tr>
<tr><td><details><summary><code>repmgr cluster show</code> and <code>repmgr daemon status</code>: show the upstream node name as reported by each individual node - this helps visualise situations where the cluster is in an unexpected state, and provide a better idea of the actual cluster state.</summary><p>For example, if a cluster has divided somehow and a set of nodes are following a new primary, when running either of these commands, repmgr will now show the name of the primary those nodes are actually following, rather than the now outdated node name recorded on the other side of the &quot;split&quot;. A warning will also be issued about the unexpected situation.</p>
</details></td></tr>
<tr><td><code>repmgr cluster show</code> and <code>repmgr daemon status</code>: check if a node is attached to its advertised upstream node, and issue a warning if the node is not attached.</td></tr>
<tr><td><details><summary>On the primary node, repmgrd is now able to monitor standby connections and, if the number of nodes connected falls below a certain (configurable) value, execute a custom script.</summary><p>This provided an additional method for fencing an isolated primary node, and/or taking other action if one or more standys become disconnected.</p> <p>See section Monitoring standby disconnections on the primary node for more details.</p>
</details></td></tr>
<tr><td><details><summary>In a failover situation, repmgrd nodes on the standbys of the failed primary are now able confirm among themselves that none can still see the primary before continuing with the failover.</summary><p>The <code>repmgr.conf</code> option <code>primary_visibility_consensus</code> must be set to <code>true</code> to enable this functionality.</p> <p>See section <a href="https://www.repmgr.org/docs/current/repmgrd-primary-visibility-consensus.html">repmgrd primary visibility consensus</a> for more details.</p>
</details></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>Ensure BDR2-specific functionality cannot be used on BDR3 and later.</summary><p>The BDR support present in repmgr is for specific BDR2 use cases.</p>
</details></td></tr>
<tr><td>repmgr: when executing <code>repmgr standby clone</code> in <code>--dry-run</code> mode, ensure provision of the <code>--force</code> option does not result in an existing data directory being modified in any way.</td></tr>
<tr><td>repmgr: when executing <code>repmgr primary register</code> with the <code>--force</code> option, if another primary record exists but the associated node is unreachable (or running as a standby), set that node's record to inactive to enable the current node to be registered as a primary.</td></tr>
<tr><td>repmgr: when executing <code>repmgr standby clone</code> with the <code>--upstream-conninfo</code>, ensure that <code>application_name</code> is set correctly in <code>primary_conninfo</code>.</td></tr>
<tr><td>repmgr: when executing <code>repmgr standby switchover</code>, don't abort if one or more nodes are not reachable <em>and</em> they are marked as inactive.</td></tr>
<tr><td>repmgr: canonicalize the data directory path when parsing the configuration file, so the provided path matches the path PostgreSQL reports as its data directory. Otherwise, if e.g. the data directory is configured with a trailing slash, <code>repmgr node check --data-directory-config</code> will return a spurious error.</td></tr>
<tr><td>repmgrd: fix memory leak which occurs while the monitored PostgreSQL node is <em>not</em> running.</td></tr>
</tbody></table>

## Other

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>The repmgr documentation has been converted to DocBook XML format, as currently used by the main PostgreSQL project. This means it can now be built against any PostgreSQL version from 9.5 (previously it was not possible to build the documentation against PostgreSQL 10 or later), and makes it easier to provide the documentation in other formats such as PDF.</summary><p>For further details see: <a href="https://www.repmgr.org/docs/current/installation-build-repmgr-docs.html">installation build repmgr docs</a></p>
</details></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
