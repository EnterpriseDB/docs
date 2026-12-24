---
title: EDB Security
product: EDB Security
url: https://www.enterprisedb.com/docs/security/
lastModified: 2026-12-18T15:06:18Z
---

# EDB Security

EDB is committed to a security first approach, from the products we build and the platforms we operate, to the services we provide our customers. Transparency is a core principle for the program and part of this effort includes welcoming incoming reports so that we can address concerns surfaced by our customers or security researchers. You’ll also find it in our advisories, which detail issues found and the required fixes or mitigations needed to keep your data and databases safe.

## Policies

- <h3><a href="https://www.enterprisedb.com/docs/security/vulnerability-disclosure-policy/">EDB Vulnerability Disclosure Policy</a></h3>
  This policy outlines how EnterpriseDB handles disclosures related to suspected vulnerabilities within our products, systems, or services. It also provides guidance for those who wish to perform security research, or may have discovered a potential security vulnerability impacting EDB.

## Advisories

- <h3><a href="https://www.enterprisedb.com/docs/security/advisories/">Full list of advisories issued</a></h3>

## PostgreSQL CVE Assessments

- <h3><a href="https://www.enterprisedb.com/docs/security/assessments/">Full list of PostgreSQL CVE advisories assessed by EDB</a></h3>

## Most Recent Advisories

<table class="table-bordered">

<tr><td>

<details><summary><h3 style="display:inline">CVE-2026-155722 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026155722/">Read Advisory</a>
  Updated: </span><span>2026/12/18</span>
<h4>WarehousePG external table file read by non-superusers through utility mode</h4>
<h5> WarehousePG 7.2.1 through 7.6.2</h5>

</summary>
<hr />
<em>Summary:</em>

 
WarehousePG (WHPG) 7.2.1 through 7.6.2 are affected by an incorrect authorization vulnerability (CWE-863) in gp\_exttable\_fdw, the foreign-data wrapper that implements external tables. The option validator runs its external table privilege checks only in dispatch mode, so they are skipped in a utility-mode session, which any role that can log in may request when it connects to the coordinator. An authenticated user with the CREATEEXTTABLE privilege for the http protocol can create an external web table normally, then connect to the coordinator in utility mode and change the table's location to a file:// URI. Later queries on the table in a normal session make the segments read that file with the privileges of the database server's operating system account and return its contents as query results. The user can therefore read any file that account can read on the segment hosts, including configuration files, TLS private keys and the data files of other tables. As with CVE-2026-154404, upgrading does not disable external tables changed before the fix, so administrators should audit existing external tables after upgrading. This vulnerability is in gp\_exttable\_fdw, which WarehousePG 6 does not include. The issue is fixed in WarehousePG 7.7.0. <br /> <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026155722/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline">CVE-2026-154405 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026154405/">Read Advisory</a>
  Updated: </span><span>2026/12/18</span>
<h4>WarehousePG coordinator crash by non-superusers through an empty external table location list</h4>
<h5> WarehousePG 7.2.1 through 7.6.2</h5>

</summary>
<hr />
<em>Summary:</em>

 
WarehousePG (WHPG) 7.2.1 through 7.6.2 are affected by a NULL pointer dereference (CWE-476) in gp\_exttable\_fdw, the foreign-data wrapper that implements external tables. When a non-superuser creates or alters an external table, foreign server or user mapping, the option validator reads the first entry of the location\_uris list without checking that the list is non-empty. An authenticated user with the CREATEEXTTABLE privilege can crash the coordinator backend by setting the location\_uris option of an external table they own to an empty string; a role with USAGE on the gp\_exttable\_server foreign server or the gp\_exttable\_fdw foreign-data wrapper can do the same with a single CREATE USER MAPPING or CREATE SERVER statement. The postmaster then restarts all server processes, ending every session and aborting every in-flight transaction in the cluster, and the statement can be repeated to keep the cluster unavailable. WarehousePG 6 is not affected. The issue is fixed in WarehousePG 7.7.0. <br /> <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026154405/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline">CVE-2026-154404 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026154404/">Read Advisory</a>
  Updated: </span><span>2026/12/18</span>
<h4>WarehousePG external table file read by non-superusers through mixed location URIs</h4>
<h5> WarehousePG 7.2.1 through 7.6.2</h5>

</summary>
<hr />
<em>Summary:</em>

 
WarehousePG (WHPG) 7.2.1 through 7.6.2 are affected by an incorrect authorization vulnerability (CWE-863) in gp\_exttable\_fdw, the foreign-data wrapper that implements external tables. When a non-superuser creates or alters an external table, the option validator checks only the first URI in the location\_uris list, so a role that may create http or gpfdist external tables can add a file:// URI after an allowed one. When the table is queried, each segment opens every URI with the privileges of the database server's operating system account and returns the contents as query results. An authenticated user with the CREATEEXTTABLE privilege for the http or gpfdist protocol can therefore read any file that account can read on every segment host, including configuration files, TLS private keys and the data files of other tables. Upgrading does not disable external tables created before the fix, so administrators should audit existing external tables after upgrading. WarehousePG 6 is not affected. The issue is fixed in WarehousePG 7.7.0. <br /> <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026154404/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline">CVE-2026-145349 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145349/">Read Advisory</a>
  Updated: </span><span>2026/12/08</span>
<h4>pldebugger missing authorization on debug-session attach allows SQL execution as another role</h4>
<h5> pldebugger versions before 1.11</h5>

</summary>
<hr />
<em>Summary:</em>

 
pldebugger, the server-side debugger for PL/pgSQL and SPL functions, does not check which role a debug session belongs to when a debugger client attaches to it. When the <code>plugin\_debugger</code> library is loaded and a user is debugging a function, <code>pldbg\_attach\_to\_port()</code> lets any database role attach to that session, and <code>pldbg\_deposit\_value()</code> then evaluates caller-supplied SQL expressions in the debugged backend. <br /> <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145349/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline">CVE-2026-145348 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145348/">Read Advisory</a>
  Updated: </span><span>2026/12/04</span>
<h4>repmgr OS command injection through node record values in remote SSH commands</h4>
<h5> repmgr versions 4.0.0 through 5.5.1</h5>

</summary>
<hr />
<em>Summary:</em>

 
repmgr does not quote values from node records before it adds them to the commands it runs on other cluster nodes over SSH. Commands such as <code>repmgr cluster matrix</code>, <code>repmgr cluster crosscheck</code> and <code>repmgr standby switchover</code> build an <code>ssh</code> command line that includes the configuration file path (<code>config\_file</code>) and the host name from other nodes' records in the <code>repmgr.nodes</code> table, and run it through the shell without quoting these values. <br /> <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145348/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline">CVE-2026-145347 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145347/">Read Advisory</a>
  Updated: </span><span>2026/12/04</span>
<h4>repmgr OS command injection through node record values in pg_basebackup and pg_rewind commands</h4>
<h5> repmgr versions 4.0.0 through 5.5.1</h5>

</summary>
<hr />
<em>Summary:</em>

 
repmgr does not escape values from node records before it adds them to the <code>pg\_basebackup</code> and <code>pg\_rewind</code> commands it runs through the shell. During <code>repmgr standby clone</code>, the replication user name (<code>repluser</code>) from the upstream node's record in the <code>repmgr.nodes</code> table is inserted into the <code>pg\_basebackup</code> command line without escaping. During <code>repmgr node rejoin --force-rewind</code>, including the rejoin step of <code>repmgr standby switchover --force-rewind</code>, the primary node's connection string (<code>conninfo</code>) is inserted into the <code>pg\_rewind</code> command line without escaping. <br /> <a href="https://www.enterprisedb.com/docs/security/advisories/cve2026145347/">Read More...</a>

</details></td></tr>

</table>

## Most Recent Assessments

<table class="table-bordered">

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6467 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6467/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL extension script schema mishandling executes arbitrary SQL</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Uncontrolled search path element in PostgreSQL CREATE EXTENSION allows an attacker with database-level CREATE privilege to execute arbitrary code as the bootstrap superuser, via ALTER SCHEMA ... RENAME or CREATE EXTENSION ... SCHEMA "$user".  ALTER EXTENSION was also affected.  A trusted-extension script located the wrong object and executed arbitrary SQL of the attacker's choice.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6467/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6460 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6460/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL type confusion after ALTER ... SET DATA TYPE executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL allows an object creator to execute arbitrary code as the operating system user running the database, via ALTER ... SET DATA TYPE primarily.  Other DDL attack routes exist, such as "ALTER TABLE ... ADD COLUMN; ROLLBACK; ALTER TABLE ... ADD COLUMN".  The system had inadequate tracking of typed values, and values were not self-identifying.  Stale values could appear in data dictionary entries, PL/pgSQL variables, and many other parts of the system.  PostgreSQL Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6460/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-18447 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-18447/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL output parameter type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL SQL-language functions allows an object creator to execute arbitrary code as the operating system user running the database, via an output parameter of type "any".  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-18447/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14661 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14661/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL dblink and subscriptions can append to arbitrary files</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
External control of file name in PostgreSQL dblink and CREATE/ALTER SUBSCRIPTION allows a user to achieve persistent denial of service, via appending invalid data to a chosen file.  Specifically, the "sslkeylogfile" connection parameter appends data, in NSS keylog format, to a file of the user's choosing.  This "sslkeylogfile" mechanism cannot add arbitrary bytes.  Within major version 18, minor versions before PostgreSQL 18.7 are affected.  Versions before PostgreSQL 18 are also affected if libpq version 18 or later is installed and in use by the server.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14661/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120153 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120153/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL extension-script substitutions allow SQL injection through object names</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
SQL injection in PostgreSQL extension-script substitutions allows an attacker with database-level CREATE privilege to execute arbitrary code as the bootstrap superuser, via a schema or owner name containing newlines or other special substrings.  This is similar to CVE-2023-39417, but it requires a non-bundled extension with a vulnerable script pattern.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120153/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120151 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120151/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL plpgsql record-field type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL plpgsql record-field assignment allows an object creator to execute arbitrary code as the operating system user running the database, via a reentrant domain CHECK that changes a RECORD variable's row type while a value is being cast.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120151/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120150 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120150/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL expanded-record domain-check use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL expanded-record domain checks allows an object creator to execute arbitrary code as the operating system user running the database, via repeated checks of a domain over a composite type that cause reuse of a dangling memory-context pointer.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120150/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120149 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120149/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL FDW batch-insert mismatch executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Heap-based buffer overflow in PostgreSQL foreign batch inserts allows a foreign server to execute arbitrary code, via reporting that it inserted more rows than the server supplied.  postgres_fdw can legitimately encounter this when a rule on the remote table expands an INSERT into additional rows.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120149/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120148 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120148/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL extended-statistics pseudo-type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL extended statistics allows an object creator to execute arbitrary code as the operating system user running the database, via a statistics expression of an anonymous RECORD type whose backend-local type identifier denotes a different row type in another session.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120148/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120147 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120147/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL dblink reentrant disconnect use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in the PostgreSQL dblink extension allows an object creator to execute arbitrary code as the operating system user running the database, via type conversion code that re-enters dblink and closes a connection whose results an outer dblink call is reading.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120147/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120145 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120145/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL logical replication can write to subscriber system catalogs, executing arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Missing authorization in PostgreSQL logical replication allows a compromised publisher to execute arbitrary code as the operating system user running the superuser-owned subscription, via naming a system catalog as a replication target.  Only subscriptions owned by a superuser are vulnerable.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120145/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120144 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120144/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL type-cache invalidation gap executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion from incomplete PostgreSQL type-cache invalidation allows an object creator to execute arbitrary code as the operating system user running the database, via a composite type change while its cache entry is being populated.  Within major version 18, minor versions before PostgreSQL 18.7 are affected.  Versions before PostgreSQL 18 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120144/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120143 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120143/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL transition-table cursor use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL trigger functions allows an object creator to execute arbitrary code as the operating system user running the database, via a cursor over a transition table.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120143/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120142 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120142/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL dropped-column type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL anonymous RECORD types allows an object creator to execute arbitrary code as the operating system user running the database, via row types having dropped attributes in the same positions but with different widths or alignments.  Within major versions 17-18, minor versions before PostgreSQL 18.7 and 17.12 are affected.  Versions before PostgreSQL 17 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120142/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120141 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120141/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL materialized set-returning function type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL materialized set-returning functions allows a database user to execute arbitrary code as the operating system user running the database, via returning rows having different dynamic RECORD return types.  json_populate_recordset() is one affected function.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120141/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-120139 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120139/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL tuple-size integer wraparound executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Integer wraparound in PostgreSQL in-memory tuple-size calculations allows a database user to execute arbitrary code as the operating system user running the database, via oversized tuple data.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-120139/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116336 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116336/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL REINDEX CONCURRENTLY does not block DROP INDEX during index functions</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Operation on a dropped index in PostgreSQL REINDEX CONCURRENTLY allows an object creator to execute arbitrary code as the operating system user running the database, via an index expression that issues DROP INDEX.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116336/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116335 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116335/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL commutator or negator result-type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL operator commutator and negator links allows an object creator to execute arbitrary code as the operating system user running the database, via linking operators having different result types or creating inconsistent reciprocal links.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116335/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116332 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116332/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL portal setup use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL portal setup allows an object creator to execute arbitrary code as the operating system user running the database, via running user-defined code during planning or executor startup that closes the portal currently being prepared.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116332/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116331 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116331/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL min/max aggregate type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL min/max aggregate optimization allows an object creator to execute arbitrary code as the operating system user running the database, via a user-defined aggregate whose SORTOP option causes the planner to treat the aggregate's input and result as the same type when they differ.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116331/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116330 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116330/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL pg_dump tar restore.sql fails to block psql command injection</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Untrusted data inclusion in PostgreSQL pg_dump tar-format restore.sql allows a compromised origin server to execute arbitrary code as the client operating system account running psql, via the predictable restriction key in restore.sql.  This is a gap in the fix for CVE-2025-8714.  restore.sql is undocumented.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116330/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116329 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116329/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL statistics import type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL statistics import allows a table maintainer to execute arbitrary code as the operating system user running the database, via nested SET DATA TYPE during conversion of values to import.  Within major version 18, minor versions before PostgreSQL 18.7 are affected.  Versions before PostgreSQL 18 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116329/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116328 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116328/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL generation memory context integer wraparound executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Integer wraparound in PostgreSQL generation memory contexts allows a database user to execute arbitrary code as the operating system user running the database, via freeing an allocation larger than 1 GB and causing its block to be reused for smaller chunks whose back-pointer offset cannot represent that position.  Within major versions 16-18, minor versions before PostgreSQL 18.7, 17.12, and 16.16 are affected.  Versions before PostgreSQL 16 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116328/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116326 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116326/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL plperl tied-object exceptions follow stale sigjmp_buf</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Uncaught exceptions in PostgreSQL plperl allow an object creator to cause use of a stale sigjmp_buf, via a tied Perl object, or a Perl object whose overloaded conversion throws while plperl is handling another error.  We have not ruled out arbitrary code execution on some platform.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116326/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116325 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116325/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL reindexdb index name quoting allows SQL injection</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
SQL injection in PostgreSQL reindexdb allows an object creator to execute arbitrary SQL as the database user running reindexdb, via a crafted index name embedded in the parallel catalog query for --jobs with --index.  Within major versions 17-18, minor versions before PostgreSQL 18.7 and 17.12 are affected.  Versions before PostgreSQL 17 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116325/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116323 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116323/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL pltcl reentrant result conversion use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL pltcl allows an object creator to execute arbitrary code as the operating system user running the database, via a domain CHECK that re-enters the Tcl interpreter and frees or changes a string still used by the outer result conversion.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116323/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116320 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116320/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL plperl array and hash conversion use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL plperl allows an object creator to execute arbitrary code as the operating system user running the database, via dropping the final reference to a Perl array or hash while PostgreSQL is converting that object.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116320/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116319 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116319/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL plperl reentrant return_next() use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL plperl allows an object creator to execute arbitrary code as the operating system user running the database, via reentrant return_next() calls.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116319/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116318 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116318/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL pg_dump not-null constraint name allows SQL injection</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
SQL injection in PostgreSQL pg_dump allows an object creator to execute arbitrary SQL as the user restoring the dump, via an inherited column having a child-local not-null constraint whose name requires quoting.  Within major version 18, minor versions before PostgreSQL 18.7 are affected.  Versions before PostgreSQL 18 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116318/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116317 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116317/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL ts_rank_cd() heap buffer overflow may execute arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Heap-based buffer overflow in PostgreSQL ts_rank_cd() may allow a database user to execute arbitrary code as the operating system user running the database, via an invalid tsvector containing duplicate positions.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116317/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116316 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116316/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL security-restricted operations can create types in pg_temp, which later queries of the session find</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Improper protection of alternate path in PostgreSQL security-restricted operations allows an object creator to execute arbitrary SQL as the operation's caller, via a domain, enum, or range type created in pg_temp.  The victim session must later run a query containing an unqualified type name, e.g. "SELECT '1'::bigint"; autovacuum and other common security-restricted operation users do not do so, so they are unaffected.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116316/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116315 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116315/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL tsvector_delete() heap buffer overflow executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Heap-based buffer overflow in PostgreSQL tsvector_delete() allows a database user to execute arbitrary code as the operating system user running the database, via a tsvector whose lexeme data uses a nonstandard but valid ordering that requires additional alignment padding in the result.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116315/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116314 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116314/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL pg_restore executes arbitrary code due to missing non-plain archive validation</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Improper input validation in PostgreSQL pg_restore allows a non-plain archive provider to execute arbitrary code as the operating system user running pg_restore, via a crafted archive.  Note a contrast: crafted archive data may legitimately cause arbitrary SQL to execute at the restore destination, but it does not legitimately confer arbitrary code execution in the pg_restore OS process.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116314/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116313 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116313/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL "vacuumdb --missing-stats-only" lets a database owner execute code as the vacuumdb user</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Untrusted search path in PostgreSQL vacuumdb allows a database owner to execute arbitrary SQL as the database user running vacuumdb, via shadowing operators used in the --missing-stats-only catalog query.  The pg_upgrade documentation recommends an affected vacuumdb invocation.  Within major version 18, minor versions before PostgreSQL 18.7 are affected.  Versions before PostgreSQL 18 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116313/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116309 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116309/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL plperl blessed-reference type confusion may execute arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL plperl may allow an object creator to execute arbitrary code, via blessing a non-hash reference into PostgreSQL::InServer::ARRAY.  We have not confirmed or ruled out a way to control the pointer sufficiently to achieve security impact, but we are proceeding as though that is possible.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116309/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116307 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116307/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL plperl prepared-query use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL plperl allows an object creator to execute arbitrary code as the operating system user running the database, via re-entering plperl and freeing a prepared query while an outer invocation is executing it.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116307/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116306 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116306/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL composite-type change during field assignment executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL composite-value field assignment allows an object creator to execute arbitrary code as the operating system user running the database, via changing a composite type between deforming and reforming a value.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116306/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-116304 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116304/">Read Assessment</a>
  Published: </span>

<span>2026/11/12</span>

<h4>PostgreSQL parallel RECORD typmod use-after-free executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use after free in PostgreSQL coordination of anonymous RECORD type identifiers among parallel workers allows a database user to execute arbitrary code as the operating system user running the database, via causing one process to free a shared tuple descriptor while another process retains and later uses its address.  Versions before PostgreSQL 18.7, 17.12, 16.16, 15.20, and 14.25 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-116304/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6471 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6471/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL logical decoding can dlopen arbitrary file</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Missing authorization in PostgreSQL logical decoding allows a non-superuser holding the REPLICATION privilege to specify a malicious logical decoding output plugin, causing the server to dlopen() an arbitrary file visible to the operating system account running PostgreSQL. This results in code execution with server privileges. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6471/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6464 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6464/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL psql COPY FROM STDIN early failure processes data lines as psql commands</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
A command injection vulnerability in the psql client causes data rows to be interpreted as psql meta-commands rather than data, when a COPY FROM STDIN or \copy FROM STDIN command fails before the server signals it is ready to receive input rows. COPY FROM with a filename parameter is not affected. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6464/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-19385 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-19385/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL pg_dump heap buffer overflow executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
A heap buffer overflow in pg_dump allows an object creator to execute arbitrary code as the operating system user running pg_dump, via a crafted transform list. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-19385/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-18408 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-18408/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL psql \unrestrict lets superuser of pg_dump origin server execute arbitrary code in psql client</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
The psql \unrestrict meta-command bypasses the input-expansion restriction introduced to fix CVE-2025-8714, allowing a malicious superuser of a pg_dump origin server to inject arbitrary code for execution in the psql client during dump restoration. pg_dump, pg_dumpall, and pg_restore (when generating plain-format dumps) are affected. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-18408/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-16239 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-16239/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL type confusion in cursor CLOSE + DECLARE executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL portal handling for EXECUTE and FETCH statements allows a database user to re-declare a cursor or other portal with a different type, corrupting the assumed type of the portal. This can be leveraged to disclose server memory contents and to execute arbitrary code as the operating system user running the database. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-16239/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-16238 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-16238/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL type confusion in pg_restore_attribute_stats() executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in PostgreSQL's pg_restore_attribute_stats() function, arising from conflation of range and multirange values, allows an object creator to execute arbitrary code as the operating system user running the database. This vulnerability only affects PostgreSQL 18.x; versions before PostgreSQL 18.5 are affected. PostgreSQL 17 and earlier are not affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-16238/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-15742 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-15742/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL fuzzystrmatch writes effectively-arbitrary addresses, via integer wraparound</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Integer wraparound in the PostgreSQL fuzzystrmatch contrib module allows an authenticated user to direct writes to effectively-arbitrary memory addresses, potentially executing arbitrary code as the operating system user running the database, via extreme inputs to levenshtein() or levenshtein_less_equal(). Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-15742/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-15741 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-15741/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL expression deparse allows SQL injection via EXTRACT argument</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
SQL injection in PostgreSQL's expression deparse mechanism allows an object owner to execute arbitrary SQL as a superuser via a hostile object definition and the EXTRACT() function, triggered when the object is later deparsed by pg_dump, psql \sf, or similar tooling. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-15741/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14680 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14680/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL type confusion via "internal" arguments</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion with PostgreSQL function arguments of the "internal" pseudo-type allows any user to execute arbitrary code as the operating system user running the database. The "internal" type represents data structures that are not intended to be reachable from SQL; existing protections against calling such functions contain gaps that allow the restriction to be bypassed. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14680/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14679 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14679/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL stack buffer overflow in argument match writes 0x0 and 0x1 to server memory</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
A stack buffer overflow in PostgreSQL's function argument-name matching allows an object creator to write only the byte values 0x0 and 0x1 to server memory, via a crafted OUT parameter count. Unlike most vulnerabilities in this batch, the confirmed CVSS vector reflects an availability-only impact rather than direct arbitrary code execution. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14679/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14676 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14676/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL pg_stat_statements heap buffer overflow executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
A heap buffer overflow in the PostgreSQL pg_stat_statements contrib module allows an authenticated user to execute arbitrary code with the privileges of the operating system user running the database, via crafted queries containing array constants. This vulnerability only affects PostgreSQL 18.x; versions before PostgreSQL 18.5 are affected. PostgreSQL 17 and earlier are not affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14676/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14671 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14671/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL refint plan cache type confusion executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in the PostgreSQL refint contrib module allows an object creator to execute arbitrary code with the privileges of the operating system user running the database server. This fix was originally committed as a non-security bug fix before being assigned a CVE. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14671/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14670 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14670/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL plperl tied object heap buffer overflow executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
A heap buffer overflow in PostgreSQL's plperl handling of a returned tied hash allows a function owner to execute arbitrary code as the operating system user running the database, via a crafted plperl function body. Only deployments with plperl installed are affected. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14670/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14669 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14669/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL to_char heap buffer overflow executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
A heap buffer overflow in PostgreSQL's to_char(timestamptz) function allows an authenticated user who can choose the session timezone to execute arbitrary code as the operating system user running the database, via a long POSIX timezone abbreviation. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14669/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14668 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14668/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL ctid type confusion in selectivity estimator discloses derivative of arbitrary read</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Type confusion in the PostgreSQL ctid data type's selectivity estimator allows an object creator to view a calculation derived from arbitrary 4-byte spans of server memory via non-ctid inputs. The recovered value loses precision, but substantial memory-content recovery is possible over repeated queries. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14668/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14664 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14664/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL regexp heap buffer overflow executes arbitrary code</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
A heap buffer overflow in PostgreSQL's regexp functions allows a query author to execute arbitrary code as the operating system user running the database, triggered when text that fails encoding validation grows unexpectedly during a round-trip conversion through pg_wchar. This vulnerability shares heritage with CVE-2026-2006. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14664/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-14662 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14662/">Read Assessment</a>
  Published: </span>

<span>2026/08/13</span>

<h4>PostgreSQL tsvector and tsquery undersize allocations, via integer wraparound</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Integer wraparound in PostgreSQL's tsvector and tsquery functions allows an unprivileged database user to cause the server to undersize an allocation and write out-of-bounds via crafted large inputs, which may execute arbitrary code as the operating system user running the database. These types are typically sourced from application logic rather than directly from end users, which limits practical exposure in most deployments. This is similar to CVE-2026-6473. Versions before PostgreSQL 18.5, 17.11, 16.15, 15.19, and 14.24 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-14662/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6637 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6637/">Read Assessment</a>
  Published: </span>

<span>2026/06/22</span>

<h4>PostgreSQL refint allows stack buffer overflow and SQL injection</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Stack buffer overflow in PostgreSQL module "refint" allows an unprivileged database user to execute arbitrary code as the operating system user running the database.  A distinct attack is possible if the application declares a user-controlled column as a "refint" cascade primary key and facilitates user-controlled updates to that column.  In that case, a SQL injection allows a primary key update value provider to execute arbitrary SQL as the database user performing the primary key update.  Versions before PostgreSQL 18.4, 17.10, 16.14, 15.18, and 14.23 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6637/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6479 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6479/">Read Assessment</a>
  Published: </span>

<span>2026/06/22</span>

<h4>PostgreSQL SSL/GSS init causes denial of service, via uncontrolled recursion</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Uncontrolled recursion in PostgreSQL SSL and GSS negotiation allows an attacker able to connect to a PostgreSQL AF_UNIX socket to achieve sustained denial of service.  If SSL and GSS are both disabled, an attacker can do the same via access to a PostgreSQL TCP socket.  Versions before PostgreSQL 18.4, 17.10, 16.14, 15.18, and 14.23 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6479/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6477 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6477/">Read Assessment</a>
  Published: </span>

<span>2026/06/22</span>

<h4>PostgreSQL libpq lo_* functions let server superuser overwrite client stack memory</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Use of inherently dangerous function PQfn(..., result_is_int=0, ...) in PostgreSQL libpq lo_export(), lo_read(), lo_lseek64(), and lo_tell64() functions allows the server superuser to overwrite a client stack buffer with an arbitrarily-large response.  Like gets(), PQfn(..., result_is_int=0, ...) stores arbitrary-length, server-determined data into a buffer of unspecified size.  Because both the \lo_export command in psql and pg_dump call lo_read(), the server superuser can overwrite pg_dump or psql stack memory.  Versions before PostgreSQL 18.4, 17.10, 16.14, 15.18, and 14.23 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6477/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6476 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6476/">Read Assessment</a>
  Published: </span>

<span>2026/06/22</span>

<h4>PostgreSQL pg_createsubscriber allows SQL injection via subscription name</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
SQL injection in PostgreSQL pg_createsubscriber allows an attacker with pg_create_subscription rights to execute arbitrary SQL as a superuser.  The attack takes effect when pg_createsubscriber next runs.  Within major versions 17 and 18, minor versions before PostgreSQL 18.4 and 17.10 are affected.  Versions before PostgreSQL 17 are unaffected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6476/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6475 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6475/">Read Assessment</a>
  Published: </span>

<span>2026/06/22</span>

<h4>PostgreSQL pg_basebackup and pg_rewind can overwrite unrelated files of origin superuser choice</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Symlink following in PostgreSQL pg_basebackup plain format and in pg_rewind allows an origin superuser to overwrite local files, e.g. /var/lib/postgres/.bashrc, that hijack the operating system account.  It will remain the case that starting the server after these commands implicitly trusts the origin superuser, due to features like shared_preload_libraries.  Hence, the attack has practical implications only if one takes relevant action between these commands and server start, like moving the files to a different VM or snapshotting the VM.  Versions before PostgreSQL 18.4, 17.10, 16.14, 15.18, and 14.23 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6475/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-6473 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6473/">Read Assessment</a>
  Published: </span>

<span>2026/06/22</span>

<h4>PostgreSQL server undersizes allocations, via integer wraparound</h4>
<h5> PostgreSQL, EDB Postgres Advanced Server, EDB Postgres Extended Server, WarehousePG, and CloudNativePG</h5>

</summary>

<hr />
<em>Summary:</em> 
Integer wraparound in multiple PostgreSQL server features allows an unprivileged database user to cause the server to undersize an allocation and write out-of-bounds.  This may execute arbitrary code as the operating system user running the database.  In applications that pass gigabyte-scale user inputs to the relevant database functions, the application input provider may achieve a segmentation fault.  Versions before PostgreSQL 18.4, 17.10, 16.14, 15.18, and 14.23 are affected.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-6473/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-44477 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-44477/">Read Assessment</a>
  Published: </span>

<span>2026/05/12</span>

<h4>Metrics exporter allows privilege escalation to PostgreSQL superuser and OS RCE</h4>
<h5> EDB Cloud Service (formerly BigAnimal), Hybrid Manager (HM), EDB Postgres® AI for CloudNativePG™, EDB Postgres® AI for CloudNativePG™ Cluster, EDB Postgres® AI for CloudNativePG™ Global Cluster</h5>

</summary>

<hr />
<em>Summary:</em> 
The CloudNativePG metrics exporter opens its PostgreSQL connection as the <code>postgres</code> superuser via the pod-local Unix socket, then demotes the session with <code>SET ROLE pg_monitor</code>. <code>SET ROLE</code> changes only <code>current_user</code>; <code>session_user</code> remains <code>postgres</code>.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-44477/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-3172 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-3172/">Read Assessment</a>
  Published: </span>

<span>2026/03/10</span>

<h4>pgvector buffer overflow in parallel HNSW index build</h4>
<h5> EDB Postgres Extended Server, EDB Postgres Advanced Server, EDB Cloud Service (formerly BigAnimal), Hybrid Manager (HM), EDB Postgres® AI for CloudNativePG™, WarehousePG, pgvector versions 0.6.0-0.8.1, aidb, pgpu</h5>

</summary>

<hr />
<em>Summary:</em> 
A buffer overflow in the parallel HNSW (Hierarchical Navigable Small World) index build process in the <code>pgvector</code> extension allows an authenticated database user to issue crafted queries that achieve a buffer overrun.
This can lead to the leaking of sensitive data from other relations or a crash of the database server. The vulnerability is specifically triggered during concurrent index construction when multiple worker processes are utilized.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-3172/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-2007 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2007/">Read Assessment</a>
  Published: </span>

<span>2026/02/12</span>

<h4>PostgreSQL pg_trgm heap buffer overflow writes pattern onto server memory</h4>
<h5> Postgresql 18.0 and 18.1, EDB Postgres Extended Server prior to 18.2.0, EDB Postgres Advanced Server prior to 18.2.0</h5>

</summary>

<hr />
<em>Summary:</em> 
Heap buffer overflow in PostgreSQL pg_trgm allows a database user to achieve unknown impacts via a crafted input string. Specifically affecting the pg_trgm extension, the vulnerability arises when crafted input causes an overflow, potentially leading to denial of service or privilege escalation.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2007/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-2006 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2006/">Read Assessment</a>
  Published: </span>

<span>2026/02/12</span>

<h4>PostgreSQL missing validation of multibyte character length executes arbitrary code</h4>
<h5> All versions of Postgresql prior to 18.2, 17.8, 16.12, 15.16, 14.21, EDB Postgres Extended Server prior to 18.2.0, 17.8.0, 16.12.0, 15.16.0, 14.21.0, EDB Postgres Advanced Server prior to 18.2.0, 17.8.0, 16.12.0, 15.16.0, 14.21.0</h5>

</summary>

<hr />
<em>Summary:</em> 
Missing validation of multibyte character length in PostgreSQL text manipulation allows a database user to issue crafted queries that achieve a buffer overrun. This can lead to arbitrary code execution as the operating system user running the database.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2006/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-2005 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2005/">Read Assessment</a>
  Published: </span>

<span>2026/02/12</span>

<h4>PostgreSQL pgcrypto heap buffer overflow executes arbitrary code</h4>
<h5> All versions of Postgresql prior to 18.2, 17.8, 16.12, 15.16, 14.21, EDB Postgres Extended Server prior to 18.2.0, 17.8.0, 16.12.0, 15.16.0, 14.21.0, EDB Postgres Advanced Server prior to 18.2.0, 17.8.0, 16.12.0, 15.16.0, 14.21.0</h5>

</summary>

<hr />
<em>Summary:</em> 
Heap buffer overflow in PostgreSQL pgcrypto allows a ciphertext provider to execute arbitrary code as the operating system user running the database. Insufficient validation of ciphertext length and structure before copying decrypted data into heap-allocated buffers leads to memory corruption.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2005/">Read More...</a>

</details>

</td>

</tr>

<tr>

<td>

<details>

<summary>

<h3 style="display:inline"> CVE-2026-2004 </h3>

<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2004/">Read Assessment</a>
  Published: </span>

<span>2026/02/12</span>

<h4>PostgreSQL intarray extension selectivity estimator executes arbitrary code</h4>
<h5> All versions of Postgresql prior to 18.2, 17.8, 16.12, 15.16, 14.21, EDB Postgres Extended Server prior to 18.2.0, 17.8.0, 16.12.0, 15.16.0, 14.21.0, EDB Postgres Advanced Server prior to 18.2.0, 17.8.0, 16.12.0, 15.16.0, 14.21.0</h5>

</summary>

<hr />
<em>Summary:</em> 
Improper validation of input types in the PostgreSQL intarray extension allows an object creator to execute arbitrary code as the operating system user running the database server. An authenticated user with object creation privileges can bypass type validation checks in the selectivity estimator function to compromise the underlying host.
<br />
<a href="https://www.enterprisedb.com/docs/security/assessments/cve-2026-2004/">Read More...</a>

</details>

</td>

</tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2025-12819 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-12819/">Read Assessment</a>
  Updated: </span><span>2025/12/15</span>
<h4>Arbitrary SQL execution in pgBouncer</h4>
<h5> All versions of EDB pgBouncer prior to 1.25.1, community and EDB Postgres® AI for CloudNativePG™ versions prior to 1.28.0, 1.27.2, 1.26.3, 1.25.5 and older, EDB Cloud Service versions before the 15th of December 2025 release</h5>

</summary>
<hr />
<em>Summary:</em>

 
Untrusted search path in auth\_query connection handler in pgBouncer before 1.25.1 allows an unauthenticated attacker to execute arbitrary SQL during authentication via a malicious search\_path parameter in the StartupMessage. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-12819/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2025-8715 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-8715/">Read Assessment</a>
  Updated: </span><span>2025/08/14</span>
<h4>PostgreSQL pg_dump newline in object name executes arbitrary code in psql client and in restore target server</h4>
<h5> All versions of Postgresql prior to 17.6, 16.10, 15.14, 14.19, 13.22 3.x, EDB Postgres Extended Server prior to 17.6.0, 16.10.0, 15.14.0, 14.19.0, 13.22, EDB Postgres Advanced Server prior to 17.6.0, 16.10.0, 15.14.0, 14.19.0, 13.22</h5>

</summary>
<hr />
<em>Summary:</em>

 
Improper neutralization of newlines in pg\_dump in PostgreSQL allows a user of the origin server to inject arbitrary code for restore-time execution as the client operating system account running psql to restore the dump, via psql meta-commands inside a purpose-crafted object name. The same attacks can achieve SQL injection as a superuser of the restore target server. pg\_dumpall, pg\_restore, and pg\_upgrade are also affected. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-8715/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2025-8714 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-8714/">Read Assessment</a>
  Updated: </span><span>2025/08/14</span>
<h4>PostgreSQL pg_dump lets superuser of origin server execute arbitrary code in psql client</h4>
<h5> All versions of Postgresql prior to 17.6, 16.10, 15.14, 14.19, 13.22 3.x, EDB Postgres Extended Server prior to 17.6.0, 16.10.0, 15.14.0, 14.19.0, 13.22, EDB Postgres Advanced Server prior to 17.6.0, 16.10.0, 15.14.0, 14.19.0, 13.22</h5>

</summary>
<hr />
<em>Summary:</em>

 
Untrusted data inclusion in pg\_dump in PostgreSQL allows a malicious superuser of the origin server to inject arbitrary code for restore-time execution as the client operating system account running psql to restore the dump, via psql meta-commands.
pg\_dumpall is also affected. pg\_restore is affected when used to generate a plain-format dump. This is similar to MySQL CVE-2024-21096. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-8714/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2025-46801 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-46801/">Read Assessment</a>
  Updated: </span><span>2025/07/04</span>
<h4>Pgpool-II Authentication Bypass</h4>
<h5> All versions of EDB Pool prior to 4.5.1-4, PGPool-II versions prior to 4.6.1, 4.5.7, 4.4.12, 4.3.15, and 4.2.22</h5>

</summary>
<hr />
<em>Summary:</em>

 
Pgpool-II contains an authentication bypass vulnerability that can be exploited under certain conditions. If an attacker exploits the vulnerability they may be able to log in to the system as an arbitrary user, which could allow them to read or tamper with data in the database, and/or disable the database. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-46801/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2025-2291 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-2291/">Read Assessment</a>
  Updated: </span><span>2025/04/30</span>
<h4>PgBouncer "VALID UNTIL yesterday"</h4>
<h5> All versions of PGBouncer prior to 1.24.1, TPA prior to 23.38.0, PGAI Cloud Service prior to May 12, 2025</h5>

</summary>
<hr />
<em>Summary:</em>

 
In PgBouncer, the <code>auth\_query</code> mechanism does not consider the <code>VALID UNTIL</code> attribute set in PostgreSQL for user passwords.
This oversight allows users to authenticate using expired passwords, potentially granting unauthorized access. The flaw was fixed in [PgBouncer 1.24.1](https://www.pgbouncer.org/changelog.html#pgbouncer-124x). <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-2291/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2025-1094 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-1094/">Read Assessment</a>
  Updated: </span><span>2025/02/15</span>
<h4>PostgreSQL quoting APIs miss neutralizing quoting syntax in text that fails encoding validation</h4>
<h5> All versions of PostgreSQL, EPAS and PGE prior to 17.3, 16.7, 15.11, 14.16, and 13.19</h5>

</summary>
<hr />
<em>Summary:</em>

 
Improper neutralization of quoting syntax in PostgreSQL libpq functions <code>PQescapeLiteral()</code>, <code>PQescapeIdentifier()</code>, <code>PQescapeString()</code>, and <code>PQescapeStringConn()</code> allows a database input provider to achieve SQL injection in certain usage patterns. Specifically, SQL injection requires the application to use the function result to construct input to psql, the PostgreSQL interactive terminal. Similarly, improper neutralization of quoting syntax in PostgreSQL command line utility programs allows a source of command line arguments to achieve SQL injection when client\_encoding is <code>BIG5</code> and server\_encoding is one of <code>EUC\_TW</code> or <code>MULE\_INTERNAL</code>. Versions before PostgreSQL 17.3, 16.7, 15.11, 14.16, and 13.19 are affected. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2025-1094/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2020-10531 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2020-10531/">Read Assessment</a>
  Updated: </span><span>2024/11/14</span>
<h4>Integer overflow in ICU doAppend()</h4>
<h5> All versions of EDB Postgres Advanced Server from 13 through 16</h5>

</summary>
<hr />
<em>Summary:</em>

 
The original vulnerability was an integer overflow leading to a heap-based buffer overflow in <code>UnicodeString::doAppend()</code> in ICU (International Components for Unicode) for C/C++ which existed up to (and including) version 66.1. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2020-10531/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2024-7348 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-7348/">Read Assessment</a>
  Updated: </span><span>2024/08/15</span>
<h4>PostgreSQL relation replacement during pg_dump executes arbitrary SQL</h4>
<h5> All versions of PostgreSQL, EPAS and PGE prior to 16.4, 15.8, and 14.13</h5>

</summary>
<hr />
<em>Summary:</em>

 
Time-of-check Time-of-use (TOCTOU) race condition in pg\_dump in PostgreSQL allows an object creator to execute arbitrary SQL functions as the user running pg\_dump, which is often a superuser. The attack involves replacing another relation type with a view or foreign table. The attack requires waiting for pg\_dump to start, but winning the race condition is trivial if the attacker retains an open transaction. Versions before PostgreSQL 16.4, 15.8, 14.13, 13.16, and 12.20 are affected. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-7348/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2024-4317 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-4317/">Read Assessment</a>
  Updated: </span><span>2024/05/09</span>
<h4>Restrict visibility of "pg_stats_ext" and "pg_stats_ext_exprs" entries to the table owner</h4>
<h5> All versions of PostgreSQL, EPAS and PGE prior to 16.3, 15.7, and 14.12</h5>

</summary>
<hr />
<em>Summary:</em>

 
Missing authorization in PostgreSQL built-in views pg\_stats\_ext and pg\_stats\_ext\_exprs allows an unprivileged database user to read most common values and other statistics from CREATE STATISTICS commands of other users. The most common values may reveal column values the eavesdropper could not otherwise read or results of functions they cannot execute. Installing an unaffected version only fixes fresh PostgreSQL installations, namely those that are created with the initdb utility after installing that version. Current PostgreSQL installations will remain vulnerable until they follow the instructions in the release notes, which are provided as a convenience in the below section. Within major versions 14-16, minor versions before PostgreSQL 16.3, 15.7, and 14.12 are affected. Versions before PostgreSQL 14 are unaffected. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-4317/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2024-1597 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-1597/">Read Assessment</a>
  Updated: </span><span>2024/03/08</span>
<h4>SQL Injection via line comment generation</h4>
<h5> pgJDBC all versions prior to 42.7.2, 42.6.1, 42.5.5, 42.4.4, 42.3.9, and 42.2.28 and EDB pgJDBC all versions prior to 42.5.5</h5>

</summary>
<hr />
<em>Summary:</em>

 
pgjdbc, the PostgreSQL JDBC Driver, allows attacker to inject SQL if using PreferQueryMode=SIMPLE. Note this is not the default. In the default mode there is no vulnerability. A placeholder for a numeric value must be immediately preceded by a minus. There must be a second placeholder for a string value after the first placeholder; both must be on the same line. By constructing a matching string payload, the attacker can inject SQL to alter the query,bypassing the protections that parameterized queries bring against SQL Injection attacks. Versions before 42.7.2, 42.6.1, 42.5.5, 42.4.4, 42.3.9, and 42.2.28 are affected. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-1597/">Read More...</a>

</details></td></tr>

<tr><td>

<details><summary><h3 style="display:inline"> CVE-2024-0985 </h3>
<span>
  <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-0985/">Read Assessment</a>
  Updated: </span><span>2025/01/31</span>
<h4>PostgreSQL non-owner REFRESH MATERIALIZED VIEW CONCURRENTLY executes arbitrary SQL</h4>
<h5> PostgreSQL, EPAS all versions prior to 15.6.0,14.11.0,13.14.20 and 12.18.23, PGE all versions prior to 15.6.0</h5>

</summary>
<hr />
<em>Summary:</em>

 
Late privilege drop in REFRESH MATERIALIZED VIEW CONCURRENTLY in PostgreSQL allows an object creator to execute arbitrary SQL functions as the command issuer. The command intends to run SQL functions as the owner of the materialized view, enabling safe refresh of untrusted materialized views. The victim is a superuser or member of one of the attacker's roles. The attack requires luring the victim into running REFRESH MATERIALIZED VIEW CONCURRENTLY on the attacker's materialized view. As part of exploiting this vulnerability, the attacker creates functions that use CREATE RULE to convert the internally-built temporary table to a view. Versions before PostgreSQL 15.6, 14.11, 13.14, and 12.18 are affected. The only known exploit does not work in PostgreSQL 16 and later. For defense in depth, PostgreSQL 16.2 adds the protections that older branches are using to fix their vulnerability. <br /> <a href="https://www.enterprisedb.com/docs/security/assessments/cve-2024-0985/">Read More...</a>

</details></td></tr>

</table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
