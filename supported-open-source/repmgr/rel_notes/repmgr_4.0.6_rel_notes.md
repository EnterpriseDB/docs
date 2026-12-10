---
title: Replication Manager (repmgr) 4.0.6 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_4.0.6_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 4.0.6 release notes

Released: 14 June 2018

repmgr 4.0.6 contains a number of bug fixes and usability enhancements.

We recommend upgrading to this version as soon as possible. This release can be installed as a simple package upgrade from repmgr 4.0 \~ 4.0.5; repmgrd (if running) should be restarted. See [upgrading repmgr](https://www.repmgr.org/docs/current/upgrading-repmgr.html) for more details.

For the upstream release notes, see [repmgr 4.0.6 release notes](https://www.repmgr.org/docs/current/release-4.0.6.html).

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr cluster crosscheck</code> and <code>repmgr cluster matrix</code>: return non-zero exit code if node connection issues detected.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/447">#447</a></td></tr>
<tr><td><code>repmgr standby clone</code>: Improve handling of external configuration file copying, including consideration in <code>--dry-run</code> check.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/443">#443</a></td></tr>
<tr><td>When using <code>--dry-run</code>, force log level to <code>INFO</code> to ensure output will always be displayed.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/441">#441</a></td></tr>
<tr><td><code>repmgr standby clone</code>: Improve documentation of <code>--recovery-conf-only</code> mode.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/438">#438</a></td></tr>
<tr><td><code>repmgr standby clone</code>: Don't require presence of <code>user</code> parameter in conninfo string.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/437">#437</a></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><code>repmgr witness register</code>: prevent registration of a witness server with the same name as an existing node.</td><td></td></tr>
<tr><td><code>repmgr standby follow</code>: check node has actually connected to new primary before reporting success.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/444">#444</a></td></tr>
<tr><td><code>repmgr node rejoin</code>: Fix bug when parsing <code>--config-files</code> parameter.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/442">#442</a></td></tr>
<tr><td>repmgrd: ensure local node is counted as quorum member.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/439">#439</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
