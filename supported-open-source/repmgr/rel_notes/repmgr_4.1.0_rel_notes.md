---
title: Replication Manager (repmgr) 4.1.0 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.1.0_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.1.0 release notes

Released: 31 July 2018

repmgr 4.1.0 introduces some changes to repmgrd behaviour and some additional configuration parameters.

This release can be installed as a simple package upgrade from repmgr 4.0 \~ 4.0.6. The following post-upgrade steps must be carried out:

- Execute `ALTER EXTENSION repmgr UPDATE` on the primary server in the database where repmgr is installed.
- repmgrd must be restarted on all nodes where it is running.

A restart of the PostgreSQL server is _not_ required for this release (unless upgrading from repmgr 3.x).

See [upgrading repmgr extension](https://www.repmgr.org/docs/current/upgrading-repmgr-extension.html) for more details.

Configuration changes are backwards-compatible and no changes to `repmgr.conf` are required. However users should review the changes listed below.

**Repository changes**

Coinciding with this release, the 2ndQuadrant repository structure has changed. See section [installation packages](https://www.repmgr.org/docs/current/installation-packages.html) for details, particularly if you are using a RPM-based system.

For the upstream release notes, see [repmgr 4.1.0 release notes](https://www.repmgr.org/docs/current/release-4.1.0.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr</code>: always exit with an error if an unrecognised command line option is provided. This matches the behaviour of other PostgreSQL utilities such as <code>psql</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/464">#464</a></td></tr>
<tr><td><code>repmgr</code>: add <code>-q/--quiet</code> option to suppress non-error output.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/468">#468</a></td></tr>
<tr><td><code>repmgr cluster show</code>, <code>repmgr node check</code> and <code>repmgr node status</code> return non-zero exit code if node status issues detected.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/456">#456</a></td></tr>
<tr><td>Add <code>--csv</code> output option for <code>repmgr cluster event</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/471">#471</a></td></tr>
<tr><td><code>repmgr witness unregister</code> can be run on any node, by providing the ID of the witness node with <code>--node-id</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/472">#472</a></td></tr>
<tr><td><code>repmgr standby switchover</code> will refuse to run if an exclusive backup is taking place on the current primary.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/476">#476</a></td></tr>
<tr><td>repmgrd: create a PID file by default. For details, see <a href="https://www.repmgr.org/docs/current/repmgrd-pid-file.html">repmgrd pid file</a>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/457">#457</a></td></tr>
<tr><td>repmgrd: daemonize process by default. In case, for whatever reason, the user does not wish to daemonize the process, provide <code>--daemonize=false</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/458">#458</a></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>Default for <a href="https://www.repmgr.org/docs/current/repmgr-conf-log-level.html">repmgr conf log level</a> is now <code>INFO</code>. This produces additional informative log output, without creating excessive additional log file volume, and matches the setting assumed for examples in the documentation.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/470">#470</a></td></tr>
<tr><td><code>recovery_min_apply_delay</code> now accepts a minimum value of <code>zero</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/448">#448</a></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr standby register --wait-sync</code>: fix behaviour when no timeout provided.</td><td></td></tr>
<tr><td><code>repmgr cluster cleanup</code>: add missing help options./#462).</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/461">#461</a></td></tr>
<tr><td>Ensure witness node follows new primary after switchover.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/453">#453</a></td></tr>
<tr><td><code>repmgr node check</code> and <code>repmgr node status</code>: fix witness node handling.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/451">#451</a></td></tr>
<tr><td>When using <code>repmgr standby clone</code> with <code>--recovery-conf-only</code> and replication slots, ensure <code>primary_slot_name</code> is set correctly.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/474">#474</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
