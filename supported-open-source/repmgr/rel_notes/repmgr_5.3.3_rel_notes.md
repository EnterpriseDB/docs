---
title: Replication Manager (repmgr) 5.3.3 release notes
product: repmgr
url: https://www.enterprisedb.com/docs/supported-open-source/repmgr/rel_notes/repmgr_5.3.3_rel_notes/
lastModified: 2026-12-08T11:07:59Z
---

# Replication Manager (repmgr) 5.3.3 release notes

Released: 17 October 2022

repmgr 5.3.3 is a minor release providing support for [PostgreSQL 15](https://www.postgresql.org/docs/15/release-15.html) and a repmgrd bug fix.

If upgrading from an earlier repmgr version, any running repmgrd instances should be restarted.

If upgrading from repmgr 5.2.1 or earlier, a PostgreSQL restart _is_ required.

For the upstream release notes, see [repmgr 5.3.3 release notes](https://www.repmgr.org/docs/current/release-5.3.3.html).

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td>repmgrd: ensure event notification script is called for event <code>repmgrd_upstream_disconnect</code>.</td><td><a href="https://github.com/EnterpriseDB/repmgr/issues/760">#760</a></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
