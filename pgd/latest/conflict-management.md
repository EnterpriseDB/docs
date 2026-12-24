---
title: Conflict management
description: How PGD detects and resolves conflicts that arise when multiple nodes write to the same or related rows.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/conflict-management/
lastModified: 2026-12-10T22:28:29Z
---

# Conflict management

PG AI Distributed is an active/active or multi-master Database Management System (DBMS). By default, PGD replicates asynchronously, so a node commits a transaction without waiting for the other nodes to confirm it. Writes to the same or related rows on different nodes can then conflict when you use standard data types.

Conflicts aren't errors. In most cases, they're events that PGD can detect and resolve as they occur. PGD provides several ways to prevent conflicts and to resolve the ones that still occur, and you choose the approach that fits your application and the meaning of your data.

## How conflicts happen

Conflicts happen when multiple nodes can write at the same time. Changes replicate to other nodes only after a transaction commits, so multiple nodes can each commit changes that are valid on their own but conflict with each other, such as inserts with the same primary key. See [Types of conflict](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/) for the kinds of conflict PGD detects.

Unlike on a single node, where locking prevents most conflicts, PGD has no distributed transaction manager or lock manager. Coordinating locks across nodes adds latency that geographically distributed applications can't afford. Instead, by default, each node commits transactions without checking with the other nodes, and PGD resolves any conflict when it applies the changes on the other nodes.

## How PGD detects and resolves conflicts

PGD replicates each committed change to the other nodes. Before a node applies a replicated change, it checks whether its own copy of the row changed in the meantime. If it did, both nodes changed the row independently, and PGD treats the change as a conflict. See [Conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/) for the detection methods PGD uses.

By default, PGD resolves the conflict at the row level, keeping one row and discarding the other. Its default method is last update wins, which keeps the row with the most recent commit timestamp. This approach ensures that all nodes converge to the same result and establishes commit-order-like semantics on the whole cluster. See [Conflict resolution](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/) for how resolvers work and what the defaults are. To decide the outcome with your own logic instead, see [conflict triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/).

You can change how PGD detects, resolves, and logs conflicts. See [Managing conflicts](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/) for the steps.

## How to avoid conflicts

PGD provides several ways to avoid conflicts.

- [Connection Manager](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/) routes all writes to one write leader, so writes don't happen on several nodes at the same time.
- [Quorum Commit](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/) uses eager conflict resolution, which aborts conflicting transactions before either commits.
- [CRDTs](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/) merge concurrent changes to a column value instead of choosing one of them. They require [column-level conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#column-level-conflict-detection) on the table.

You can also prevent many conflicts with the following practices.

- Generate keys with [global sequences or KSUUIDs](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/sequences/), which never repeat across nodes.
- Avoid updating primary keys, or update them from one designated node.
- Avoid reusing primary key values and the names of dropped tables and sequences. See [Reusing identifiers](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/#reusing-identifiers).
- Keep roles the same on every node. See [Recovering from a missing role](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/ddl/ddl-role-manipulation/#recovering-from-a-missing-role).
- Keep global locks on for DDL with [`bdr.ddl_locking`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrddl_locking).

To design an application that avoids or tolerates conflicts, see [Preparing your application for PGD](https://www.enterprisedb.com/docs/pgd/latest/developing-applications/planning/#planning-your-write-strategy).

- [Conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/): How PGD detects database conflicts.
- [Types of conflict](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/): The types of conflict PGD detects, what causes each one, and how PGD handles it by default.
- [Conflict resolution](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/): How PGD resolves conflicts with resolvers, the defaults for each conflict type, and the alternatives for handling conflicts differently.
- [CRDTs](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/): Column data types that avoid conflicts by merging concurrent changes from multiple nodes.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
