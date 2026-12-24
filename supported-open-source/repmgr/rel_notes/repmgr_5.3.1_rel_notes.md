---
title: Replication Manager (repmgr) 5.3.1 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.3.1_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.3.1 release notes

Released: 15 February 2022

repmgr 5.3.1 is a minor release.

If repmgrd is in use, it should be restarted on all nodes where it is running.

If upgrading from repmgr 5.2.1 or earlier, a PostgreSQL restart _is_ required.

For the upstream release notes, see [repmgr 5.3.1 release notes](https://www.repmgr.org/docs/current/release-5.3.1.html).

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Fix upgrade path from repmgr 4.2 and 4.3 to repmgr 5.3.</td></tr>
<tr><td><details><summary>repmgrd: ensure potentially open connections are closed.</summary><p>In some cases, when recovering from degraded state in local node monitoring, new connection was opened to the local node without closing the old one, which will result in memory leakage.</p>
</details></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
