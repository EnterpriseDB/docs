---
title: Conflict triggers
description: How to use conflict triggers to decide the outcome of a conflict that PGD detects, with examples.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/
lastModified: 2026-12-10T22:04:34Z
---

# Conflict triggers

Conflict triggers are [stream triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/) that you write to decide what happens when PGD detects a conflict. PGD runs the trigger function that you define, instead of the resolver paired with that conflict type, and the value that your function returns sets the outcome:

- If your function returns a row, PGD applies the incoming change using that row. The row can be the incoming row, the existing row, or a row that you build.
- If your function returns `NULL`, PGD discards the incoming change and keeps the existing data.

Conflict triggers work with the `insert_exists`, `update_differing`, `update_origin_change`, `update_missing`, `multiple_unique_conflicts`, `update_recently_deleted`, `update_pkey_exists`, `delete_recently_updated`, and `delete_missing` conflict types. See [Creating a conflict trigger](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#creating-a-conflict-trigger) for the steps to create one.

## Writing the trigger function

If the incoming change that conflicts is a `DELETE`, your function returns `NULL` to skip the `DELETE`. To let the `DELETE` proceed, return any row, such as the key row of the incoming change (`SOURCE_OLD`) or the existing row on the node (`TARGET`). See [Row types](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/#row-types) for what each one holds.

If the incoming change is an `INSERT` or `UPDATE` and you decide to delete the conflicting row, your function must delete the row itself and return `NULL`.

Your function can run other SQL actions, but they apply only on the node that runs the trigger, and PGD doesn't replicate them.

When nodes change the same data at the same time, each node detects the conflict and runs the trigger on its own, possibly at very different times. The runs can't communicate with each other. Write your function so that it gives exactly the same result on every node for the same conflict. Otherwise, the nodes end up with different data.

If a trigger handles more than one event, use the `TG_OP` variable in the function to identify the operation that produced the conflict.

Avoid updating primary keys inside a conflict trigger. Differences in timing of execution can cause unique constraint violation errors.

> **Warning**
>
> You can create several conflict triggers on one table if each handles a different event. Don't create several triggers that handle the same event on the same table. They can cause inconsistent behavior, and a future release will reject them.

## Rows available to the trigger

The rows that your function can read depend on the operation:

- On `INSERT`, a conflict trigger can read the `SOURCE_NEW` row from the source and the `TARGET` row.
- On `UPDATE`, a conflict trigger can read the `SOURCE_OLD` and `SOURCE_NEW` rows from the source and the `TARGET` row.
- On `DELETE`, a conflict trigger can read the `SOURCE_OLD` row from the source and the `TARGET` row.

Use the function `bdr.trigger_get_row()` to retrieve the `SOURCE_OLD`, `SOURCE_NEW`, or `TARGET` row, if a value exists for that operation.

## When PGD calls a conflict trigger

PGD calls a conflict trigger when it detects a conflict, so the [conflict detection method](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/) of the table decides when the trigger runs.

By default, PGD uses [origin conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#origin-conflict-detection), which checks whether the replication origin of a row changed. PGD can then call a conflict trigger when no concurrent change exists, which is a false positive. Your function must handle a false positive the same way on every node.

Origin detection can also miss a conflict. For example, in a concurrent `UPDATE`/`DELETE` where the `DELETE` occurs just after the `UPDATE`, a node that sees the `UPDATE` first and then the `DELETE` sees no conflict, so PGD never calls the trigger there. With [row version conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/#row-version-conflict-detection), PGD detects a conflict in the same situation, and a conflict trigger can handle it.

Creating, changing, or dropping a conflict trigger is transactional. PGD replicates the change like DDL and takes a global DML lock on the table while it does.

## Conflict trigger examples

A conflict trigger that keeps the row with the newer commit timestamp, as the `update_if_newer` conflict resolver does. If the timestamps are equal, the trigger keeps the incoming row, while the resolver keeps the change from the node with the higher node ID:

```sql
CREATE OR REPLACE FUNCTION update_if_newer_trig_func() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    SOURCE_NEW record;
    TARGET record;
BEGIN
    SOURCE_NEW := bdr.trigger_get_row('SOURCE_NEW');
    TARGET := bdr.trigger_get_row('TARGET');
    IF (bdr.trigger_get_committs('TARGET') >
        bdr.trigger_get_committs('SOURCE_NEW')) THEN
        RETURN TARGET;
    ELSE
        RETURN SOURCE_NEW;
    END IF;
END;
$$;
```

A conflict trigger that applies a delta change on a counter column and uses `SOURCE_NEW` for all other columns:

```sql
CREATE OR REPLACE FUNCTION delta_count_trg_func() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    DELTA bigint;
    SOURCE_OLD record;
    SOURCE_NEW record;
    TARGET record;
BEGIN
    SOURCE_OLD := bdr.trigger_get_row('SOURCE_OLD');
    SOURCE_NEW := bdr.trigger_get_row('SOURCE_NEW');
    TARGET := bdr.trigger_get_row('TARGET');

    DELTA := SOURCE_NEW.counter - SOURCE_OLD.counter;
    SOURCE_NEW.counter := TARGET.counter + DELTA;

    RETURN SOURCE_NEW;
END;
$$;
```

A conflict trigger that implements trusted-source conflict detection, also known as trusted site, preferred node, or Always Wins resolution. It uses the `bdr.trigger_get_origin_node_id()` function to provide a solution that works with three or more nodes:

```sql
CREATE OR REPLACE FUNCTION test_conflict_trigger() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    SOURCE record;
    TARGET record;
    TRUSTED_NODE bigint;
    SOURCE_NODE bigint;
    TARGET_NODE bigint;
BEGIN
    TARGET := bdr.trigger_get_row('TARGET');
    IF (TG_OP = 'DELETE') THEN
        SOURCE := bdr.trigger_get_row('SOURCE_OLD');
    ELSE
        SOURCE := bdr.trigger_get_row('SOURCE_NEW');
    END IF;

    TRUSTED_NODE := current_setting('customer.trusted_node_id');
    SOURCE_NODE := bdr.trigger_get_origin_node_id('SOURCE_NEW');
    TARGET_NODE := bdr.trigger_get_origin_node_id('TARGET');

    IF (TRUSTED_NODE = SOURCE_NODE) THEN
        RETURN SOURCE;
    ELSIF (TRUSTED_NODE = TARGET_NODE) THEN
        RETURN TARGET;
    ELSE
        RETURN NULL; -- do not apply the change
    END IF;
END;
$$;
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
