---
title: LiveCompare 3.2.0 release notes
product: LiveCompare
version: "3"
url: https://www.enterprisedb.com/docs/livecompare/3/rel_notes/livecompare_3.2.0_rel_notes/
lastModified: 2026-12-10T22:26:47Z
---

# LiveCompare 3.2.0 release notes

Released: 3 August 2026

LiveCompare 3.2.0 includes the following new features, enhancements, bug fixes, and other changes:

## Features

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>You can now enable server-side block hashing, an optional optimization for the <code>block_hash</code> comparison algorithm. Instead of transferring every row's hash back to LiveCompare for comparison, each database server computes and returns a single aggregate hash per row buffer. For buffers that match — the common case when databases are largely in sync — this collapses potentially thousands of per-row transfers into one, reducing network payload and round-trips. The improvement is most noticeable on multi-node deployments compared across a WAN. For more information, see <a href="https://www.enterprisedb.com/docs/livecompare/latest/settings/general/#server_side_block_hash"><code>server_side_block_hash</code></a>.</td></tr>
</tbody></table>

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Improved the reliability of resuming an interrupted comparison session by removing unused state-tracking code paths in the round resume and checkpoint logic.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Fixed an issue whereby declarative partitioned tables were silently skipped when comparing in <code>bdr</code> mode. LiveCompare now expands partition roots to their leaf partitions and resolves replication set membership correctly, so partitioned tables are included in the comparison.</td></tr>
<tr><td>Fixed an issue whereby a comparison using the <code>block_hash</code> algorithm could stall on the same data buffer indefinitely instead of advancing to fetch new data, causing the reported row count to climb far beyond the actual data volume.</td></tr>
<tr><td>Fixed an issue whereby a cached block digest could be returned for the wrong data buffer after the underlying memory was reused, causing LiveCompare to report a false match and silently miss a divergent block.</td></tr>
<tr><td>Fixed an issue whereby comparing a table with a LOB column (BLOB, CLOB, NCLOB, or BYTEA) under a non-default <code>consensus_mode</code> could generate a fix statement that exceeded Postgres' query size limit, crashing the comparison. LiveCompare now aborts the affected round with a clear error message instead.</td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
