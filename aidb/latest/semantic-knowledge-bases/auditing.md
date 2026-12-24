---
title: Auditing semantic KB operations
description: Read the audit log of semantic knowledge base operations, see which operations AIDB records, and control how long it keeps records.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/auditing/
lastModified: 2026-12-22T00:02:45+05:30
---

# Auditing semantic KB operations

AIDB records semantic knowledge base (semantic KB) operations in a durable audit log. The log helps an operator identify who performed an operation, which semantic KB and object it affected, which function ran, and the relevant operation details.

AIDB stores the log in an extension-private table. You read it only through [`aidb.semantic_kb_audit()`](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#aidbsemantic_kb_audit).

The log records completed operations only. It doesn't record failed attempts, denied calls, or rolled-back transactions.

## When to use the audit log

Use the audit log to answer questions such as:

- **Who changed a description?** Filter on `op => 'annotate'`, and read `actor_name`, `login_name`, and `ts`. For a change that used `force`, `detail` also holds the wording that the change discarded.
- **Which objects do searches return, and how often?** Filter on `op => 'retrieve'`. Each record has the search options, the number of results, and the objects returned. It doesn't have the search text. A reranked search also records `rerank_model`, `rerank_candidates`, and `rerank_scored`, the number of results the model scored.
- **Which semantic aliases are being run?** Filter on `op => 'execute'`, and group by `object_ref`.

For example, the following query shows who changed descriptions in `analytics_kb` over the last 30 days:

```sql
SELECT ts, actor_name, login_name, object_ref, detail
FROM aidb.semantic_kb_audit(
    kb_name => 'analytics_kb',
    op => 'annotate',
    since => now() - interval '30 days'
)
ORDER BY ts DESC;
```

## What's recorded

AIDB records the operations in the following table. The `op` and `func` columns of the audit log hold the values shown. The `func` value is the function AIDB recorded, which doesn't always match the name of the SQL function you called. For the functions themselves, see [Descriptions and curation](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/curation/), [Relationships](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/relationships/), and [Semantic aliases](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/semantic-aliases/).

| Function                                                                  | `op` value            | `func` value                          |
| ------------------------------------------------------------------------- | --------------------- | ------------------------------------- |
| `aidb.semantic_kb_search()`                                               | `retrieve`            | `semantic_kb_search`                  |
| `aidb.execute_semantic_alias()`                                           | `execute`             | `execute_semantic_alias`              |
| `aidb.add_comment_to_object()`                                            | `annotate`            | `add_comment_to_object`               |
| `aidb.add_comment_to_object()`, when curation holds the change for review | `propose`             | `propose_comment`                     |
| `aidb.remove_comment()`                                                   | `annotate`            | `remove_comment`                      |
| `aidb.resolve_object_comment()`                                           | `approve` or `reject` | `approve_comment` or `reject_comment` |
| `aidb.update_semantic_kb_curation()`                                      | `admin`               | `update_curation`                     |
| `aidb.add_relationship()`                                                 | `write`               | `add_relationship`                    |
| `aidb.delete_relationship()`                                              | `write`               | `delete_relationship`                 |
| `aidb.import_query_history()`                                             | `write`               | `import_query_history`                |
| `aidb.semantic_kb_import_concepts()`                                      | `write`               | `semantic_kb_import_concepts`         |
| `aidb.semantic_kb_attach_openmetadata()`                                  | `admin`               | `semantic_kb_attach_openmetadata`     |
| `aidb.semantic_kb_detach_openmetadata()`                                  | `admin`               | `semantic_kb_detach_openmetadata`     |
| `aidb.semantic_kb_fetch_openmetadata()`                                   | `write`               | `semantic_kb_fetch_openmetadata`      |
| `aidb.semantic_kb_import_openmetadata()`                                  | `write`               | `semantic_kb_import_openmetadata`     |
| `aidb.accept_relationship_candidates()`                                   | `approve`             | `accept_relationship_candidate`       |
| `aidb.update_semantic_kb_history_filter()`                                | `admin`               | `update_history_filter`               |
| `aidb.create_semantic_kb()`, including any context you set                | `admin`               | `create_semantic_kb`                  |
| `aidb.update_semantic_kb_context()`                                       | `admin`               | `update_context`                      |
| `aidb.update_semantic_kb_reranker()`                                      | `admin`               | `update_reranker`                     |
| `aidb.remove_semantic_kb_reranker()`                                      | `admin`               | `remove_reranker`                     |
| `aidb.process_semantic_kb_context()`                                      | `propose`             | `process_context`                     |
| `aidb.semkb_audit_prune()`                                                | `admin`               | `semkb_audit_prune`                   |

For example, an applied comment written with `aidb.add_comment_to_object()` is recorded with `op = 'annotate'` and `func = 'add_comment_to_object'`. A comment held for review under [curation](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/curation/) is recorded with `op = 'propose'` until a reviewer approves or rejects it.

AIDB doesn't record these operations:

- Deleting a semantic KB with `aidb.delete_semantic_kb()`.
- Refreshing a semantic KB with `aidb.refresh_semantic_kb()`.
- Changing the auto-processing mode with `aidb.update_semantic_kb_auto_processing()`.
- Searches that run through the `semkb_<name>_search` tool of a semantic KB's managed [agent plugin](https://www.enterprisedb.com/docs/aidb/latest/agents/plugins/#managing-a-semantic-kb-plugin). Searches through the native `semantic_kb_search` tool and the SQL function are recorded.

Every search and every alias execution writes a record. A semantic KB that's searched often can generate many records, so plan to [prune the log](#retention-and-pruning) regularly.

## How AIDB writes audit records

AIDB writes each audit record in the same transaction as the operation it describes. As a result:

- If the operation rolls back, so does its record. A semantic alias execution that fails leaves no record.
- If AIDB can't write the record, the operation fails instead of completing without it. This includes searches.
- In a read-only transaction or on a hot standby, searches and alias executions run but AIDB doesn't record them. This means searches that run on a standby aren't audited.

## Reading the audit log

Use `aidb.semantic_kb_audit()` to read audit records. AIDB grants the function to `aidb_users`, but your login must also belong to the semantic KB's owner role. A superuser also passes. An explicit `EXECUTE` grant or a direct table grant doesn't replace that membership. A login that fails the check gets an error with SQLSTATE `42501`.

The check uses your authenticated login (`session_user`), so `SET ROLE` alone doesn't grant access. For the full rules, including what happens when the owner role is dropped, renamed, or recreated, see [Permissions for the health functions](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/health/#permissions-for-the-health-functions).

When the database has one semantic KB, an authorized owner can omit `kb_name`. When it has several, specify the semantic KB you own. Superusers and members of the extension owner's role can omit `kb_name` to read records from all semantic KBs.

The following example returns recent description changes for `analytics_kb`:

```sql
SELECT ts, actor_name, object_ref, detail
FROM aidb.semantic_kb_audit(
    kb_name => 'analytics_kb',
    op => 'annotate',
    func => 'add_comment_to_object',
    since => now() - interval '7 days',
    limit_rows => 100
)
ORDER BY ts DESC;
```

The query returns one row for each change:

```text
             ts             |  actor_name  |  object_ref  |                                           detail
----------------------------+--------------+--------------+-------------------------------------------------------------------------------------------
 2026-11-03 10:42:17.318+00 | data_steward | sales.orders | {"mode": "edit", "forced": true, "discarded": "Customer orders.", "object_type": "table"}
 2026-11-02 15:05:41.902+00 | data_steward | sales.orders | {"mode": "add", "forced": false, "object_type": "table"}
(2 rows)
```

The first row is an edit that used `force`, so `detail` also holds the wording that the edit discarded.

The `detail` column holds JSON that's specific to each operation. AIDB doesn't store the text of a search or the values of alias arguments. For what each operation stores, see [The `detail` column](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#the-detail-column).

All filters are optional:

- `kb_name` limits results to one semantic KB. When it's `NULL`, superusers and members of the extension owner's role can read records from all semantic KBs. If exactly one semantic KB exists, a login authorized for it can also omit `kb_name` and read its records. Other callers must specify a semantic KB they're authorized to read.
- `op` limits results to one operation category.
- `func` limits results to the exact value recorded in the `func` column.
- `since` returns records from the specified time onward.
- `limit_rows` controls the maximum number of records returned. The default is 100.

Results are ordered from newest to oldest. For the columns that the function returns, and for all parameters, see [`aidb.semantic_kb_audit`](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#aidbsemantic_kb_audit).

## Operations that affect multiple semantic KBs

An object or semantic alias can belong to more than one semantic KB. AIDB writes one audit record for each affected semantic KB, so each KB has its own reviewable and independently prunable history.

For example, if the alias `orders_by_customer` belongs to both `sales_kb` and `finance_kb`, running it writes one record for each semantic KB:

```sql
SELECT kb_name, op, object_ref
FROM aidb.semantic_kb_audit(op => 'execute', since => now() - interval '1 hour')
WHERE object_ref = 'orders_by_customer'
ORDER BY kb_name;
```

```output title="Output"
  kb_name   |    op   |     object_ref
------------+---------+--------------------
 finance_kb | execute | orders_by_customer
 sales_kb   | execute | orders_by_customer
(2 rows)
```

A semantic alias that no semantic KB owns doesn't create an audit record when it runs.

## Retention and pruning

AIDB doesn't delete audit records automatically, so prune them routinely, either manually or from a scheduler such as `pg_cron`. Records also remain after you delete the semantic KB they describe, so you can still prune them by using the deleted KB's name.

If you use `pg_cron` and `pg_hba.conf` requires a password for local connections, set `cron.use_background_workers = on` and restart Postgres. Otherwise, every job fails with a connection error, because `pg_cron` connects without a password. Each running job uses one background worker, so raise `max_worker_processes` if needed.

To prune the audit log:

1. Optional. Set the default age that `aidb.semkb_audit_prune()` uses when you don't specify one. The default is `30 days`. Only a superuser can change it. Set it at the database level:

   ```sql
   ALTER DATABASE my_database
       SET aidb.semkb_audit_retention = '90 days';
   ```

2. Run `aidb.semkb_audit_prune()` for each semantic KB. Specify an age explicitly, or omit it to use `aidb.semkb_audit_retention`:

   ```sql
   SELECT aidb.semkb_audit_prune('analytics_kb', interval '90 days');
   SELECT aidb.semkb_audit_prune('analytics_kb');
   ```

A zero interval in `aidb.semkb_audit_retention` makes the function delete nothing. A negative or invalid interval raises an error before any records are deleted. Changing the setting doesn't schedule or run pruning. See [Configuring AIDB parameters](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#semantic-knowledge-base-audit-log).

The function works on one semantic KB at a time. It returns the number of deleted records, not counting the record it writes about itself. It deletes records in batches of 5,000 rows, and it writes one `admin` audit record with the retention interval, the number of deleted records, and the number of batches. It writes that record even when it deletes nothing.

The caller's authenticated login (`session_user`) must be a member of the semantic KB's owner role, the same check that [`aidb.semantic_kb_audit()` uses](#reading-the-audit-log). `aidb.create_semantic_kb()` sets that role to the extension owner, so in practice only the extension owner, members of the extension owner's role, and superusers can prune. To prune the records of a semantic KB that no longer exists, you must be the extension owner or a superuser. A caller who isn't authorized gets an error with SQLSTATE `42501`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
