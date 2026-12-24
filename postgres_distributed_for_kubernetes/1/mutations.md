---
title: SQLMutations
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 1.2.3
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/1/mutations/
lastModified: 2026-12-10T22:26:47Z
---

# SQLMutations

SQLMutations consist of a list of SQL queries to execute on the application
database via the superuser role after an [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD) node joins the PGDGroup. Each
SQLMutation includes an `isApplied` list of queries and an `exec` list of
queries.
The `isApplied` SQL queries are used to check if the mutation was already
applied. If any of the `isApplied` queries return false, the `exec` list of SQL
queries is added to the execution queue.

Here's a sample of SQLMutations:

```yaml
apiVersion: pgd.k8s.enterprisedb.io/v1beta1
kind: PGDGroup
[...]
spec:
  pgd:
    mutations:
      - isApplied:
          - |
             WITH node_route_config AS (
               SELECT node_name, route_dsn
               FROM bdr.node_routing_config_summary
             )
            SELECT NOT EXISTS(SELECT * FROM node_route_config WHERE regexp_count(route_dsn, 'application_name=') >= 1);
        exec:
          - |
            WITH node_route_config AS (
              SELECT node_name,
                     regexp_replace(route_dsn, concat(' application_name=',  node_name), '') as route_dsn
              FROM bdr.node_routing_config_summary
            )
            SELECT bdr.alter_node_option(node_name, 'route_dsn', route_dsn)
            FROM node_route_config;

```

## SQLMutation types

The operator offers three types of SQLMutations, which you specify with `spec.pgd.mutations[].type`. The default is `always`.

- `beforeSubgroupRaft`
- `always`
- `writeLeader`

The `beforeSubgroupRaft` and `always` mutations are evaluated in every reconcile loop. The difference between
the two mutations lies in their execution phase:

- For `always` mutations, they're run in each reconcile loop without any restrictions on the PGDGroup.
- `beforeSubgroupRaft` mutations are executed only if the PGDGroup has defined data nodes, and specifically
  before the subgroup Raft becomes ready.

Both `beforeSubgroupRaft` and `always` mutations can run on any PGD node in the PGDGroup, including witness nodes.
Therefore, don't use them for making data changes to the application database, as witness nodes don't contain
application database data.

The `writeLeader` mutation is triggered and executed after the write leader is elected. The `exeI. Oh. I. c` operations
are carried out exclusively on the write leader node.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
