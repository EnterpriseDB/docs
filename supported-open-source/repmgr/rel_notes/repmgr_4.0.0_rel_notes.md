---
title: Replication Manager (repmgr) 4.0.0 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.0.0_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.0.0 release notes

Released: 21 November 2017

repmgr 4.0 is an entirely new version of repmgr, implementing repmgr as a native PostgreSQL extension, adding new and improving existing features, and making repmgr more user-friendly and intuitive to use. The new code base will make it easier to add additional functionality for future releases.

This release changes how you set up and configure repmgr. Some configuration file settings changed for consistency and clarity. The changes are covered in detail in the table that follows.

To standardise terminology, from this release `primary` is used to denote the read/write node in a streaming replication cluster. `master` is still accepted as an alias for repmgr commands (e.g. `repmgr master register`).

For detailed instructions on upgrading from repmgr 3.x, see [upgrading from repmgr 3](https://www.repmgr.org/docs/current/upgrading-from-repmgr-3.html).

For the upstream release notes, see [repmgr 4.0.0 release notes](https://www.repmgr.org/docs/current/release-4.0.0.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><em>improved switchover</em>: the <code>switchover</code> process has been improved and streamlined, speeding up the switchover process and can also instruct other standbys to follow the new primary once the switchover has completed. See <a href="https://www.repmgr.org/docs/current/performing-switchover.html">performing switchover</a> for more details.</td></tr>
<tr><td><em>&quot;--dry-run&quot; option</em>: many repmgr commands now provide a <code>--dry-run</code> option which will execute the command as far as possible without making any changes, which will enable possible issues to be identified before the intended operation is actually carried out.</td></tr>
<tr><td><em>easier upgrades</em>: repmgr is now implemented as a native PostgreSQL extension, which means future upgrades can be carried out by installing the upgraded package and issuing <a href="https://www.postgresql.org/docs/current/sql-alterextension.html">ALTER EXTENSION repmgr UPDATE</a>.</td></tr>
<tr><td><em>improved logging output</em>: repmgr (and repmgrd) now provide more explicit logging output giving a better picture of what is going on. Where appropriate, <code>DETAIL</code> and <code>HINT</code> log lines provide additional detail and suggestions for resolving problems. Additionally, repmgrd now emits informational log lines at regular, configurable intervals to confirm that it's running correctly and which node(s) it's monitoring.</td></tr>
<tr><td><em>automatic configuration file location in packages</em>: Many operating system packages place the repmgr configuration files in a version-specific subdirectory, e.g. <code>/etc/repmgr/9.6/repmgr.conf</code>; repmgr now makes it easy for package maintainers to provide a patch with the actual file location, meaning <code>repmgr.conf</code> does not need to be provided explicitly. This is currently the case for 2ndQuadrant-provided <code>.deb</code> and <code>.rpm</code> packages.</td></tr>
<tr><td><em>monitoring and status checks</em>: New commands <a href="https://www.repmgr.org/docs/current/repmgr-node-check.html">repmgr node check</a> and <a href="https://www.repmgr.org/docs/current/repmgr-node-status.html">repmgr node status</a> providing information about a node's status and replication-related monitoring output.</td></tr>
<tr><td><em>node rejoin</em>: New commands <a href="https://www.repmgr.org/docs/current/repmgr-node-rejoin.html">repmgr node rejoin</a> enables a failed primary to be rejoined to a replication cluster, optionally using <code>pg_rewind</code> to synchronise its data, (note that <code>pg_rewind</code> may not be useable in some circumstances).</td></tr>
<tr><td><em>automatic failover</em>: improved detection of node status; promotion decision based on a consensual model, with the promoted primary explicitly informing other standbys to follow it. The repmgrd daemon will continue functioning even if the monitored PostgreSQL instance is down, and resume monitoring if it reappears. Additionally, if the instance's role has changed (typically from a primary to a standby, e.g. following reintegration of a failed primary using <a href="https://www.repmgr.org/docs/current/repmgr-node-rejoin.html">repmgr node rejoin</a>) repmgrd will automatically resume monitoring it as a standby.</td></tr>
<tr><td><details><summary><em>new documentation</em>: the existing documentation spread over multiple text files has been consolidated into DocBook format (as used by the main PostgreSQL project) and is now available online in HTML format.</summary><p>The DocBook files can easily be used to create versions of the documentation in other formats such as PDF.</p>
</details></td></tr>
<tr><td><code>--dry-run</code>: repmgr will attempt to perform the action as far as possible without making any changes to the database.</td></tr>
<tr><td><details><summary><code>--upstream-node-id</code>: use to specify the upstream node the standby will connect later stream from, when cloning and registering a standby.</summary><p>This replaces the configuration file parameter <code>upstream_node</code>. as the upstream node is set when the standby is initially cloned, but can change over the lifetime of an installation (due to failovers, switchovers etc.) so it's pointless/confusing keeping the original value around in <code>repmgr.conf</code>.</p>
</details></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><code>--replication-user</code> has been deprecated; it has been replaced by the configuration file option <code>replication_user</code>. The value (which defaults to the user provided in the <code>conninfo</code> string) will be stored in the repmgr metadata for use by <a href="https://www.repmgr.org/docs/current/repmgr-standby-clone.html">repmgr standby clone</a> and <a href="https://www.repmgr.org/docs/current/repmgr-standby-follow.html">repmgr standby follow</a>.</td></tr>
<tr><td><code>--recovery-min-apply-delay</code> is now a configuration file parameter <code>recovery_min_apply_delay</code>, to ensure the setting does not get lost when a standby follows a new upstream.</td></tr>
<tr><td><code>--no-conninfo-password</code> is deprecated; a password included in the environment variable <code>PGPASSWORD</code> will no longer be added to <code>primary_conninfo</code> by default; to force the inclusion of a password (not recommended), use the new configuration file parameter <code>use_primary_conninfo_password</code>. For details, see section <a href="https://www.repmgr.org/docs/current/cloning-advanced-managing-passwords.html">cloning advanced managing passwords</a>.</td></tr>
<tr><td><code>--monitoring-history</code> is deprecated and is replaced by the configuration file option <code>monitoring_history</code>. This enables the setting to be changed without having to modify system service files.</td></tr>
<tr><td>node_id.</td></tr>
<tr><td>node_name.</td></tr>
<tr><td>conninfo.</td></tr>
<tr><td>data_directory.</td></tr>
<tr><td><code>node</code> is now <code>node_id</code>.</td></tr>
<tr><td><code>name</code> is now <code>node_name</code>.</td></tr>
<tr><td><code>barman_server</code> is now <code>barman_host</code>.</td></tr>
<tr><td><code>master_reponse_timeout</code> is now <code>async_query_timeout</code> (to better indicate its purpose).</td></tr>
<tr><td><code>loglevel</code> is now <code>log_level</code>.</td></tr>
<tr><td><code>logfile</code> is now <code>log_file</code>.</td></tr>
<tr><td><code>logfacility</code> is now <code>log_facility</code>.</td></tr>
<tr><td><code>cluster</code> has been removed.</td></tr>
<tr><td><code>upstream_node</code> - see note about <code>--upstream-node-id</code> above.</td></tr>
<tr><td><code>retry_promote_interval_secs</code>this is now redundant due to changes in the failover/promotion mechanism; the new equivalent is <code>primary_notification_timeout</code>.</td></tr>
<tr><td>default value for <code>log_level</code> is <code>INFO</code> rather than <code>NOTICE</code>.</td></tr>
<tr><td>new parameter <code>log_status_interval</code>, which causes repmgrd to emit a status log line at the specified interval.</td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
