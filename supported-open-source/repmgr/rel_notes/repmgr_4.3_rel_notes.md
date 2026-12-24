---
title: Replication Manager (repmgr) 4.3 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.3_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.3 release notes

Released: 2 April 2019

repmgr 4.3 is a major release.

For details on how to upgrade an existing repmgr installation, see documentation section Upgrading a major version release.

If repmgrd is in use, a PostgreSQL restart _is_ required; in that case we suggest combining this repmgr upgrade with the next PostgreSQL minor release, which will require a PostgreSQL restart in any case.

On Debian-based systems, including Ubuntu, if using repmgrd please ensure that in the file `/etc/init.d/repmgrd`, the parameter `REPMGRD_OPTS` contains "`--daemonize=false`", e.g.:

```text
# additional options
REPMGRD_OPTS="--daemonize=false"
```

For further details, see repmgrd configuration on Debian/Ubuntu.

For the upstream release notes, see [repmgr 4.3 release notes](https://www.repmgr.org/docs/current/release-4.3.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr standby follow</code>: option <code>--upstream-node-id</code> can now be used to specify another standby to follow.</td><td></td></tr>
<tr><td><code>repmgr standby follow</code>: verify that it is actually possible to follow another node.</td><td></td></tr>
<tr><td><code>repmgr node rejoin</code>: verify that it is actually possible to attach the node to the current primary.</td><td></td></tr>
<tr><td><details><summary>New commands <code>repmgr daemon start</code> and <code>repmgr daemon stop</code>: these provide a standardized way of starting and stopping repmgrd.</summary><p><strong>Note:</strong> These commands require the configuration file settings <code>repmgrd_service_start_command</code> and <code>repmgrd_service_stop_command</code> in <code>repmgr.conf</code> to be set.</p>
</details></td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/528">#528</a></td></tr>
<tr><td><code>repmgr daemon status</code> additionally displays the node priority and the interval (in seconds) since the repmgrd instance last verified its upstream node was available.</td><td></td></tr>
<tr><td><details><summary>Add <code>--compact</code> option to <code>repmgr cluster show</code>.</summary><p>This makes it easier to copy the output into emails, chats etc. as a compact table.</p>
</details></td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/521">#521</a></td></tr>
<tr><td><details><summary><code>repmgr cluster show</code>: differentiate between unreachable nodes and nodes which are running but rejecting connections.</summary><p>This makes it possible to see whether a node is unreachable at network level, or if it is running but rejecting connections for some reason.</p>
</details></td><td></td></tr>
<tr><td>Add <code>--dry-run</code> to <code>repmgr standby promote</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/522">#522</a></td></tr>
<tr><td><code>repmgr --version-number</code> outputs the &quot;raw&quot; repmgr version number (e.g. <code>40300</code>). This is intended for use by scripts etc. requiring an easily parseable representation of the repmgr version.</td><td></td></tr>
<tr><td><code>repmgr node check --data-directory-config</code> option added; this is to confirm repmgr is correctly configured.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/523">#523</a></td></tr>
<tr><td>Add check to <code>repmgr standby switchover</code> to ensure the data directory on the demotion candidate is configured correctly in <code>repmgr.conf</code>. This is to ensure that repmgr, when remotely executed on the demotion candidate, can correctly verify that PostgreSQL on the demotion candidate was shut down cleanly.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/523">#523</a></td></tr>
<tr><td><details><summary>repmgrd will no longer consider nodes where repmgrd is not running as promotion candidates.</summary><p>Previously, if repmgrd was not running on a node, but that node qualified as the promotion candidate, it would never be promoted due to the absence of a running repmgrd.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Add option <code>connection_check_type</code> to enable selection of the method repmgrd uses to determine whether the upstream node is available.</summary><p>Possible values are <code>ping</code> (default; uses <code>PQping</code> to determine server availability), <code>connection</code> (attempts to make a new connection to the upstream node), and <code>query</code> (determines server availability by executing an SQL statement on the node via the existing connection).</p>
</details></td><td></td></tr>
<tr><td>New configuration option <code>failover_validation_command</code> to allow an external mechanism to validate the failover decision made by repmgrd.</td><td></td></tr>
<tr><td>New configuration option <code>standby_disconnect_on_failover</code> to force standbys to disconnect their WAL receivers before making a failover decision.</td><td></td></tr>
<tr><td>In a failover situation, repmgrd will not attempt to promote a node if another primary has already appeared (e.g. by being promoted manually).</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/420">#420</a></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr cluster show</code>: fix display of node IDs with multiple digits.</td><td></td></tr>
<tr><td>ensure <code>repmgr primary unregister</code> behaves correctly when executed on a witness server.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/548">#548</a></td></tr>
<tr><td>ensure <code>repmgr standby register</code> fails when <code>--upstream-node-id</code> is the same as the local node ID.</td><td></td></tr>
<tr><td>repmgr: when executing <code>repmgr standby clone</code>, recheck primary/upstream connection(s) after the data copy operation is complete, as these may have gone away.</td><td></td></tr>
<tr><td>repmgr: when executing <code>repmgr standby switchover</code>, prevent escaping issues with connection URIs when executing <code>repmgr node rejoin</code> on the demotion candidate.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/525">#525</a></td></tr>
<tr><td>repmgr: when executing <code>repmgr standby switchover</code>, verify the standby (promotion candidate) is currently attached to the primary (demotion candidate).</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/519">#519</a></td></tr>
<tr><td>repmgr: when executing <code>repmgr standby switchover</code>, avoid a potential race condition when comparing received WAL on the standby to the primary's shutdown location, as the standby's walreceiver may not have yet flushed all received WAL to disk.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/518">#518</a></td></tr>
<tr><td>repmgr: when executing <code>repmgr witness register</code>, check the node to connected is actually the primary (i.e. not the witness server).</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/528">#528</a></td></tr>
<tr><td><code>repmgr node check</code> will only consider physical replication slots, as the purpose of slot checks is to warn about potential issues with streaming replication standbys which are no longer attached.</td><td></td></tr>
<tr><td>repmgrd: on a cascaded standby, don't fail over if <code>failover=manual</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/531">#531</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
