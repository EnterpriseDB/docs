---
title: Connecting client applications to a read replica
description: How to give clients access to a read replica, what sessions on the read replica see, which SQL works, and how applications should handle errors, retries, and promotion.
product: WarehousePG Disaster Recovery
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/connecting-clients/
lastModified: 2026-12-22T09:03:47Z
---

# Connecting client applications to a read replica

Connect your applications to the read replica through the DR coordinator. When [`whpg-dr replica enable`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#enabling-the-replica) finishes, it prints the `psql` command to use, with the details filled in. Clients on other hosts can connect only if you passed `--client-network` to `replica enable`, as described in [Granting client access](#granting-client-access). The command has the following form:

```bash
psql -h <coordinator_host> -p <port> -U <user> postgres
```

where:

- `<coordinator_host>` is the DR coordinator. `whpg-dr replica status <cluster_name>` lists it in the coordinator row of the `Nodes` table.
- `<port>` is the DR coordinator's port. To find it, run `ps -ef | grep postgres` on the DR coordinator host and read the `-p` option of the coordinator process.
- `<user>` is a role that can connect. On the DR coordinator host, a role connects over the local socket as the matching operating system user. From another host, a role needs a password, and its network must be one that you passed with `--client-network`.

## Granting client access

Let applications connect to the replica by passing their networks to `replica enable` with `--client-network`. `replica enable` replaces the `pg_hba.conf` that the restore brought from the primary with a generated one on every host, so the primary's access rules don't apply while the replica serves. The generated `pg_hba.conf` allows the following connections:

- Every role over the local socket, using `ident` authentication. The operating system user must match the role.
- The database user that `whpg-dr` connects as (`pg_user`), without a password, over loopback, from the host that ran `replica enable`, and from the DR coordinator's addresses.
- Every other role over loopback with a password (`md5`). SCRAM passwords work too.
- Every role from each `--client-network`, with a password (`md5`).

A client on another host can connect only if its network is one that you passed with `--client-network`. A monitoring agent that connects to the DR coordinator over TCP as any role other than `pg_user` needs its network in that list too.

The DR coordinator reaches the segments for queries over an internal protocol that segments accept without consulting `pg_hba.conf`, so the generated file can't restrict who reaches a segment that way. Restrict access to the replica's segment ports at the network level. `promote` and `replica disable` give every node the primary's rules back.

## Checking that a session is on a replica

Check whether an application or monitoring query is connected to a read replica. Any role can run the following query:

```sql
SELECT pg_is_in_recovery()
       AND coalesce(current_setting('whpg_dispatch_topology_file', true), '') <> '' AS is_read_replica,
       current_setting('whpg_hot_standby_anchor_name', true) AS anchor;
```

`is_read_replica` is `true` when the session is connected to the DR coordinator of a replica, and `anchor` names the restore point that anchored reads use. On a cluster that isn't a replica, including the DR cluster after a promote, `is_read_replica` is `false`.

## Reading data at the anchor

Expect queries on the replica to read data as of the anchor, the restore point that the replica serves, and not the primary's current data. A restore point becomes the anchor when `replica enable` or `replica step` publishes it. Until the next publication, new statements see the same data, which is older than the primary by at least the age of the newest restore point that the replica has stepped to.

A table that changed structure after the anchor can't be read until the next publication. The statement fails with an error that says what changed, such as `anchor snapshot "<rp>" cannot read relation "<table>": it did not exist at the anchor`:

- A table created after the anchor.
- A table rewritten after the anchor, by `TRUNCATE`, `CLUSTER`, `VACUUM FULL`, `REINDEX`, a rewriting `ALTER TABLE`, or `SET TABLESPACE`.
- A table that got a new index after the anchor, for statements that would use the index.
- A partitioned table, or a table with inheritance children, whose partitions changed after the anchor.

Structure changes cause errors only while a step catches up. Between steps, the catalog and the anchor agree. During a catch-up:

- Size and catalog functions and commands, such as `pg_relation_size`, `\d+`, and `\dt+`, fail in the same way for a table that was created or rewritten after the anchor. A monitoring query over all tables can fail until the step publishes its target.
- A sequence's `last_value` and catalog text such as `pg_get_viewdef` follow the replay position, not the anchor. Run `pg_dump` against the replica only while no step is running.

## Running SQL on the replica

Run read-only SQL on the replica. You can run the following statements:

- `SELECT` on heap, append-optimized, and append-optimized column-oriented tables
- `COPY (SELECT ...) TO STDOUT`, cursors, `SET`, `SHOW`, and `EXPLAIN`
- Read-only `PREPARE` and `EXECUTE`
- `LOCK TABLE ... IN ACCESS SHARE MODE`
- Existing user-defined functions and stored procedures that only read data

The following statements fail on the replica:

- Writes, DDL, and temporary tables, because they need catalog changes or aren't WAL-logged. `INSERT` fails with `cannot execute INSERT in a read-only transaction`. Create objects on the primary instead, and they appear on the replica when a step replays the change.
- `SELECT` on an unlogged table, which fails with `cannot access temporary or unlogged relations during recovery`.
- Locks stronger than `ROW EXCLUSIVE`.
- `BEGIN ISOLATION LEVEL SERIALIZABLE`. Use `REPEATABLE READ` instead.
- `SET TRANSACTION SNAPSHOT` and `pg_export_snapshot()`, so a parallel `pg_dump` doesn't work.
- `PARALLEL RETRIEVE CURSOR`, because `gp_get_endpoints()` returns the primary's segment hosts and ports.

The isolation level decides which anchor a transaction reads:

- Under `READ COMMITTED`, the default, each statement reads the anchor that was published when the statement starts.
- Under `REPEATABLE READ`, the transaction keeps the anchor of its first statement. If a step publishes a new anchor, the transaction's next statement fails with `anchor snapshot "<rp>" pinned by this transaction is no longer registered`. Roll back and start again.

When a step moves the replica to a newer restore point, it doesn't cancel statements that are already running or cursors that are already open.

## Handling errors and retries

Keep applications working through the errors that the replica can return. For each error, retry the statement, and inside a transaction block roll back first.

- SQLSTATE `55000`, with a message that starts with `anchor snapshot` or `anchored`. Most of these errors clear at the next publication by `replica step`, or once `replica start` finishes. Retry with backoff, because the wait can last one step cadence.
- `anchor snapshot "<rp>" is not registered on this node`. During a step's catch-up, replay removed row versions that the anchor still needed, typically after DDL on the primary. Every new statement fails until the step publishes its target.
- `anchor snapshot "<rp>" pinned by this transaction is no longer registered`. Retry immediately after the rollback.
- `anchored dispatch reached a segment that cannot install anchor snapshots`. See [Troubleshooting](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/troubleshooting/#read-replica-issues).
- SQLSTATE `40001`, with `canceling statement due to conflict with recovery`, or `terminating connection due to conflict with recovery` for a transaction that's idle between statements. Replay had to remove row versions that a reader still needed. Reconnect and retry. To reduce these cancellations, see [Tuning recovery conflicts](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/operating/#tuning-recovery-conflicts).

## Handling connections during promote

Keep applications connected during a promote. A no-downtime promote ends no session:

- A running statement finishes, and new transactions run on the promoted primary and can write.
- A transaction that's open across the promote continues but can only read until it ends. A write fails with `cannot execute INSERT in a read-only transaction`. Commit or roll back, and start a new transaction to write.
- A `REPEATABLE READ` transaction that's open across the promote fails at its next statement, because its anchor is gone. Retry it.
- During the promote, a new connection or statement can fail with SQLSTATE `F0000` and the message `whpg_dispatch_topology_file is set, but this dispatcher is not a hot standby`. The failures last until `promote` reports `The coordinator dispatches by the updated catalog; new statements run again.` Retry the connection or statement.

If a host was stopped when you ran `promote`, the cluster doesn't promote in place. `promote` stops the whole cluster, and clients can reconnect after you start it, as described in [Failing over](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-dr/performing-disaster-recovery/read-replica/#failing-over).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
