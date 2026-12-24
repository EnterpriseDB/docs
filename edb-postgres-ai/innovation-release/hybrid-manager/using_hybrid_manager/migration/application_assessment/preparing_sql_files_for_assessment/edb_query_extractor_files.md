---
title: Using the EDB Query Extractor
description: Capture your application's SQL using Oracle Unified Auditing and the EDB Query Extractor script to produce .out files for upload to Hybrid Manager.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/application_assessment/preparing_sql_files_for_assessment/edb_query_extractor_files/
lastModified: 2026-12-18T15:37:45-05:00
---

# Using the EDB Query Extractor

EDB Query Extractor captures SQL executed by your application using Oracle Unified Auditing, which provides persistent storage of audit records — unlike `V$SQL`, which is in-memory and can be cleared between restarts. The extractor exports the captured SQL to a `.out` file compatible with Hybrid Manager (HM)'s assessment engine.

## Prerequisites

- **Oracle Unified Auditing is enabled on the database.** In Oracle 12c and later, Unified Auditing is available by default in mixed mode. To verify it's active on your database, run:

  ```sql
  SELECT VALUE FROM V$OPTION WHERE PARAMETER = 'Unified Auditing';
  ```

  A result of `TRUE` means pure unified auditing is enabled. A result of `FALSE` means mixed mode is active, which still supports Unified Auditing and is sufficient for this workflow. If Unified Auditing isn't available, refer to the [Oracle documentation on enabling Unified Auditing](https://docs.oracle.com/en/database/oracle/oracle-database/19/dbseg/introduction-to-auditing.html#GUID-94381464-53A3-421B-8F13-BD171C867405).

- **You (or a DBA) have the `AUDIT SYSTEM` privilege.** You need this privilege to create and enable the audit policy in the steps below. The SYSDBA user has it by default. If you're not connecting as SYSDBA, ask a DBA to either grant you the `AUDIT SYSTEM` privilege or run the policy setup on your behalf.

- **You've downloaded the EDB Query Extractor script.** You can download it directly from the HM console. On your application's details page, select **Upload New File(s)**, then select **Download the extractor script**. See [Uploading SQL files](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/migration/application_assessment/creating_an_application_record/#uploading-sql-files).

## Connecting to the database

### CDB/PDB

Connect to the Pluggable Database (PDB) where your application data resides:

```shell
sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<PDB_NAME> as sysdba
```

For example:

```shell
sqlplus sys/password123@//localhost:1521/ORCLPDB1 as sysdba
```

### Non-CDB

Connect to the database instance using the service name or SID:

```shell
sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<SID_OR_SERVICE> as sysdba
```

For example:

```shell
sqlplus sys/password123@//localhost:1521/ORCL as sysdba
```

## Setting up the audit policy

1. Create an audit policy that captures all SQL actions:

   ```sql
   CREATE AUDIT POLICY trace_style_policy
       ACTIONS ALL;
   ```

2. Enable the policy for your application's database user. Replace `YOUR_APP_USER` with the Oracle schema the application connects as. Enabling the policy for a specific user (rather than for all users) is strongly recommended to limit performance impact and output volume.

   ```sql
   AUDIT POLICY trace_style_policy BY YOUR_APP_USER;
   ```

## Confirming the audit policy is working

Before running your application, confirm that Oracle is recording SQL for the audited user.

1. Connect to the database as `YOUR_APP_USER`:

   ### CDB/PDB

   ```shell
   sqlplus YOUR_APP_USER/<PASSWD>@//<HOST>:<PORT>/<PDB_NAME>
   ```

   ### Non-CDB

   ```shell
   sqlplus YOUR_APP_USER/<PASSWD>@//<HOST>:<PORT>/<SID_OR_SERVICE>
   ```

2. Run a pair of test statements to generate audit records:

   ```sql
   CREATE TABLE junk(a int);
   DROP TABLE junk;
   ```

3. Reconnect as SYSDBA and query `UNIFIED_AUDIT_TRAIL` to confirm the records were captured:

   ```sql
   SELECT SQL_TEXT, ACTION_NAME, STATEMENT_ID, SESSIONID, EVENT_TIMESTAMP
   FROM UNIFIED_AUDIT_TRAIL
   WHERE DBUSERNAME = UPPER('YOUR_APP_USER')
     AND (OBJECT_SCHEMA IS NULL
          OR OBJECT_SCHEMA NOT IN ('SYS', 'SYSTEM', 'AUDSYS', 'USERENV', 'GSMADMIN_INTERNAL'))
     AND SQL_TEXT IS NOT NULL
     AND SESSIONID IS NOT NULL
     AND STATEMENT_ID IS NOT NULL;
   ```

   If the `CREATE TABLE` and `DROP TABLE` statements appear in the results, the policy is working correctly.

## Granting EDB Query Extractor privileges

Before running EDB Query Extractor, grant the audited user the privileges it needs to read the audit trail:

```sql
GRANT AUDIT_VIEWER TO YOUR_APP_USER;
GRANT SELECT ON UNIFIED_AUDIT_TRAIL TO YOUR_APP_USER;
GRANT SELECT ON sys.v_$instance TO YOUR_APP_USER;
```

## Running the application

With the audit policy confirmed, run your application or test suite. Oracle will record all SQL statements executed by the audited user into `UNIFIED_AUDIT_TRAIL`.

## Extracting the SQL

Run the EDB Query Extractor script (`edb_queries_extractor.sql`) as `YOUR_APP_USER` to export the captured SQL from `UNIFIED_AUDIT_TRAIL` to a `.out` file.

### CDB/PDB

```shell
sqlplus YOUR_APP_USER/<PASSWD>@//<HOST>:<PORT>/<PDB_NAME>
```

### Non-CDB

```shell
sqlplus YOUR_APP_USER/<PASSWD>@//<HOST>:<PORT>/<SID_OR_SERVICE>
```

Then run the script:

```sql
@/path/to/edb_queries_extractor.sql
```

The script prompts for the following information:

- **Output file location** — The directory where the `.out` file will be written. Defaults to the current directory.
- **Username** — The Oracle user whose audit records to export. Defaults to the current user.
- **Audit policies** — A comma-separated list of unified audit policy names to filter by. Leave blank to include all policies.
- **Client program or identifier** — The client program name or client identifier set in your application's source code (for example, `MyPythonApp`). Leave blank to include all.
- **Start timestamp** — The start of the capture window, in `DD-MM-YYYY HH24:MI:SS` format. Defaults to `01-01-1970`.
- **End timestamp** — The end of the capture window, in `DD-MM-YYYY HH24:MI:SS` format. Defaults to the current time.

The script writes the output to a file named `USERNAME_YYMMDDHHMMSS.out` in the specified directory — for example, `/tmp/YOUR_APP_USER_260414133704.out`.

## Disabling the audit policy

After extraction, disable the audit policy to stop capturing new records:

```sql
NOAUDIT POLICY trace_style_policy BY YOUR_APP_USER;
```

Upload the generated `.out` file to HM for assessment.

## Related topics

- [Preparing SQL files for assessment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/application_assessment/preparing_sql_files_for_assessment/) — Overview of all supported SQL file types.
- [Generating Oracle trace files](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/application_assessment/preparing_sql_files_for_assessment/oracle_trace_files/) — Alternative capture method using Oracle SQL tracing.
- [Preparing plain SQL files](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/application_assessment/preparing_sql_files_for_assessment/plain_sql_files/) — Upload existing SQL scripts without Oracle-side configuration.
- [Creating an application record](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/application_assessment/creating_an_application_record/) — Upload your extractor output and start the assessment.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
