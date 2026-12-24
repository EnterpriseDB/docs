---
title: Stream triggers
description: How to trigger additional data processing on a downstream/target node using stream triggers in PGD.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/
lastModified: 2026-12-10T22:04:34Z
---

# Stream triggers

Stream triggers run additional data processing on the downstream or target node as PGD applies replicated changes. PGD has two types of stream triggers:

- [Conflict triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/) run when PGD detects a conflict, and decide the outcome.
- [Transform triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/transform-triggers/) run for every incoming change, and can reshape or filter rows.

> **Note: Permissions required**
>
> Stream triggers are a PGD feature that requires permission. Any user who wants to create or drop triggers must have at least the [bdr\_application](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/security/pgd-predefined-roles/#bdr_application) role.

Stream triggers are designed to be trigger-like in syntax. They use the Postgres BEFORE trigger architecture and are likely to have similar performance characteristics as Postgres BEFORE triggers.

## Creating stream triggers

Multiple trigger definitions can use one trigger function, as with standard Postgres triggers. A trigger function is a program defined in the form `CREATE FUNCTION ... RETURNS TRIGGER`. You don't create stream triggers with the `CREATE TRIGGER` command. Instead, use the PGD functions [`bdr.create_conflict_trigger()`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/streamtriggers/interfaces/#bdrcreate_conflict_trigger) and [`bdr.create_transform_trigger()`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/streamtriggers/interfaces/#bdrcreate_transform_trigger).

Once created, the trigger is visible in the catalog table `pg_trigger`. Stream triggers are marked as `tgisinternal = true` and `tgenabled = 'D'`, and have the name suffix `_bdrc` or `_bdrt`. The view `bdr.triggers` provides information on the triggers in relation to the table, the name of the procedure that's running, the event that fires it, and the trigger type.

Stream triggers aren't enabled for standard SQL processing, so `ALTER TABLE ... ENABLE TRIGGER` is blocked for them, in both its specific name variant and the `ALL` variant. The block prevents the trigger from running as a standard SQL trigger.

## Where stream triggers run

Stream triggers run on the downstream or target node. There's no option to run them on the origin node. However, you can use `row_filter` expressions on the origin.

Any DML that a stream trigger runs isn't replicated to other PGD nodes and doesn't fire standard local triggers. This behavior is intentional. For example, you can use it to log changes or conflicts that a stream trigger captures into a table that's crash-safe and specific to that node.

## Trigger execution during apply

Transform triggers run first, once for each incoming change in the triggering table. They run before PGD tries to locate a matching target row, so they can apply a wide range of transforms efficiently and consistently.

Next, for `UPDATE` and `DELETE` changes, PGD locates the target row. If there's no target row, no further processing occurs for those change types.

PGD then runs any standard triggers that you explicitly enabled as replica triggers at table level:

```sql
ALTER TABLE tablename
ENABLE REPLICA TRIGGER trigger_name;
```

Finally, PGD decides whether a potential conflict exists. If so, it calls any conflict trigger that exists for that table.

## Row types

PGD uses these row types:

- `SOURCE_OLD` is the row before the update, that is, the key.
- `SOURCE_NEW` is the new row coming from another node.
- `TARGET` is the row that already exists on the node, that is, the conflicting row.

The contents of `SOURCE_NEW`, `SOURCE_OLD`, and `TARGET` depend on the operation, the `REPLICA IDENTITY` setting of the table, and the contents of the target table.

The `TARGET` row is available only in conflict triggers. It contains data only if PGD found a row when applying an `UPDATE` or `DELETE` in the target table. If PGD didn't find a row, `TARGET` is `NULL`.

- [Conflict triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/): How to use conflict triggers to decide the outcome of a conflict that PGD detects, with examples.
- [Transform triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/transform-triggers/): How to use transform triggers to reshape, filter, or log incoming changes before PGD applies them, with an example.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
