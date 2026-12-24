---
title: Preparing Oracle source database
description: Configure ARCHIVELOG mode, supplemental logging, tablespaces, and a dedicated migration user on your Oracle source database.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/preparing_oracle_source/
lastModified: 2026-12-22T03:58:47Z
---

# Preparing Oracle source database

Configure your Oracle source database and create a dedicated migration user before starting your migration. How much you need to configure depends on what you plan to do:

- **Schema ingestion and assessment only** (EDB Postgres AI agent): You don't need to make database-level changes. You only need to specify a migration user with read access to Oracle data dictionary views — specifically those granted via `SELECT_CATALOG_ROLE` or `SELECT ANY DICTIONARY` — and the `CREATE TABLE` privilege. The assessment script uses the `CREATE TABLE` privilege to create temporary tables during execution. No permanent changes are made to your database. If your goal is to, for example, evaluate a large Oracle estate before committing to migration, skip directly to [Configuring the migration user](#configuring-the-migration-user).

- **Data migration** (DMS agent): Requires additional database-level configuration — `ARCHIVELOG` mode, supplemental logging, dedicated tablespaces, and expanded LogMiner privileges on the migration user. Complete all sections on this page.

If you plan to run both schema assessment and data migration, complete all sections. The migration user you create here serves both agents.

## Prerequisites

- Identify your Oracle architecture (CDB/PDB multitenant vs. non-CDB).
- Collect the names of the schemas and tables you want to migrate.

## Configuring the database

> **Note: Data migration only**
>
> This section is required for data migration. If you are performing schema assessment only, skip to [Configuring the migration user](#configuring-the-migration-user).

### Enabling `ARCHIVELOG` mode

Migration tools require the database to be in `ARCHIVELOG` mode to ensure that data changes are captured during the transfer.

> **Important**
>
> Enabling `ARCHIVELOG` mode requires restarting the database, so the database is unavailable for a short time. Schedule this change during a maintenance window.

1. Open a terminal on the database server as the `oracle` operating system user (or another user in the `dba` group), and connect to the database locally as `SYSDBA`:

   #### CDB/PDB

   Set `ORACLE_SID` to the SID of the container database (CDB) and connect to the root container (CDB$ROOT):

   ```shell
   export ORACLE_SID=<CDB_SID>
   sqlplus / as sysdba
   ```

   For example:

   ```shell
   export ORACLE_SID=ORCLCDB
   sqlplus / as sysdba
   ```

   #### Non-CDB

   Set `ORACLE_SID` to the SID of the database instance and connect:

   ```shell
   export ORACLE_SID=<SID>
   sqlplus / as sysdba
   ```

   For example:

   ```shell
   export ORACLE_SID=ORCL
   sqlplus / as sysdba
   ```

   > **Note**
   >
   > Use a local connection for this procedure. A connection through the listener, such as `sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<CDB_NAME> as sysdba`, is disconnected when the database shuts down (`ORA-12514: TNS:listener does not currently know of service requested in connect descriptor`), so you can't restart the database from that session. If you can only connect remotely, ask your DBA to configure a static listener entry for the database.

2. Verify the status:

   ```sql
   archive log list;
   ```

   If the status is `NOARCHIVELOG`, you must enable it.

3. Configure the Fast Recovery Area (FRA) and enable logging:

   > **Tip**
   >
   > - Create a directory for Fast Recovery Area (FRA) in advance.
   > - Ensure the `db_recovery_file_dest_size` is large enough to hold at least 24 hours of redo logs during peak migration loads to prevent the database from hanging.

   ```sql
   ALTER SYSTEM SET db_recovery_file_dest_size = <RECOVERY_FILE_DEST_SIZE> SCOPE=BOTH;
   ALTER SYSTEM SET db_recovery_file_dest = '<RECOVERY_FILE_DEST>' SCOPE=BOTH;
   ```

   > **Note**
   >
   > Setting `db_recovery_file_dest` and `db_recovery_file_dest_size` configures Oracle's FRA, which is a required storage location for the archived logs Debezium reads.
   >
   > These parameters are critical for database stability. Always consult your DBA before setting them in a production environment.

4. Shut down the database:

   ```sql
   SHUTDOWN IMMEDIATE;
   ```

   Wait for the `ORACLE instance shut down` message before you continue. Run each of the following commands separately, waiting for each one to finish.

5. Start the database in mount mode:

   ```sql
   STARTUP MOUNT;
   ```

6. Enable `ARCHIVELOG` mode:

   ```sql
   ALTER DATABASE ARCHIVELOG;
   ```

7. Open the database:

   ```sql
   ALTER DATABASE OPEN;
   ```

8. If you're using a CDB/PDB architecture, open the pluggable databases (PDBs) and save their open state so they also open automatically after future restarts:

   ```sql
   ALTER PLUGGABLE DATABASE ALL OPEN;
   ALTER PLUGGABLE DATABASE ALL SAVE STATE;
   SHOW PDBS;
   ```

   Confirm that your PDB shows `READ WRITE` in the `OPEN MODE` column. After a restart, PDBs stay in `MOUNTED` mode unless their open state was saved, and the later steps in this guide connect to the PDB.

9. Confirm the change:

   ```sql
   archive log list;
   ```

### Enabling supplemental logging

Supplemental logging ensures that the redo logs contain enough information for the DMS agent to identify changed rows.

1. Connect to the database as `SYSDBA` to perform administrative tasks:

   #### CDB/PDB

   Connect to the Root Container (CDB$ROOT) using the CDB service name:

   ```shell
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<CDB_NAME> as sysdba
   ```

   #### Non-CDB

   Connect to the Database Instance using the Service Name or SID:

   ```shell
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<SID_OR_SERVICE> as sysdba
   ```

2. Enable supplemental logging:

   ```sql
   ALTER DATABASE ADD SUPPLEMENTAL LOG DATA;
   ```

### Optionally, ensure adequate redo log space

Undersized redo logs cause frequent log switching, which can slow down or destabilize the migration. If your redo logs are small relative to your database's change volume, increase their size and count before starting the migration.

<details>
<summary><p>More information...</p></summary>

The data migration process consists of two main phases: a consistent snapshot of the data, followed by a continuous stream of changes. This change stream is powered by LogMiner and the Oracle database redo logs.

The lifetime of a change in the redo logs is limited. It's determined by the size and number of the logs, as well as the database's change throughput. Redo logs that are too small can cause frequent log switching, which negatively impacts migration performance.

</details>

<br>

1. Connect to the root container or database instance as `SYSDBA`:

   #### CDB/PDB

   Connect to the root container:

   ```shell
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<CDB_NAME> as sysdba
   ```

   #### Non-CDB

   Connect to the database instance:

   ```shell
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<SID_OR_SERVICE> as sysdba
   ```

2. To view the current log file configuration, run the following SQL queries:

   ```sql
   SELECT GROUP#, TYPE, MEMBER FROM V_$LOGFILE;
   ```

   ```output title="Output"
       GROUP# TYPE    MEMBER
   ---------- ------- --------------------------------------------------
            1 ONLINE  /opt/oracle/oradata/ORCLCDB/redo03.log
            2 ONLINE  /opt/oracle/oradata/ORCLCDB/redo01.log
            3 ONLINE  /opt/oracle/oradata/ORCLCDB/redo04.log
   ```

   ```sql
   SELECT GROUP#, ARCHIVED, BYTES/1024/1024 MB, STATUS FROM V_$LOG;
   ```

   ```output title="Output"
       GROUP# ARC  MB STATUS
   ---------- --- --- ----------------
            1 YES 2000 INACTIVE
            3 YES 2000 INACTIVE
            3 NO  2000 CURRENT
   ```

   For example, the output might show three log groups, each with a size of 2000MB, which may be too small for many production environments.

3. If needed, you can adjust the redo logs using commands like these:

   ```sql
   ALTER DATABASE ADD LOGFILE GROUP 4 ('/opt/oracle/oradata/ORCLCDB/redo04.log') SIZE 8G;
   ALTER DATABASE ADD LOGFILE GROUP 5 ('/opt/oracle/oradata/ORCLCDB/redo05.log') SIZE 8G;
   ALTER DATABASE ADD LOGFILE GROUP 6 ('/opt/oracle/oradata/ORCLCDB/redo06.log') SIZE 8G;
   ALTER DATABASE ADD LOGFILE GROUP 7 ('/opt/oracle/oradata/ORCLCDB/redo07.log') SIZE 8G;
   ALTER SYSTEM ARCHIVE LOG CURRENT;
   ALTER SYSTEM CHECKPOINT;
   ALTER SYSTEM ARCHIVE LOG CURRENT;
   ALTER SYSTEM CHECKPOINT;
   ALTER SYSTEM ARCHIVE LOG CURRENT;
   ALTER SYSTEM CHECKPOINT;
   ALTER DATABASE DROP LOGFILE GROUP 1;
   ALTER DATABASE DROP LOGFILE GROUP 2;
   ALTER DATABASE DROP LOGFILE GROUP 3;
   ```

   These commands create four 8GB redo log groups, each with a single redo log file.

> **Note**
>
> Always consult your DBA to determine the appropriate redo log size for your production environment.

## Configuring tables

> **Note: Data migration only**
>
> This section is required for data migration. If you are performing schema assessment only, skip to [Configuring the migration user](#configuring-the-migration-user).

### Enabling table-level supplemental logging

While database-level logging (enabled in the previous step) provides the foundation, you must also specify which individual tables require full column logging. This ensures that the DMS agent receives a _before_ and _after_ image of every row change.

> **Note**
>
> - For Oracle, the terms _schema_ and _user_ are used interchangeably. When you run the SQL commands for data migration, to avoid errors, be sure to set the schema name to the correct user account.
>
> - For Oracle XE compatibility restrictions, see [limitations](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/limitations/#oracle-xe-compatibility-restrictions).

<details>
<summary><p>More information...</p></summary>

Supplemental logging refers to the capture of additional information in Oracle redo logs, such as _before_ state. This extra redo log information is needed for log-based applications like EDB DMS to capture change events. See Oracle's [Supplemental Logging documentation](https://docs.oracle.com/en/database/oracle/oracle-database/19/sutil/oracle-logminer-utility.html#GUID-D857AF96-AC24-4CA1-B620-8EA3DF30D72E) for more information.

To use Debezium for data migration, you must enable supplemental logging at both the database and table levels. This is crucial for Debezium to correctly capture change data:

- **Database-level supplemental logging** is the foundation for change data capture (CDC). It ensures that every change message includes a tracking number, which is typically the primary key of the modified row. This allows you to uniquely identify which specific record was changed. Without this, Debezium can't link a change event to its source row.

- **Table-level supplemental logging** provides the detailed information. It ensures that the change message includes a before image of the entire row, that is, a complete copy of all columns before the change occurred. This is especially useful for understanding exactly what was changed, as Debezium can compare the before and after states. Without this, Debezium captures only the updated column and not the full context of the change.

</details>

<br>

1. Connect to the database:

   #### CDB/PDB

   Table-level logging must be enabled within the Pluggable Database (PDB) where your data resides. Connect to the PDB where your data resides using the CDB service name as `SYSDBA`:

   ```sql
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<PDB_NAME> as sysdba
   ```

   #### Non-CDB

   Connect to the Database Instance using the Service Name or SID:

   ```sql
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<SERVICE_NAME_OR_SID> as sysdba
   ```

2. Enable logging for your specific tables. You must run this command for every table you intend to migrate:

   ```sql
   ALTER TABLE <SCHEMA_NAME>.<TABLE_NAME> ADD SUPPLEMENTAL LOG DATA (ALL) COLUMNS;
   ```

   For example:

   ```sql
   ALTER TABLE HR_APP.EMPLOYEES ADD SUPPLEMENTAL LOG DATA (ALL) COLUMNS;
   ALTER TABLE FINANCE_APP.SALARIES ADD SUPPLEMENTAL LOG DATA (ALL) COLUMNS;
   ```

> **Tip: Generating commands for a whole schema**
>
> If you have dozens of tables, don't run them manually. You can generate the SQL commands for an entire schema by running this query (replace `YOUR_SCHEMA_1` with your schema name):
>
> ```sql
> SELECT 'ALTER TABLE ' || owner || '.' || table_name || ' ADD SUPPLEMENTAL LOG DATA (ALL) COLUMNS;' 
> FROM dba_tables 
> WHERE owner = 'YOUR_SCHEMA_1';
> ```
>
> Copy the output and execute it to update the entire schema at once.

### Preparing tablespaces for the migration user

The Data Migration Service (DMS) and the underlying Debezium engine require dedicated tablespaces to store internal metadata, log-mining details, and tracking offsets. This keeps migration-related overhead separate from your application data.

**Initial size:** 25MB is the minimum for testing. Production environments typically require 512MB or more.

**File paths:** Always consult your Database Administrator (DBA) to determine the correct directory for `.dbf` files on your server.

#### CDB/PDB

In a multitenant environment, you must create a tablespace in the Root Container (CDB) for global log mining and a tablespace in the Pluggable Database (PDB) for table-specific tracking.

1. Connect as sysdba to the CDB:

   ```sql
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<CDB_NAME> as sysdba;
   ```

2. Create the CDB tablespace:

   ```sql
   CREATE TABLESPACE <TS_NAME> 
   DATAFILE '<CDB_PATH>/<TS_NAME>.dbf' 
   SIZE 25M REUSE AUTOEXTEND ON MAXSIZE UNLIMITED;
   ```

3. Switch to the PDB:

   ```sql
   ALTER SESSION SET CONTAINER = <PDB_NAME>;
   ```

4. Create the PDB tablespace:

   ```sql
   CREATE TABLESPACE <TS_NAME> 
   DATAFILE '<PDB_PATH>/<TS_NAME>.dbf' 
   SIZE 25M REUSE AUTOEXTEND ON MAXSIZE UNLIMITED;
   ```

   > **Tip**
   >
   > Using the same name for both tablespaces (for example, `LOGMINER_TBS`) simplifies configuration later.

#### Non-CDB

Create a tablespace to handle both log mining and metadata tracking.

```sql
CREATE TABLESPACE <TS_NAME> 
DATAFILE '<PATH>/<TS_NAME>.dbf' 
SIZE 25M REUSE AUTOEXTEND ON MAXSIZE UNLIMITED;
```

<details>
<summary><p>More information...</p></summary>

To perform data migration, both DMS and its underlying Debezium library require a ​​dedicated user​​. Before creating this user, set up the required tablespaces.

For CDB architecture, you need two tablespaces:

- **CDB-level tablespace** — This tablespace is for Debezium's internal processes. It's used for log mining and other management operations that must run at the container database level.
- **PDB-level tablespace** — This one is for Debezium operations that are specific to your pluggable database. It handles processes related to the individual tables you're capturing within that PDB.

</details>

<br>

## Configuring the migration user

To simplify the migration process, we recommend creating a single Common User (C## for multitenant CDB/PDB configurations) or a dedicated system user (for non-CDB configurations). This unified user handles both schema assessment via the EDB Postgres AI agent and live data migration via the DMS agent.

1. Connect to the root container or database instance as SYSDBA:

   ### CDB/PDB

   Connect to the Root Container (CDB$ROOT) using the CDB service name:

   ```shell
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<CDB_NAME> as sysdba
   ```

   For example:

   ```shell
   sqlplus sys/password123@//localhost:1521/ORCLCDB as sysdba
   ```

   ### Non-CDB

   Connect to the Database Instance using the Service Name or SID:

   ```shell
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<SID_OR_SERVICE> as sysdba
   ```

2. Create a new user for migrations:

   ### CDB/PDB

   ```sql
   CREATE USER <C##_MIGRATION_USER> IDENTIFIED BY <MIGRATION_USER_PASSWORD> DEFAULT TABLESPACE <TS_NAME> QUOTA UNLIMITED ON <TS_NAME> CONTAINER=ALL;
   ```

   ### Non-CDB

   ```sql
   CREATE USER <MIGRATION_USER> IDENTIFIED BY <MIGRATION_USER_PASSWORD> DEFAULT TABLESPACE <TS_NAME> QUOTA UNLIMITED ON <TS_NAME>;
   ```

3. Grant all of the following privileges:

   ### CDB/PDB

   ```sql
   -- Grant core session and container privileges
   -- These grants are required for schema ingestion and assessment via the EDB Postgres AI agent.
   GRANT CREATE SESSION TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SET CONTAINER TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$DATABASE TO <C##_MIGRATION_USER> CONTAINER=ALL;
   GRANT CONNECT TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT_CATALOG_ROLE TO <C##_MIGRATION_USER> CONTAINER=ALL;
   GRANT CREATE TABLE TO <C##_MIGRATION_USER> CONTAINER=ALL;

   -- Grant migration and log mining permissions
   -- These additional grants are required for data migration via the DMS agent.
   GRANT FLASHBACK ANY TABLE TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ANY TABLE TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT EXECUTE_CATALOG_ROLE TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ANY TRANSACTION TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ANY DICTIONARY TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT LOGMINING TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT LOCK ANY TABLE TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT CREATE SEQUENCE TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT EXECUTE ON DBMS_LOGMNR TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT EXECUTE ON DBMS_LOGMNR_D TO <C##_MIGRATION_USER> CONTAINER=ALL;

   -- Grant access to system views.
   -- Note: several of these views are also accessible via SELECT_CATALOG_ROLE,
   -- granted above. The explicit grants are intentional to ensure compatibility
   -- across Oracle patch levels and to make the required access unambiguous.
   GRANT SELECT ON V_$LOGMNR_LOGS TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$LOGMNR_CONTENTS TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$LOGFILE TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$ARCHIVED_LOG TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$ARCHIVE_DEST_STATUS TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$TRANSACTION TO <C##_MIGRATION_USER> CONTAINER=ALL;
   GRANT SELECT ON V_$VERSION TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$INSTANCE TO <C##_MIGRATION_USER> CONTAINER=ALL; 
   GRANT SELECT ON V_$LICENSE TO <C##_MIGRATION_USER> CONTAINER=ALL;

   ALTER USER <C##_MIGRATION_USER> QUOTA UNLIMITED ON <TS_NAME> CONTAINER=ALL;
   ```

   Switch to the PDB:

   ```sql
   ALTER SESSION SET CONTAINER = <PDB_NAME>;
   ```

   Set the default tablespace for the user:

   ```sql
   ALTER USER <C##_MIGRATION_USER> DEFAULT TABLESPACE <TS_NAME>;
   ```

   ### Non-CDB

   ```sql
   -- Grant core session privileges
   -- These grants are required for schema ingestion and assessment via the EDB Postgres AI agent.
   GRANT CREATE SESSION TO <MIGRATION_USER>;
   GRANT SELECT ON V_$DATABASE to <MIGRATION_USER>;
   GRANT CONNECT TO <MIGRATION_USER>; 
   GRANT SELECT_CATALOG_ROLE TO <MIGRATION_USER>;
   GRANT CREATE TABLE TO <MIGRATION_USER>;

   -- Grant migration and log mining permissions
   -- These additional grants are required for data migration via the DMS agent.
   GRANT FLASHBACK ANY TABLE TO <MIGRATION_USER>;
   GRANT SELECT ANY TABLE TO <MIGRATION_USER>;
   GRANT EXECUTE_CATALOG_ROLE TO <MIGRATION_USER>;
   GRANT SELECT ANY TRANSACTION TO <MIGRATION_USER>;
   GRANT SELECT ANY DICTIONARY TO <MIGRATION_USER>;
   GRANT LOGMINING TO <MIGRATION_USER>;
   GRANT LOCK ANY TABLE TO <MIGRATION_USER>;
   GRANT CREATE SEQUENCE TO <MIGRATION_USER>;
   GRANT EXECUTE ON DBMS_LOGMNR TO <MIGRATION_USER>;
   GRANT EXECUTE ON DBMS_LOGMNR_D TO <MIGRATION_USER>;

   -- Grant access to system views.
   -- Note: several of these views are also accessible via SELECT_CATALOG_ROLE,
   -- granted above. The explicit grants are intentional to ensure compatibility
   -- across Oracle patch levels and to make the required access unambiguous.
   GRANT SELECT ON V_$LOGMNR_LOGS TO <MIGRATION_USER>;
   GRANT SELECT ON V_$LOGMNR_CONTENTS TO <MIGRATION_USER>;
   GRANT SELECT ON V_$LOGFILE TO <MIGRATION_USER>;
   GRANT SELECT ON V_$ARCHIVED_LOG TO <MIGRATION_USER>;
   GRANT SELECT ON V_$ARCHIVE_DEST_STATUS TO <MIGRATION_USER>;
   GRANT SELECT ON V_$TRANSACTION TO <MIGRATION_USER>;
   GRANT SELECT ON V_$VERSION TO <MIGRATION_USER>; 
   GRANT SELECT ON V_$INSTANCE TO <MIGRATION_USER>; 
   GRANT SELECT ON V_$LICENSE TO <MIGRATION_USER>;

   ALTER USER <MIGRATION_USER> QUOTA UNLIMITED ON <TS_NAME>;
   ```

   > **Note: Oracle 11g compatibility**
   >
   > The `GRANT LOGMINING` privilege was introduced in Oracle 12c. If you are using Oracle 11g, skip this grant. The DMS agent can still perform migrations on Oracle 11g without this privilege.

4. Verify the migration user can see your source tables from the CDB root. If this returns no rows, the grants weren't applied with `CONTAINER=ALL` — regrant all privileges as shown above.

   ### CDB/PDB

   Connect as the migration user to the CDB root:

   ```shell
   sqlplus <C##_MIGRATION_USER>/<MIGRATION_USER_PASSWORD>@//<HOST>:<PORT>/<CDB_NAME>
   ```

   Then verify your source tables are visible:

   ```sql
   SELECT owner, table_name FROM cdb_tables WHERE owner = '<SCHEMA_NAME>';
   ```

   ### Non-CDB

   This step does not apply to non-CDB configurations.

5. Grant `SELECT` on source tables:

   ### CDB/PDB

   Switch to the PDB, still as `SYSDBA`:

   ```sql
   ALTER SESSION SET CONTAINER = <PDB_NAME>
   ```

   ### Non-CDB

   Ensure you are connected to the database instance as sysdba.

   ```shell
   sqlplus sys/<PASSWD>@//<HOST>:<PORT>/<SID_OR_SERVICE> as sysdba
   ```

6. Grant SELECT permissions to your specific tables. You must run this command for every table you intend to migrate:

   ```sql
   GRANT SELECT ON <SCHEMA_NAME>.<TABLE_NAME> TO <C##_MIGRATION_USER/MIGRATION_USER>
   ```

7. Set the default tablespace:

   ### CDB/PDB

   Change the default tablespace in both the CDB and the PDB:

   ```sql
   -- In the CDB ROOT
   ALTER SESSION SET CONTAINER = CDB$ROOT;
   ALTER USER <C##_MIGRATION_USER> DEFAULT TABLESPACE <TS_NAME>;

   -- In the PDB
   ALTER SESSION SET CONTAINER = <PDB_NAME>;
   ALTER USER <C##_MIGRATION_USER> DEFAULT TABLESPACE <TS_NAME>;
   ```

   ### Non-CDB

   ```sql
   ALTER USER <MIGRATION_USER> DEFAULT TABLESPACE <TS_NAME>;
   ```

8. Exit sql, and perform a quick connection test with your migration user:

   ### CDB/PDB

   ```shell
   sqlplus <C##_MIGRATION_USER>@//<HOST>:<PORT>/<PDB_NAME>
   ```

   ### Non-CDB

   ```shell
   sqlplus <MIGRATION_USER>/<MIGRATION_USER_PASSWORD>@//<HOST>:<PORT>/<SID_OR_SERVICE>
   ```

9. Verify the migration user can read data from the source tables:

   ### CDB/PDB

   ```sql
   SELECT * FROM <SCHEMA_NAME>.<TABLE_NAME> WHERE ROWNUM <= 5;
   ```

   ### Non-CDB

   ```sql
   SELECT * FROM <SCHEMA_NAME>.<TABLE_NAME> WHERE ROWNUM <= 5;
   ```

## Validating your database and user configurations

> **Note: Data migration only**
>
> This validation script is recommended for data migration. It doesn't cover schema assessment requirements.

Ensure your database configurations and created user meet all requirements to function with the agents:

1. Navigate to the EDB DMS agent folder in `/opt/cdcagent/reader/`.

2. Create an array that contains the name of all the tables that need to be migrated in `<schema_name>.<table_name>` format. For example:

   ```shell
   arr=(test1.table1 test1.table2 test1.table3 test1.table4)
   ```

3. Run the script with the necessary parameters. For example:

   ### CDB/PDB

   ```shell
   ODB_SYSDBA_USERNAME=sys ODB_SYSDBA_PASSWORD=password ODB_HOST=localhost ODB_PORT=1521 ORACLE_SERVICENAME=ORCLPDB1 ODB_DBZ_USERNAME=C##MIG_USER2 ODB_DBZ_PASSWORD=migrator_password LOG_MINER_TBS_NAME=LOGMINER_TBS ./oracleConfigValidation.sh "${arr[@]}"
   ```

   > **Note**
   >
   > Set `ORACLE_SERVICENAME` to the PDB service name.

   ### Non-CDB

   ```shell
   ODB_SYSDBA_USERNAME=sys ODB_SYSDBA_PASSWORD=password ODB_HOST=localhost ODB_PORT=1521 ORACLE_SERVICENAME=ORCL ODB_DBZ_USERNAME=MIG_USER2 ODB_DBZ_PASSWORD=migrator_password LOG_MINER_TBS_NAME=LOGMINER_TBS ./oracleConfigValidation.sh "${arr[@]}"
   ```

   > **Note**
   >
   > Set `ORACLE_SERVICENAME` to the SID or service name.

   You get a response similar to the following:

   ```shell
   *** [Transporter] - Validate system user connectivity
   [Pass] Provide username and password of system user can connect to database.

    *** [Transporter] - Validate debezium user connectivity
   [Pass] Provide username and password of debezium user can connect to database.

    *** [Transporter] - Validate Archive Log mode
   [Pass] Database log mode is Archive Mode.

    *** [Transporter] - Validate fast recovery area parameters
   [Pass] Recovery area path was set.
   [Pass] Recovery area size limit meets requirements.
   [Pass] Recovery area remaining size meets requirements.

    *** [Transporter] - Validate if database supplemental logging is enabled
   [Pass] Supplemental logging check for database is passed.

    *** [Transporter] - Validate if table supplemental logging is enabled
   [Pass] All source tables enable supplemental logging.

    *** [Transporter] - Validate redo log count&size
   [Pass] Redo log count meets the requirements.
   [Pass] Redo log size meets the requirements.  
   [Pass] Redo logs are all active.

    *** [Transporter] - Validate if tablespace for migration with Limited Privileges were created
   [Pass] LOGMINER_TBS tablespace has enough datafiles.
   [Pass] LogMiner DataFile Size meet the requirements.
   [Pass] LogMiner DataFile Max Size meet the requirements.
   [Pass] LogMiner DataFile are auto-extendable.

    *** [Transporter] - Validate if user for migration with Limited Privileges were created
   Oracle version is 19, which is 12c or newer.
   [Pass] This user has all sys privileges that migration needs.
   [Pass] This user has all role privileges that migration needs.
   [Pass] This user has all select privilege on specific tables that migration needs.
   [Pass] This user has all execute privilege on specific tables that migration needs.

    *** [Transporter] - Validate if user for migration with LOGMINER_TBS tablespace
   [Pass] User for migration use LOGMINER_TBS tablespace.
   ```

   Your database is ready for CDC migration.

> **Note**
>
> Address any `[Failed]` or `[Suggestion]` statuses by modifying the source database settings as recommended here. `[Failed]` checks are blocking issues that you must resolve before the DMS can execute the data migration. `[Suggestion]` checks allow migration but can negatively affect performance if left unaddressed.

## More information

- See the [Debezium Oracle Connector](https://debezium.io/documentation/reference/2.2/index.html) documentation to understand how Debezium captures changes from Oracle redo logs and the specific database configurations it requires.

- See Oracle's [Enabling the Fast Recovery Area](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/configuring-rman-client-basic.html#GUID-233338E2-3EE6-4248-A2B6-16A7899DB14F).

## Next step

[Configure the EDB Postgres AI agent](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/migration/migration_guides/oracle_to_hm_managed/configuring_beacon_agent/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
