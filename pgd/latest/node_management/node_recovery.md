---
title: Node restart and down node recovery
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/node_management/node_recovery/
lastModified: 2026-12-10T22:04:34Z
---

# Node restart and down node recovery

PGD is designed to recover from node restart or node disconnection.
The disconnected node rejoins the group by reconnecting
to each peer node and then replicating any missing data from that node.

When a node starts up, each connection begins showing up in [`bdr.node_slots`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/catalogs-visible/#bdrnode_slots) with
`bdr.node_slots.state = catchup` and begins replicating missing data.
Catching up continues for a period of time that depends on the
amount of missing data from each peer node and will likely increase
over time, depending on the server workload.

If the amount of write activity on each node isn't uniform, the catchup period
from nodes with more data can take significantly longer than other nodes.
Eventually, the slot state changes to `bdr.node_slots.state = streaming`.

Nodes that are offline for longer periods, such as hours or days,
can begin to cause resource issues for various reasons. Don't plan
on extended outages without understanding the following issues.

Each node retains change information (using one
[replication slot](https://www.postgresql.org/docs/current/logicaldecoding-explanation.html)
for each peer node) so it can later replay changes to a temporarily unreachable node.
If a peer node remains offline indefinitely, this accumulated change information
eventually causes the node to run out of storage space for PostgreSQL
transaction logs (_WAL_ in `pg_wal`), and likely causes the database server
to shut down with an error similar to this:

```
PANIC: could not write to file "pg_wal/xlogtemp.559": No space left on device
```

Or, it might report other out-of-disk related symptoms.

In addition, slots for offline nodes also hold back the catalog xmin, preventing
vacuuming of catalog tables.

On EDB Postgres Extended Server and EDB Postgres Advanced Server, offline nodes
also hold back freezing of data to prevent losing conflict-resolution data. See [Conflict detection](https://www.enterprisedb.com/docs/pgd/latest/conflict-management/conflict-detection/) for details.

Administrators must monitor for node outages (see [Monitoring](https://www.enterprisedb.com/docs/pgd/latest/lifecycle/monitoring/))
and make sure nodes have enough free disk space. If the workload is
predictable, you might be able to calculate how much space is used over time,
allowing a prediction of the maximum time a node can be down before critical
issues arise.

Don't manually remove replication slots created by PGD. If you do, the cluster
becomes damaged and the node that was using the
slot must be parted from the cluster, as described in [Replication slots created by PGD](https://www.enterprisedb.com/docs/pgd/latest/node_management/replication_slots/).

While a node is offline, the other nodes might not yet have received
the same set of data from the offline node, so this might appear as a slight
divergence across nodes. The parting process corrects this imbalance across nodes.

During a phase of parting called part catchup, a node is selected that is
furthest ahead from all other nodes with respect to the offline node. If other
nodes are not equally caught up with respect to this furthest node, a sync is
started with the furthest-ahead node as source, offline node as origin and each
of the nodes that are not equally caught up as targets. A sync is essentially a
subscription on the target node to the source node (furthest ahead node), which
forwards changes from the offline node (origin) to the target node.

Depending on how far behind other nodes are, this sync may take some time during
parting. Once the sync is complete and all nodes equally caught up, parting
moves on to part the node. Without this sync, if a forced part is done,
the state of the cluster may not be consistent. This means data can diverge.
The automatic sync feature ensures that when a node goes offline, this is
detected and all nodes are equally caught up with respect to this offline node
by a sync process. This ensures that we do not have to wait until node parting to
ensure data consistency.

When a node is down for an extended period or lost permanently, the recommended strategy is to part the failing node and rejoin a new one in its place. The new node can use the same name as the original.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
