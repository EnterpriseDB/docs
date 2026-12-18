---
title: Postgres Enterprise Manager 10.6.2 release notes
product: Postgres Enterprise Manager
version: "10.6"
url: https://www.enterprisedb.com/docs/pem/latest/pem_rel_notes/pem_10.6.2_rel_notes/
lastModified: 2026-12-17T14:02:52Z
---

# Postgres Enterprise Manager 10.6.2 release notes

Released: 17 December 2026

Bug fixes, and security fixes in Postgres Enterprise Manager 10.6.2 include the following:

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td>Fixed CVE-2026-145782, an issue whereby a user named &quot;.&quot; or &quot;..&quot; was given a storage directory outside the storage root.</td></tr>
<tr><td>Fixed CVE-2026-145783, an issue whereby Kerberos authentication accepted an Authorization header of another scheme.</td></tr>
<tr><td><details><summary>Fixed CVE-2026-145784, an issue whereby tampered object IDs in a delete request could inject SQL.
</summary><p>The Query Tool permission was also not enforced on all routes. It is now enforced on every route.</p>
</details></td></tr>
<tr><td>Fixed CVE-2026-145785, an issue whereby a session that had passed only the password step could use Socket.IO handlers and HTTP routes that skipped the second factor.</td></tr>
<tr><td>Fixed CVE-2026-145786, an issue whereby one user's old-style storage directory could be migrated into another user's.</td></tr>
<tr><td>Fixed CVE-2026-145787, an issue whereby an LLM API key file could be read from another user's storage directory.</td></tr>
<tr><td>Fixed CVE-2026-145788, an open redirect in the multi-factor authentication (MFA) pages.</td></tr>
<tr><td>Fixed CVE-2026-145789, an issue whereby crafted query text could make Query Tool autocomplete consume excessive CPU time.</td></tr>
<tr><td>Fixed CVE-2026-145790, an issue whereby a shared server's password exec command could run through another user's SSH tunnel.</td></tr>
<tr><td>Fixed CVE-2026-145791, an issue whereby a plain-format restore could run operating system commands through psql backquotes in <code>\unrestrict</code>.</td></tr>
<tr><td>Fixed CVE-2026-145793, an issue whereby MFA methods could be changed before the second factor was passed.</td></tr>
<tr><td>Fixed CVE-2026-145794, an issue whereby a shared server could disclose its owner's connection secrets to other users.</td></tr>
<tr><td>Fixed CVE-2026-145795, an issue whereby psql could misparse Import/Export text under a hostile client encoding.</td></tr>
<tr><td><details><summary>A user without the <code>pem_query_tool</code> role can no longer open the Query Tool, View/Edit Data, or Scripts by calling their routes directly.
</summary><p>Revoking the role now also stops a tab that is already open.</p>
</details></td></tr>
<tr><td><details><summary>Fixed an issue whereby revoking a PEM role had no effect on users who were already logged in.
</summary><p>A revoked role now takes effect within the time set by <code>PEM_ROLE_VALIDATION_TOLERANCE</code> (20 seconds).</p>
</details></td></tr>
<tr><td>Updated JavaScript and Python dependencies to address reported vulnerabilities.</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Fixed several issues that caused HTTP 500 errors in the PEM web interface.
</summary><p>The errors occurred in the following cases:</p> <ul> <li>Query Tool autocomplete on deeply nested SQL.</li> <li>A refused Kerberos token.</li> <li>An ad-hoc connection from the Query Tool Workspace without an existing server.</li> <li>A table with no check constraints.</li> </ul> <p>The browser tree now also lists all of a table's check constraints, not only the first.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby agent registration and agent RSA key generation failed when the <code>sslutils</code> extension was installed in a schema other than <code>public</code>.
</summary><p>The <code>sslutils</code> function calls no longer assume the <code>public</code> schema.</p>
</details></td><td>68363</td></tr>
<tr><td><details><summary>Fixed an issue whereby the percentages and alert of the Multixact ID Exhaustion (Wraparound) probe always read 0.
</summary><p>The probe calculated the percentages with integer arithmetic, so they always rounded down to 0 and the alert could never fire. The percentage columns now use double precision. The <code>pemhistory</code> tables are unchanged.</p>
</details></td><td></td></tr>
<tr><td>Fixed an issue whereby memory and swap usage showed 0% instead of 100% when an agent host had no free RAM or swap.</td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby the purge of expired probe history and probe log data could not keep up with incoming data on large installations.
</summary><p>The purge now deletes in time order and resumes where the previous run stopped. It also stops when a batch deletes nothing.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby agent registration ignored <code>-o agent_log_location=&lt;path&gt;</code>.
</summary><p>The agent always wrote <code>/var/log/pem/agent.log</code> to <code>agent.cfg</code>. Registration now uses the path you supply.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby every agent update forced a refresh of the probe target view.
</summary><p>This included the update of an agent's unchanged capabilities on startup. The view now refreshes only when an agent's capabilities, platform, active state, or profile change.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Fixed an issue whereby agent start-up, agent blackouts, and the refresh of the probe target view could wait behind updates to <code>pem.server</code>.
</summary><p>Updates such as those made by alert blackout processing locked the row used by the probe target view refresh. The refresh no longer waits on these updates.</p>
</details></td><td></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
