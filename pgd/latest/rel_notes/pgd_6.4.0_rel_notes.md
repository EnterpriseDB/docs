---
title: PGD 6.4.0 release notes
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/rel_notes/pgd_6.4.0_rel_notes/
lastModified: 2026-12-10T22:26:47Z
---

# PGD 6.4.0 release notes

Released: 26 May 2026

PGD 6.4.0 includes new features, enhancements, and bug fixes.

## Highlights

- **[Quorum Commit](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/):** A new commit scope kind that enforces pre-commit coordination across the cluster. A majority of nodes must agree before any node commits a transaction. If agreement isn't reached, the transaction rolls back everywhere, guaranteeing a consistent global view with no conflicting updates and no divergence across nodes.
- **[Transaction pooling via Connection Manager](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/connection-pooling/):** Connection Manager now supports transaction-mode connection pooling in addition to session-mode pooling. In transaction pooling mode, a backend connection is held only for the duration of a transaction, reducing pressure on `max_connections` and improving scalability under high concurrency.
- **[Large object support](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/large-objects/):** PGD 6.4.0 adds support for large objects in distributed deployments. PGD replicates large objects across all nodes and generates globally unique OIDs using galloc sequences to eliminate conflicts. The standard `lo_*` API, including `lo_import` and `lo_export`, works transparently through Connection Manager, so applications using large objects can migrate to PGD without changes to their architecture.

## Features

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>Added configurable apply error policy for handling replication failures.</summary><p>PGD now provides a configurable policy for handling replication apply failures. When a transaction fails to apply, PGD can capture the failed changes and expose them for review and resolution via new SQL functions. Configure the policy per node group using <code>bdr.alter_node_group_option</code>. For more information, see <a href="https://www.enterprisedb.com/docs/pgd/latest/recovering-from-failures/apply-error-policy/">Handling replication apply errors</a>.</p>
</details></td></tr>
<tr><td><details><summary>Added support for logically replicated large objects.</summary><p>PGD now provides its own implementation of large objects as a drop-in replacement for the built-in Postgres large objects. PGD large objects are logically replicated across all nodes in the cluster. The feature is available via <code>bdr.lo_</code> functions directly, or transparently via <code>bdr.override_large_objects</code>. For more information, see <a href="https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/large-objects/">Replicated large objects</a> and the <a href="https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/large-objects/">large object functions reference</a>.</p>
</details></td></tr>
<tr><td><details><summary>Added the <code>pgd raft sync-snapshot</code> command to synchronize Raft state.</summary><p>New <a href="https://www.enterprisedb.com/docs/pgd/latest/reference/cli/command_ref/raft/sync-snapshot/"><code>pgd raft sync-snapshot</code></a> command that synchronizes the Raft state across all nodes by disabling Raft, exporting state from the leader node, importing it on all nodes, and re-enabling Raft. Use <code>--group</code> to specify a target group; defaults to global group.</p>
</details></td></tr>
<tr><td><details><summary>Added <a href="https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/functions/#bdrtransfer_all_leaderships"><code>bdr.transfer_all_leaderships</code></a> to transfer write and Raft leadership away from the local node.</summary><p>Transfers write and Raft leadership away from the local node across all groups, useful for draining a node before maintenance.</p>
</details></td></tr>
</tbody></table>

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Parallel apply is now compatible with Quorum Commit.</summary><p>Unlike Group Commit, Quorum Commit is compatible with parallel apply. Quorum Commit improves on legacy Group Commit, which was only supported with <code>num_writers = 1</code>.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Enhanced the <code>pgd raft show</code> command to display more information.</summary><p><a href="https://www.enterprisedb.com/docs/pgd/latest/reference/cli/command_ref/raft/show/"><code>pgd raft show</code></a> now displays three sections by default to provide deeper visibility into the Raft consensus layer: State (consensus state), Followers (follower status as seen from the leader), and Journal (global journal details).</p>
</details></td><td></td></tr>
<tr><td><details><summary>Connection Manager now respects <code>IntervalStyle</code> specified in connection startup parameters.</summary><p>Previously, <code>IntervalStyle</code> was only supported via the <code>options</code> connection parameter. Connection Manager now correctly applies <code>IntervalStyle</code> when specified directly as a startup parameter.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Improved Connection Manager idle connection handling on topology and configuration changes.</summary><p>Connection Manager now closes outdated idle connections proactively on topology or configuration changes, and reports server connection errors directly to the client.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Added per-subgroup connection string support via <code>node_group_dsn</code>.</summary><p>A new <code>node_group_dsn</code> column in <code>bdr.node_config</code> lets nodes within the same subgroup use a dedicated connection string, useful in Kubernetes and cloud environments to reduce egress costs. Set it via <a href="https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/nodes-management-interfaces/#bdralter_node_option"><code>bdr.alter_node_option</code></a>.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Enhanced <a href="https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/functions/#bdrrouting_leadership_transfer"><code>bdr.routing_leadership_transfer</code></a> to support automatic candidate selection.</summary><p><code>bdr.routing_leadership_transfer</code> now accepts <code>NULL</code> for <code>leader_name</code>, triggering automatic selection of the best candidate based on write leader progress. Automatic selection is the recommended approach when using Quorum Commit as the commit scope kind. Requires PGD 6.4 with Raft protocol version 6004 or above.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Connection Manager now reloads Postgres configuration parameters dynamically on <code>SIGHUP</code>.</summary><p>Previously, configuration parameters were only loaded on Connection Manager process start. Connection Manager now reloads them on <code>SIGHUP</code> without requiring a restart.</p>
</details></td><td></td></tr>
<tr><td><details><summary>DDL on objects in the <code>bdr</code> schema is no longer permitted.</summary><p>Database users can no longer create or modify database objects in the <code>bdr</code> schema, or set the namespace of an object to the <code>bdr</code> schema. This restriction prevents catalog corruption and extension upgrade issues that such operations could cause. For more information, see <a href="https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrallow_bdr_schema_changes"><code>bdr.allow_bdr_schema_changes</code></a>.</p>
</details></td><td>53224</td></tr>
<tr><td><details><summary>Added sanity checks for joining and parting nodes in CAMO-configured groups.</summary><p>Attempting to join a data node to a group where existing nodes are configured as CAMO partners, or to part a data node when the group's <code>default_commit_scope</code> or the local node's <code>bdr.commit_scope</code> is set to a CAMO commit scope, now raises an error. To perform these operations, drop the CAMO commit scope first.</p>
</details></td><td>55212</td></tr>
<tr><td><details><summary>The configuration parameter <code>bdr.enable_auto_sync_reconcile</code> is now visible in <code>pg_settings</code>.</summary><p>The <code>bdr.enable_auto_sync_reconcile</code> configuration parameter is now exposed in the <code>pg_settings</code> view, making it visible to monitoring tools.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Improved log output when the transaction change tracker buffer is exceeded.</summary><p>The emitted log message now makes it clear that the issue is transient and that processing resumes following an automatic restart of the writer.</p>
</details></td><td></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Fixed zero OID assigned to tablespaces during logical join sync.</summary><p><code>bdr_tablespace_upsert()</code> wasn't setting the OID when inserting a new tablespace, causing a duplicate key violation when multiple user tablespaces were synced during logical join.</p>
</details></td><td>59715</td></tr>
<tr><td><details><summary>Fixed <code>pgd assess</code> command failing on Postgres instances without the <code>bdr</code> extension.</summary><p>The <code>pgd assess</code> command was failing with <code>ERROR: schema &quot;bdr&quot; does not exist</code>. The command now gracefully handles instances without the <code>bdr</code> extension installed by checking for the <code>bdr</code> schema first, and performs the full assessment with compatibility suggestions for both PGD Essential and Expanded editions.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed a memory leak in the walsender for the temporary replication slot used by joining nodes.</summary><p>Fixed a memory leak in <code>bdr_copy_to_repl_dest_receiver_receive</code>, where per-row allocations in the walsender for the temporary replication slot used by joining nodes were not freed correctly.</p>
</details></td><td>59663</td></tr>
<tr><td><details><summary>Fixed unbounded WAL accumulation caused by stale <code>node_peer_progress_mapping</code> entries.</summary><p>Stale <code>node_peer_progress_mapping</code> entries left behind by cancelled forwarding subscriptions were pinning the group replication slot and preventing WAL cleanup. The maintenance path now removes entries that have been superseded by direct subscription progress.</p>
</details></td><td>58999, 59320</td></tr>
<tr><td><details><summary>Fixed deadlocks and stalls in the part and sync node state machines.</summary><p>The part and sync state machines could deadlock or stall when end-of-recovery markers were delivered through <code>FORWARD</code> or <code>CATCHUP</code> subscriptions. Multiple fixes restrict confirmation waits to <code>NORMAL</code> subscriptions, ensure atomic origin advancement during <code>PART_CATCHUP</code>, and prevent a double-delete error on <code>node_peer_progress_mapping</code> rows.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed a writer segfault when a replication origin was already in use.</summary><p>Enabling a <code>NORMAL</code> subscription while a <code>sync_node</code> request was in progress for the same origin caused a second writer to crash with a <code>SIGSEGV</code>. PGD now blocks enabling a <code>NORMAL</code> subscription in this case, and the origin-acquisition path returns a recoverable error instead of crashing.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed <code>pgd manager</code> crash during PGD 5 to PGD 6 rolling upgrade.</summary><p>When upgrading the last node in a cluster from PGD 5 to PGD 6, the <code>pgd manager</code> process crashed with a <code>SIGSEGV</code> during subscription reconfiguration when replication slots had been renamed. The <code>pgd manager</code> now handles missing or renamed slots gracefully.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed replication breakage caused by <code>dbms_sql.execute</code> with bound parameters.</summary><p>When <code>dbms_sql.execute</code> was used with bound parameters (for example, <code>SELECT :x AS c INTO tbl</code>), DDL replication broke because the parameters weren't forwarded to subscriber nodes. The replayed query on the subscriber failed since it had no knowledge of the bound parameter values. The fix propagates bound parameters through the DDL replication pipeline so they're available on subscriber nodes when replaying parameterized DDL statements.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed replication failure with <code>DEFERRABLE UNIQUE</code> constraints.</summary><p>Deferrable indexes are now skipped in <code>bdr_find_conflicts()</code> to prevent false conflict detection during apply. Without this fix, an <code>UPDATE</code> that shifted sequential values (for example, <code>SET i = i+1</code>) caused each row's new value to collide with the next row's old value, leading to incorrect deletions and &quot;attempted to delete invisible tuple&quot; errors. This fix also initializes <code>newest_ip</code> to <code>InvalidItemPointer</code> in the multi-conflict resolution path to prevent undefined behavior when no matching tuple is found.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed system OID assignment in <code>pgd node setup</code> causing upgrade failures.</summary><p><code>pgd node setup</code> was creating the database, the <code>bdr</code> extension, and the <code>bdr</code> schema with system-range OIDs, causing <code>pgd node upgrade</code> to fail with <code>schema &quot;bdr&quot; does not exist</code>. The setup command now assigns user-range OIDs correctly, and the upgrade command detects the issue early on existing affected clusters.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed upgrade failures from PGD 6.2 to 6.3 or 6.4 when <code>pgaudit</code> follows <code>bdr</code> in <code>shared_preload_libraries</code>.</summary><p>When <code>pgaudit</code> followed <code>bdr</code> in <code>shared_preload_libraries</code>, upgrades from PGD 6.2 failed with <code>ERROR: pgaudit not loaded before call to pgaudit_ddl_command_end()</code>. Hook deinitialization was resetting hooks to <code>NULL</code>, crashing pgaudit in the manager process. The fix adds bypass macros so hooks defer to the next handler instead of deinitializing.</p>
</details></td><td>59715</td></tr>
<tr><td><details><summary>Fixed Connection Manager process not stopping after postmaster is killed.</summary></details></td><td>59631</td></tr>
<tr><td><details><summary>Fixed memory leak in Postgres worker caused by <code>bdr_connection.client_addr</code> updates.</summary><p>Handling updates to the <code>bdr_connection.client_addr</code> configuration parameter, used by Connection Manager in session pooling mode, was leaking memory in the Postgres worker.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed Connection Manager using outdated routing configuration when routing was enabled or disabled on a node group.</summary></details></td><td></td></tr>
<tr><td><details><summary>Fixed segfaults in <code>bdr.stat</code> shared-memory entry handling.</summary><p>Concurrent statistics readers observed partially-initialized or freed Dynamic Shared Area (DSA) pointers when a stat entry was being created or dropped, causing <code>bdr_stat_write_file</code> to dereference NULL or freed memory. The initialization path now marks entries invalid until allocation succeeds, the drop path holds an exclusive lock, and all dshash scan paths guard against invalid DSA pointers.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an undetectable deadlock in <code>bdr.alter_sequence_set_kind</code> under parallel writers.</summary><p>When multiple writers concurrently changed sequence kinds, two writers could attempt to upgrade <code>ShareRowExclusiveLock</code> to <code>AccessExclusiveLock</code> on the same sequence relation simultaneously, deadlocking outside the deadlock detector's view. The lock is now acquired at <code>AccessExclusiveLock</code> upfront to eliminate the lock-upgrade window.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an assertion crash in <code>bdr_load_commit_decisions</code> at end of WAL.</summary><p>Reaching the end of WAL while loading commit decisions tripped an assertion (<code>buf.len &gt; 0</code>) on debug builds. The loop now terminates normally when no more data is available.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed a crash in the failover slot standby reply hook before <code>bdr</code> catalogs are available.</summary><p>The standby reply hook could fire before <code>bdr</code> catalogs were fully initialized, causing a crash. The hook now checks catalog availability and exits early when catalogs are not yet ready.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Replaced a writer-start assertion with a graceful exit when the receiver role is reset mid-launch.</summary><p>If the receiver role was reset between writer launch and writer initialization, the writer tripped an assertion. The writer now exits cleanly so it can be restarted by the supervisor without producing a core file.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed <code>pgd raft set-leader</code> to wait correctly for asynchronous transfers and validate group scope.</summary><p>The <code>pgd raft set-leader</code> command didn't properly wait for leadership change in asynchronous mode, allowed invalid cross-group transfers, and produced an unclear error message when the target group didn't exist. All three issues are now corrected.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Made <code>routing_leadership_transfer</code> retry when no Raft leader is currently available.</summary><p><code>routing_leadership_transfer</code> returned immediately when consensus reported no leader, instead of retrying like other transient consensus errors. <code>BDR_CONSENSUS_NO_LEADER</code> is now part of the retryable error set, so leadership transfers complete after a brief leader election rather than failing.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Downgraded analytics lease renewal failures from <code>ERROR</code> to <code>LOG</code>.</summary><p>Transient lease renewal failures in the analytics (Seafowl) replicator caused the worker to crash and restart. Because these failures are self-recovering on the next renewal cycle, they are now logged at <code>LOG</code> level and the worker continues running.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed AutoPartition wait reliability and task manager backoff delays.</summary><p>The AutoPartition task manager's exponential backoff wasn't reset after processing work items, causing unnecessary iteration delays. <code>autopartition_wait_for_partitions_on_all_nodes</code> was also hardened with better signalling, a <code>statement_timeout = 0</code> override on remote connections, and fixes for <code>PGresult</code>/<code>PGconn</code> leaks.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed Connection Manager log level filtering to match Postgres behavior.</summary><p>Connection Manager was incorrectly interpreting <code>log_min_messages</code>, causing inconsistent log filtering compared to Postgres.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Changed the default display value of <code>bdr.ddl_locking</code> to <code>auto</code>.</summary><p>Previously the value was displayed as <code>true</code>, which has the same meaning but exists only as a backwards-compatibility alias. This change requires no configuration changes.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed pglogical manager process spinning at 100% CPU when a PGD worker becomes unresponsive to <code>SIGTERM</code>.</summary><p>When the pglogical manager process died with an error and tried to terminate other PGD workers, it hung if those workers had died uncleanly or were stuck and unable to receive signals. The process now exits correctly in all such cases.</p>
</details></td><td>60272</td></tr>
<tr><td><details><summary>Fixed memory leaks identified through Valgrind analysis.</summary><p>Several memory leaks detected during Valgrind analysis of a two-node PGD cluster have been resolved.</p>
</details></td><td></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
