---
title: EDB Postgres Distributed 5.9.2 release notes
product: EDB Postgres® AI Distributed
version: 5.10.0
url: https://www.enterprisedb.com/docs/pgd/5.10/rel_notes/pgd_5.9.2_rel_notes/
lastModified: 2026-12-21T20:35:56Z
---

# EDB Postgres Distributed 5.9.2 release notes

Released: 26 March 2026

This is a patch release of PGD 5, which includes several enhancements and bug fixes.

## Enhancements

<table class="table w-100"><thead><tr><th>Component</th><th>Version</th><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Improved the group deletion process to automatically drop associated replication sets.</summary><p>Enhanced the node group removal logic to automatically drop replication sets of the same name.</p>
</details></td><td>57531</td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Improved the consistency of Connection Manager against <code>pg_hba.conf</code>.</summary><p>Enhanced how the Connection Manager matches database names and usernames against <code>pg_hba.conf</code> fields. Key improvements include support for <code>sameuser</code> matching, refined <code>samerole</code> logic, and expanded <code>+rolename</code> matching to include the role itself and indirect members. Additionally, quotes are now stripped from usernames before matching to ensure consistent authentication behavior.</p>
</details></td><td></td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Added support for user name mapping (<code>pg_ident.conf</code>) to the Connection Manager.</summary><p>This enhancement allows the Connection Manager to use <code>pg_ident.conf</code> for user name mapping. Currently, this functionality applies to the <code>cert</code> authentication method, aligning Connection Manager behavior with PostgreSQL’s native authentication identity mapping.</p>
</details></td><td></td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Made <code>bdr.max_writers_per_subscription</code> runtime-reloadable.</summary><p><code>bdr.max_writers_per_subscription</code> is now <code>PGC_SIGHUP</code>: change the value with <code>ALTER SYSTEM</code> followed by <code>pg_reload_conf()</code> — no node restart is required. The value is captured by each writer group at initialization, so an in-flight subscription continues with the value it was started with; the new limit takes effect on the next writer-group start (subscription disable/enable, or the next reconnect cycle).</p>
</details></td><td></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Component</th><th>Version</th><th>Description</th></tr></thead><tbody>
<tr><td>PGD Proxy</td><td>5.9.2</td><td><details><summary>Updated third-party dependencies to resolve CVE-2026-4427 and address GitHub Dependabot alerts.</summary><p>Patched internal libraries to address a security vulnerability (CVE-2026-4427). Although the vulnerability does not directly expose the PGD Proxy, a malicious or compromised PostgreSQL server could send a crafted DataRow message to crash the PGD Proxy, resulting in a denial-of-service (DoS) attack.</p>
</details></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Component</th><th>Version</th><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed a replication crash loop caused by interrupted partition detaching.</summary><p>Resolved an issue where logical replication would enter an infinite crash loop if a <code>DETACH PARTITION CONCURRENTLY</code> command was interrupted. Previously, the walsender would fail with the error <code>relation has no parent because it's being detached</code> when decoding WAL for a partition in a <code>detach-pending</code> state.</p>
</details></td><td>53628, 59291</td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed a <code>walsender</code> crash loop during partition detachment.</summary><p>Fixed an issue where the <code>walsender</code> process could enter a crash loop when encountering partitions with <code>inhdetachpending = true</code>, which reported <code>ERROR: relation %u has no parent failures</code>.</p>
</details></td><td>53628, 59291</td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed <code>ALTER ROLE</code> replication failures.</summary><p>Fixed an issue where replication would break because attributes like <code>NOSUPERUSER</code> or <code>NOREPLICATION</code> were automatically added to the replicated command. Since these options can only be altered by a superuser, the apply process failed on downstream nodes. This change ensures the replicated command only includes options that were explicitly specified and for which the user has sufficient privileges.</p>
</details></td><td>54906</td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Improved lock handling during change application to prevent data corruption from concurrent backends.</summary><p>Table and index locks are now held until transaction commit when applying changes. This ensures correct serialization and prevents data consistency issues during concurrent operations, specifically addressing risks introduced by parallel apply.</p>
</details></td><td></td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Parallel Apply can now be enabled when PGD is deployed with community Postgres, and CAMO writers no longer time out while waiting for earlier transactions to commit.</summary><p>Resolved an issue where Parallel Apply writers failed with <code>canceling statement due to lock timeout</code> while waiting for an earlier transaction to commit, causing writer restarts and stuck subscriptions. The issue occurred with Parallel Apply on community PostgreSQL and with CAMO transactions on EDB Postgres Extended and EDB Postgres Advanced Server. Writers no longer apply the lock timeout while waiting for earlier transactions, and lock timeouts during Parallel Apply are now retried in place instead of restarting the subscription. This fix allows Parallel Apply to be used reliably without requiring it to be disabled as a workaround.</p>
</details></td><td>54565, 57005, 57327, 67328</td></tr>
<tr><td>PGD CLI</td><td>5.9.2</td><td><details><summary>Fixed the in-line help for <code>pgd group set-option</code> command.</summary><p>Corrected the help text for <code>pgd group set-option</code> to accurately reflect group-level options.</p>
</details></td><td></td></tr>
<tr><td>PGD CLI</td><td>5.9.2</td><td><details><summary>Fixed the matrix view output for the <code>pgd replication show</code> command.</summary><p>Inactive/disconnected slots now display <code>!</code> instead of <code>*</code> when lag is below 10 MB, restoring consistency.</p>
</details></td><td>56295</td></tr>
<tr><td>PGD CLI</td><td>5.9.2</td><td><details><summary>Backported TDE options for the <code>pgd node upgrade</code> command to PGD 5.</summary><p>The <a href="https://www.enterprisedb.com/docs/pgd/5.10/cli/command_ref/node/upgrade/">pgd node upgrade</a> command now supports the <code>in-place</code> conversion of a non-TDE PGD node to a TDE-enabled node via the <code>--key-unwrap-command</code> and <code>--copy-by-block</code> options.</p>
</details></td><td></td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed a memory leak in the consensus process when subscriber-only nodes are down.</summary><p>Resolved a malloc-based memory leak related to the improper freeing of connection strings.</p>
</details></td><td>57094</td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed a segmentation fault occurring during <code>COPY</code> commands when <code>pgaudit.role</code> is set to a non-default value.</summary><p>Resolved an issue where Postgres would crash with a segmentation fault when executing a <code>COPY</code> command if the <code>pgaudit.role</code> configuration was set to a non-default value.</p>
</details></td><td>58060</td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed an issue where the <code>use_https</code> node group configuration option was ignored.</summary><p>Resolved a bug where Connection Manager incorrectly ignored the <code>use_https</code> setting. When upgrading to PGD 6.3.0 or 5.9.2, you must explicitly enable HTTPS by setting the <code>use_https</code> group option to <code>true</code> (in addition to having <code>ssl_cert_file</code> and <code>ssl_key_file</code> configured in <code>postgresql.conf</code> or via the command line) before the upgrade to maintain previous behavior.</p>
</details></td><td></td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed a Connection Manager memory leak occurring during configuration reloads.</summary><p>Resolved a memory leak in the Connection Manager caused by incorrect handling of Postgres memory contexts during configuration reloads.</p>
</details></td><td></td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed proxy configuration loss after <code>bdr_init_physical</code>.</summary><p>Fixed an issue where proxy configurations were not preserved after running <code>bdr_init_physical</code> due to Raft snapshot restores failing to persist proxy settings.</p>
</details></td><td>58319</td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed stale <code>galloc</code> sequence allocation entries after <code>DROP</code> and <code>CREATE</code>.</summary><p>Fixed a bug where <code>sequence_alloc</code> entries persisted after a <code>galloc</code> sequence was dropped and recreated. The fix ensures proper cleanup propagation across the cluster, including witness nodes.</p>
</details></td><td></td></tr>
<tr><td>BDR</td><td>5.9.2</td><td><details><summary>Fixed <code>bdr.alter_sequence_set_kind</code> ignoring start values for <code>galloc</code> sequences.</summary><p>Fixed an issue where changing a sequence kind to <code>galloc</code> would silently discard the provided <code>start_value</code>. Additionally, resolved a bug where a <code>startval</code> of <code>0</code> was lost during WAL replication.</p>
</details></td><td></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
