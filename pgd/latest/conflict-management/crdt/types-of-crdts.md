---
title: Types of CRDTs
description: The differences between operation-based and state-based CRDTs, including their disk-space requirements.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/conflict-management/crdt/types-of-crdts/
lastModified: 2026-12-10T22:04:34Z
---

# Types of CRDTs

PGD has two kinds of CRDTs, operation-based and state-based. They differ in the resources they need and in how they handle resets, which set a value back to zero. Operation-based CRDTs store only the current value, so they need little disk space and CPU, but they end with a wrong value when several nodes reset it at the same time. State-based CRDTs also store the contribution of each node, so they need more disk space and CPU, but they handle concurrent resets correctly. See [List of CRDT data types](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/conflicts/#list-of-crdt-data-types) for the operators that each type supports.

## Operation-based CRDTs

An operation-based CRDT (CmCRDT) stores only the current value and merges concurrent changes by applying the operation behind each change, such as an increase of 5. PGD doesn't send the operation to the other nodes. Each receiving node computes it by comparing the old and new versions of the row that it receives, and applies the difference to its local version. PGD implements two operation-based types:

- `crdt_delta_counter` is a whole-number counter (`bigint`) that you can increase and decrease.
- `crdt_delta_sum` is a decimal sum (`numeric`) that you can add to and subtract from.

Each type is a domain on a built-in data type, so you can use the operators and syntax of that data type. For example, `crdt_delta_counter` is a domain on `bigint`. When PGD replicates a change, it computes the delta, which is the difference between the old and new value, and applies the delta on the other nodes. The approach works only for data types where PGD can compute the delta, but the types need no more space or CPU than the underlying data type.

The main disadvantage is that concurrent resets on several nodes give the wrong value. PGD applies a reset as a subtraction of the current value, so two nodes that reset at the same time subtract it twice and leave a negative value. See [Resetting a CRDT column](https://www.enterprisedb.com/docs/pgd/latest/crdts-dev/#resetting-a-crdt-column).

## State-based CRDTs

A state-based CRDT (CvCRDT) stores the contribution of each node to the value and merges concurrent changes by combining these contributions. When a node receives a change, it merges the new version of the row with its local version. PGD implements four state-based types:

- `crdt_gcounter` is a whole-number counter (`bigint`) that you can only increase.
- `crdt_gsum` is a decimal sum (`numeric`) that you can only add to.
- `crdt_pncounter` is a whole-number counter (`bigint`) that you can increase and decrease.
- `crdt_pnsum` is a decimal sum (`numeric`) that you can add to and subtract from.

Because each type stores more than a single value, it can't be a domain on a built-in data type, so you can't use the operators and syntax of a built-in type directly. The contribution of each node increases the size on disk but has benefits:

- You can reset the value reliably.
- The value heals itself if a node loses changes, which doesn't happen in a cluster that operates properly.
- A node can receive changes that originate on other nodes than the source node. For example, node A modifies a value, and the change replicates to node B but not to node C because of a network issue between A and C. If B then modifies the value and that change replicates to C, it includes the original change from A. With operation-based CRDTs, node C doesn't receive the change from A until the connection between A and C works again.

The disadvantages are higher costs in disk space and CPU. PGD keeps information for each node, including nodes that were removed from the cluster, and the complex state is serialized into varlena types, which increases CPU use.

## Disk-space requirements

The disk space that a CRDT column needs depends on its kind. Operation-based types need the same space as a regular column, and state-based types grow with the number of nodes that modified the value.

Operation-based types are domains on top of other types, so the cluster size doesn't change the space they need. State-based types have a variable length. Each value has a header and information for each node that modified it. In the following table, `N` is the number of nodes that modified the value.

| Data type            | Space needed                                                   | Variable-length `numeric` values |
| -------------------- | -------------------------------------------------------------- | -------------------------------- |
| `crdt_delta_counter` | Same as `bigint` (8 bytes)                                     | Not applicable                   |
| `crdt_delta_sum`     | Same as `numeric` (variable, depending on precision and scale) | Not applicable                   |
| `crdt_gcounter`      | About `32B (header) + N * 12B (per-node)`                      | Not applicable                   |
| `crdt_pncounter`     | About `48B (header) + N * 20B (per-node)`                      | Not applicable                   |
| `crdt_gsum`          | `20B (header) + N * 4B (per-node)`, plus the `numeric` values  | `2 + N`                          |
| `crdt_pnsum`         | `20B (header) + N * 4B (per-node)`, plus the `numeric` values  | `4 + 2 * N`                      |

The `numeric` variants have no exact formula, because both the header and the per-node parts include variable-length `numeric` values.

> **Note**
>
> Only nodes that modified the value count toward `N`, so the size doesn't grow with the cluster if only one node writes the value. A node counts even if its updates weren't concurrent with updates on other nodes. Removing a node from the cluster doesn't reduce the size, because PGD can't compact the state.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
