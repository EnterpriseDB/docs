---
title: Conflict resolution
description: How PGD resolves conflicts with resolvers, the defaults for each conflict type, and the alternatives for handling conflicts differently.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-resolution/
lastModified: 2026-12-10T22:04:34Z
---

# Conflict resolution

A resolver is a rule that settles a conflict. The configuration of each node pairs every [type of conflict](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/) with one resolver. When PGD detects a conflict, it looks up the resolver that the node pairs with that conflict type in [`bdr.node_conflict_resolvers`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/catalogs-visible/#bdrnode_conflict_resolvers) and applies it.

The pairing applies to every table on the node, and PGD doesn't replicate it to other nodes, so you must keep the pairing the same on every node, as two nodes that resolve the same conflict differently can end up with different data. You can choose the resolver for each type to fit your application and the meaning of your data. See [Configuring resolvers](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#configuring-resolvers) for the steps.

## Choosing a resolver

PGD provides the following resolvers. Each resolver works with only some conflict types, as the [matrix of resolvers and conflict types](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/#list-of-conflict-resolvers) shows.

- `update_if_newer` keeps the change with the most recent commit timestamp. It's the default for most conflict types. If two changes have the same timestamp, PGD keeps the change from the node with the higher node ID, so every node keeps the same row.
- `update` always applies the incoming change.
- `skip` ignores the incoming change and keeps the local row as it is.
- `skip_transaction` skips the whole transaction that generated the conflict.
- `skip_if_recently_dropped` skips the change if the table was dropped recently. If you re-create a table with the same name soon after dropping it, this resolver can skip changes that belong to the new table. See [Reusing identifiers](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/types-of-conflict/#reusing-identifiers).
- `insert_or_skip` inserts a new row from the data in an `UPDATE`, and skips the `UPDATE` if it can't.
- `insert_or_error` inserts a new row from the data in an `UPDATE` like `insert_or_skip`, but stops replication if it can't.
- `ignore` ignores an extra column in the incoming change and continues processing.
- `ignore_if_null` ignores an extra column in the incoming change if its value is NULL.
- `use_default_value` fills a missing column with its default value.
- `error` stops PGD from applying changes from the sending node until you resolve the conflict, so that you decide the outcome instead of PGD picking a winner. See [Resuming replication that has stopped](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/responding/#resuming-replication-that-has-stopped) for how to recover.

See [Default conflict resolvers](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/#default-conflict-resolvers) for the default for each conflict type.

## Checking how PGD resolved a conflict

A resolver is the rule that you configure for a conflict type. A resolution is what PGD did when it applied that rule to one conflict, as recorded in the `conflict_resolution` column of [`bdr.conflict_history`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/catalogs-visible/#bdrconflict_history). The same resolver can lead to different resolutions. For example, with `update_if_newer`, one node can apply the incoming row and another can skip it, depending on which change is newer.

PGD records one of the following resolutions.

- `apply_remote` means PGD applied the incoming row.
- `skip` means PGD ignored the incoming change and made no change to the local data. The `apply_tuple` column of `bdr.conflict_history` still shows the row that PGD skipped.
- `merge` means PGD built a new row from the information in both the local and incoming rows.
- `user` means a conflict trigger produced the row that PGD wrote to the table.

See [List of conflict resolutions](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/#list-of-conflict-resolutions) for the same list in the reference, and [Reporting on logged conflicts](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/monitoring/#reporting-on-logged-conflicts) for how to see the resolutions that PGD recorded.

## Using a conflict trigger

Decide the outcome of a conflict with your own logic by creating a [conflict trigger](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/stream-triggers/conflict-triggers/) on the table. When PGD detects a conflict on that table, it calls the trigger instead of applying the resolver paired with that conflict type, so you don't need to change the pairing. The trigger returns the row to apply, or `NULL` to skip the change. See [Creating a conflict trigger](https://www.enterprisedb.com/docs/pgd/latest/managing-conflicts/preparing-your-cluster/#creating-a-conflict-trigger) for the steps.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
