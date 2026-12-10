---
title: Replication Manager (repmgr) 5.5.1 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.5.1_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.5.1 release notes

Released: 4 November 2026

repmgr 5.5.1 is a minor release that provides a security fix.

No extension upgrade is required.

For the upstream release notes, see [repmgr 5.5.1 release notes](https://github.com/EnterpriseDB/repmgr/releases/tag/v5.5.1).

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>repmgr now properly escapes values that it substitutes into externally configured notification commands.</summary><p>See the <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026122043/">EDB security advisory for CVE-2026-122043</a>.</p>
</details></td><td><a href="https://nvd.nist.gov/vuln/detail/CVE-2026-122043">CVE-2026-122043</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
