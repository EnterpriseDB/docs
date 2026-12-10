---
title: Replication Manager (repmgr) 5.5.2 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.5.2_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.5.2 release notes

Released: 4 December 2026

repmgr 5.5.2 is a minor release that provides security fixes.

Both vulnerabilities affect repmgr 4.0.0 through 5.5.1. No extension upgrade is required.

For the upstream release notes, see [repmgr 5.5.2 release notes](https://github.com/EnterpriseDB/repmgr/releases/tag/v5.5.2).

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>repmgr now quotes and escapes values from node records before it adds them to the <code>pg_basebackup</code> and <code>pg_rewind</code> commands that it runs through the shell.</summary><p>See the <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145347/">EDB security advisory for CVE-2026-145347</a>.</p>
</details></td><td><a href="https://nvd.nist.gov/vuln/detail/CVE-2026-145347">CVE-2026-145347</a></td></tr>
<tr><td><details><summary>repmgr now quotes and escapes values from node records before it adds them to the commands that it runs on other cluster nodes over SSH.</summary><p>See the <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145348/">EDB security advisory for CVE-2026-145348</a>.</p>
</details></td><td><a href="https://nvd.nist.gov/vuln/detail/CVE-2026-145348">CVE-2026-145348</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
