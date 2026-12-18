---
title: Transform triggers
description: How to use transform triggers to reshape, filter, or log incoming changes before PGD applies them, with an example.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/transform-triggers/
lastModified: 2026-12-10T22:04:34Z
---

# Transform triggers

Transform triggers are [stream triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/) that run for every row on the data stream for the specific table. Like [conflict triggers](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/), they return a row for PGD to apply or `NULL` to stop the change, and they read the `SOURCE_OLD` and `SOURCE_NEW` rows with `bdr.trigger_get_row()`. Unlike conflict triggers, they run before PGD identifies a target row, so there's no `TARGET` row.

You can specify multiple transform triggers on each table in PGD. They run in alphabetical order.

A transform trigger can filter away rows and do additional operations as needed. It can alter the values of any column or set them to `NULL`. The return value decides the next action:

- If the trigger function returns a row, PGD applies it to the target.
- If the trigger function returns a `NULL` row, no further action occurs. Triggers that haven't run yet never run.
- The trigger function can perform other actions as it chooses.

The trigger function has access to additional state information and the rows involved in the change:

- On `INSERT`, transform triggers can access the `SOURCE_NEW` row from the source.
- On `UPDATE`, transform triggers can access the `SOURCE_OLD` and `SOURCE_NEW` rows from the source.
- On `DELETE`, transform triggers can access the `SOURCE_OLD` row from the source.

Use the function `bdr.trigger_get_row()` to retrieve the `SOURCE_OLD` or `SOURCE_NEW` row. The `TARGET` row isn't available, because transform triggers run before PGD identifies a target row, if any.

## Differences from BEFORE row triggers

Transform triggers look similar to standard BEFORE row triggers but have these important differences:

- A transform trigger runs for every incoming change. BEFORE triggers don't run at all for `UPDATE` and `DELETE` changes if the table has no matching row.
- Transform triggers run before partition-table routing occurs.
- Transform triggers have access to the lookup key through `SOURCE_OLD`, which isn't available to standard SQL triggers.

## Transform trigger example

A transform trigger that logs all changes to a log table instead of applying them:

```sql
CREATE OR REPLACE FUNCTION log_change
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    SOURCE_NEW record;
    SOURCE_OLD record;
    COMMITTS timestamptz;
BEGIN
    SOURCE_NEW := bdr.trigger_get_row('SOURCE_NEW');
    SOURCE_OLD := bdr.trigger_get_row('SOURCE_OLD');
    COMMITTS := bdr.trigger_get_committs('SOURCE_NEW');

    IF (TG_OP = 'INSERT') THEN
        INSERT INTO log SELECT 'I', COMMITTS, row_to_json(SOURCE_NEW);
    ELSIF (TG_OP = 'UPDATE') THEN
        INSERT INTO log SELECT 'U', COMMITTS, row_to_json(SOURCE_NEW);
    ELSIF (TG_OP = 'DELETE') THEN
        INSERT INTO log SELECT 'D', COMMITTS, row_to_json(SOURCE_OLD);
    END IF;

    RETURN NULL; -- do not apply the change
END;
$$;
```

For using transform triggers to bridge schema differences during a rolling upgrade, see [Upgrading application schemas](https://www.enterprisedb.com/docs/pgd/latest/upgrades/schema-upgrades/#using-transform-triggers-to-bridge-schema-differences).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
