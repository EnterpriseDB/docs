---
title: DDL and role manipulation statements
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/ddl/ddl-role-manipulation/
lastModified: 2026-12-10T22:04:34Z
---

# DDL and role manipulation statements

Users are global objects in a PostgreSQL instance, which means they span
multiple databases while PGD operates on an individual database level. Because of this behavior,
role manipulation statement handling needs extra thought.

PGD requires that any roles that are referenced by any replicated DDL must
exist on all nodes. The roles don't have to have the same grants,
password, and so on, but they must exist.

PGD replicates role manipulation statements if [`bdr.role_replication`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrrole_replication) is
enabled (default) and role manipulation statements are run in a PGD-enabled
database.

The role manipulation statements include the following:

- `CREATE ROLE`
- `ALTER ROLE`
- `DROP ROLE`
- `GRANT ROLE`
- `CREATE USER`
- `ALTER USER`
- `DROP USER`
- `CREATE GROUP`
- `ALTER GROUP`
- `DROP GROUP`

In general, either:

- Configure the system so that exactly one PGD-enabled database
  on the Postgres instance has `bdr.role_replication = on`, and run all
  role management DDL on that database. We recommend this approach.

- Configure the system with `bdr.role_replication = off`, and
  deploy all role changes (user and group) by external orchestration
  tools like Ansible, Puppet, and Chef or explicitly replicated by
  `bdr.replicate_ddl_command()`. We recommend against this approach.

We recommend that you run all role management commands in one
database, with [`bdr.role_replication`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrrole_replication) set to `on`.

If role replication is turned off, then the administrator must ensure that
any roles used by DDL on one node also exist on the other nodes. Otherwise PGD apply
stalls with an error until the role is created on the other nodes.

> **Note: Connection Manager authentication**
>
> For Connection Manager authentication to work correctly, set or change
> role passwords only while connected to a PGD-enabled database with
> [`bdr.role_replication`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrrole_replication)
> set to `on`. A password set or changed while
> disconnected from the PGD-enabled database, or with `bdr.role_replication`
> set to `off`, doesn't replicate, and Connection Manager can then fail to
> authenticate that role.

> **Note: PGD with non-PGD-enabled databases**
>
> PGD doesn't capture and replicate role management statements when they
> run on a non-PGD-enabled database in a PGD-enabled PostgreSQL instance.
> For example, suppose you have databases `pgddb` (bdr group member) and `postgres` (bare db),
> and `bdr.role_replication = on`. A `CREATE USER` run in `pgddb` is
> replicated, but a `CREATE USER` run in `postgres` isn't.

## Recovering from a missing role

Resume replication that a DDL command stopped by referring to a role that doesn't exist on the node that applies it. Replication resumes when the role exists on the stopped node.

Perform the following steps individually on each node that stopped because of the missing role. The result of step 1 probably matches between nodes, but check it on each one.

The command committed on the node where it ran, which has the role. The Postgres log of each stopped node reports that the role doesn't exist.

1. Find the role name in the Postgres log of the node that stopped. The writer logs an error that names the missing role, followed by a line that shows the DDL command it was running:

   ```shell
   grep -A 1 "ERROR:" /var/log/postgresql/postgresql.log
   ```

   ```output title="Output"
   2026-10-05 15:12:03 UTC [postgres@/pgd writer 16384:994291187:0/pgddb:2059]: [20] ERROR:  role "fred" does not exist
   2026-10-05 15:12:03 UTC [postgres@/pgd writer 16384:994291187:0/pgddb:2059]: [21] CONTEXT:  during execution of queued SQL statement: ALTER TABLE role_test OWNER TO fred
   ```

2. On the stopped node, connect to the PGD-enabled database as a superuser, turn off DDL replication for the session, and create the role. With [`bdr.ddl_replication`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrddl_replication) off, PGD doesn't replicate the command, so it doesn't also run on any other node that already has the role:

   ```sql
   SET bdr.ddl_replication = off;
   CREATE ROLE <role_name>;
   ```

   The role must exist for replication to continue. Give the role the same password and grants as on the other nodes, so that applications can connect to and use every node the same way.

3. Check that the status of the stopped subscription is `replicating`. See [Finding the stopped subscription](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/#finding-the-stopped-subscription) for a query that lists the status of every subscription.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
