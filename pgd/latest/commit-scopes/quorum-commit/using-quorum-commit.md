---
title: Using Quorum Commit
description: How to create and use a Quorum Commit scope, including syntax, topology-specific configurations, commit decision options, timeout guidance, and application patterns.
product: EDB Postgres Distributed (PGD)
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/using-quorum-commit/
lastModified: 2026-11-26T14:59:50Z
---

# Using Quorum Commit

Quorum Commit scopes are created with `bdr.create_commit_scope` and configured for your topology and routing mode. Once created, a scope can be applied as the default for a node group or set per session or per transaction.

> **Note**
>
> All nodes in the cluster must be running PGD 6.4.0 or later, including during a rolling upgrade.

## Creating a commit scope

The Quorum Commit syntax is:

```sql
SELECT bdr.create_commit_scope(
    commit_scope_name := '<scope_name>',
    origin_node_group := '<node_group>',
    rule := '<commit_scope_group> [ ON { durable | visible } ] QUORUM COMMIT
        [ ( commit_decision = { group | raft } ) ]
        ABORT ON ( timeout = <value> )',
    wait_for_ready := true
);
```

The `rule` parameter accepts the following options:

- **`<commit_scope_group>`:** Defines which nodes must confirm the transaction before it commits. Supported values are `ALL`, `MAJORITY ORIGIN GROUP`, `MAJORITY CLUSTER`, `MAJORITY CLUSTER WITH LEADER`, `MAJORITY FOR EACH GROUP (subgroup1, subgroup2, ...)`, or `MAJORITY FOR EACH GROUP IN CLUSTER`. `MAJORITY FOR EACH GROUP` always requires each group's write leader in the votes, so `WITH LEADER` is implied and can be left out. For details on commit scope groups, see [Commit scope groups](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/origin_groups/).

  `MAJORITY (g1, g2)` with an explicit group list, `ANY n`, and `NOT` aren't supported. To confirm on a list of groups, use `MAJORITY FOR EACH GROUP (g1, g2)` instead.

- **`commit_decision`:** Optional. Controls how the commit decision is reached, and affects how [automatic reconciliation](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/how-quorum-commit-works/#automatic-reconciliation) behaves after a node failure.
  - `group` (default): The origin node decides to commit once it receives the required confirmations from the commit scope group.
  - `raft`: The commit decision goes through PGD's built-in Raft consensus. Slower than `group`, but required for certain multi-group topologies.

- **`ON { durable | visible }`:** Optional. Sets the confirmation level, which is the point at which a remote node confirms it has processed the transaction.

  - `durable`: Each peer acknowledges the prepare after applying and flushing it.
  - `visible` (default): Each peer acknowledges the prepare after applying it. The transaction becomes visible on the origin once a quorum of peers applies the commit. Peers don't wait for a flush.

- **`ABORT ON ( timeout = <value> )`:** Mandatory. Sets how long to wait for quorum before aborting. If consensus isn't reached within this period, the transaction is aborted and rolled back on all nodes and won't be resubmitted when the network recovers. Set `<value>` to an interval, for example `10s`. For guidance on choosing a value, see [Choosing a timeout](#choosing-a-timeout).

## Configuring by topology

The right Quorum Commit configuration depends on your cluster topology and routing mode.

### Single-location cluster (3 data nodes)

A cluster with three data nodes in a single subgroup, with routing enabled at the subgroup level. This topology tolerates the failure of one node at a time. We recommend `MAJORITY ORIGIN GROUP`, which requires a majority (two of three) nodes to confirm before the transaction commits. One node can fail without blocking writes.

```sql
SELECT bdr.create_commit_scope(
    commit_scope_name := 'example_scope',
    origin_node_group := 'top_group',
    rule := 'MAJORITY ORIGIN GROUP QUORUM COMMIT ABORT ON (timeout = 6s)',
    wait_for_ready := true
);
```

### Two-region cluster (3+3 data nodes)

A cluster with two subgroups of three data nodes each. The cluster tolerates the failure of up to two nodes, one per region.

With local routing enabled, `MAJORITY FOR EACH GROUP IN CLUSTER` requires a majority within each subgroup, including that subgroup's write leader, to confirm. A network partition between regions causes transactions to wait up to the configured timeout before aborting. When the partition heals, writes resume automatically. Durability is guaranteed in both regions before the transaction commits, not only in the origin region.

```sql
SELECT bdr.create_commit_scope(
    commit_scope_name := 'example_scope',
    origin_node_group := 'top_group',
    rule := 'MAJORITY FOR EACH GROUP IN CLUSTER QUORUM COMMIT ABORT ON (timeout = 6s)',
    wait_for_ready := true
);
```

With global routing enabled, `MAJORITY CLUSTER WITH LEADER` requires a majority across the entire cluster, including the write leader, to confirm before the transaction commits.

```sql
SELECT bdr.create_commit_scope(
    commit_scope_name := 'example_scope',
    origin_node_group := 'top_group',
    rule := 'MAJORITY CLUSTER WITH LEADER QUORUM COMMIT ABORT ON (timeout = 6s)',
    wait_for_ready := true
);
```

### Three-region cluster (3+3+3 data nodes)

A cluster with three subgroups of three data nodes each.

With global routing, `MAJORITY CLUSTER WITH LEADER` requires a majority of all nine nodes, including the write leader, to confirm. This topology tolerates the failure of up to four nodes, including the loss of an entire region.

```sql
SELECT bdr.create_commit_scope(
    commit_scope_name := 'example_scope',
    origin_node_group := 'top_group',
    rule := 'MAJORITY CLUSTER WITH LEADER QUORUM COMMIT ABORT ON (timeout = 6s)',
    wait_for_ready := true
);
```

With local routing, `MAJORITY FOR EACH GROUP IN CLUSTER` requires a majority within each region, including that region's write leader, to confirm, making the transaction durable in all three regions before it's considered committed. This topology tolerates the failure of up to three nodes, one per region.

```sql
SELECT bdr.create_commit_scope(
    commit_scope_name := 'example_scope',
    origin_node_group := 'top_group',
    rule := 'MAJORITY FOR EACH GROUP IN CLUSTER QUORUM COMMIT ABORT ON (timeout = 6s)',
    wait_for_ready := true
);
```

> **Note**
>
> Only test failure scenarios that the cluster topology is designed to tolerate. For example, don't test the failure of two regions in a three-region cluster, or the failure of more than one node in a single-location cluster. PGD makes no guarantees for degraded clusters.

## Using Raft for the commit decision

Adding `commit_decision = raft` to any of the configurations above routes the commit decision through PGD's built-in Raft consensus rather than the origin node directly. After receiving the required confirmations, the transaction commits only after Raft confirms the decision across all nodes. The choice of `commit_decision` also affects how [automatic reconciliation](https://www.enterprisedb.com/docs/pgd/latest/commit-scopes/quorum-commit/how-quorum-commit-works/#automatic-reconciliation) works after a node failure. With `group`, the coordinator must query nodes and count confirmations to determine the outcome. With `raft`, Raft acts as the sole arbiter and the coordinator can resolve all unresolved transactions immediately, since any prior Raft decision takes precedence.

```sql
SELECT bdr.create_commit_scope(
    commit_scope_name := 'example_scope',
    origin_node_group := 'top_group',
    rule := 'MAJORITY ORIGIN GROUP QUORUM COMMIT (commit_decision = raft) ABORT ON (timeout = 6s)',
    wait_for_ready := true
);
```

## Choosing a timeout

The `ABORT ON (timeout = <value>)` clause is mandatory for Quorum Commit. If quorum isn't reached within the timeout, the transaction is aborted and rolled back on all nodes and won't be resubmitted when connectivity recovers.

When using local routing, set the timeout to be shorter than `bdr.raft_group_election_timeout` (default 3s). If a write leader is unresponsive for longer than the election timeout, a new write leader is elected. Timing out the transaction before that point avoids races between an in-flight transaction and the incoming write leader.

When using global routing, set the timeout to be shorter than `bdr.raft_global_election_timeout` (default 6s). If a node isn't heard from for the global election timeout, reconciliation of its transactions begins. Setting a timeout of 6s or less ensures a transaction is cleanly aborted before write leader reconciliation starts.

## Setting a default commit scope

A commit scope can be set as the default for a node group using `bdr.alter_node_group_option`. All transactions on nodes in that group then use the commit scope automatically, ensuring consistent protection across all workloads.

```sql
SELECT bdr.alter_node_group_option('sg1', 'default_commit_scope', 'majority_qc');
```

> **Important**
>
> Quorum Commit doesn't guarantee consistency when transactions using it execute concurrently on the same tables as transactions that don't. Setting a default commit scope on the node group ensures all transactions get the consistency benefit.

## Writing applications for Quorum Commit

Quorum Commit requires a fast track writer enabled on every subscription. Before using a Quorum Commit scope with any transaction, enable the [`enable_fast_track_writer`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/nodes-management-interfaces/#bdralter_node_group_option) option on the top-level group so the entire cluster has it enabled:

```sql
SELECT bdr.alter_node_group_option('topgroup', 'enable_fast_track_writer', 'true');
```

Quorum Commit also requires the [`route_writer_election_quorum`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/nodes-management-interfaces/#route_writer_election_quorum-notes) option on the node group. With the option off, PGD can elect a write leader that is missing transactions the Quorum Commit scope acknowledged. With the option on, the write leader election collects enough answers to include a node that holds every acknowledged transaction. The default is `off`, so enable it explicitly on the top-level group. Subgroups use the top-level group's value unless they set their own:

```sql
SELECT bdr.alter_node_group_option('topgroup', 'route_writer_election_quorum', 'true');
```

The option takes effect only once consensus protocol 6007 is set, which needs all nodes to run PGD 6.5.1 or later. During a rolling upgrade, Quorum Commit runs without the guarantee until then, so enable the option as soon as the upgrade completes.

With `route_writer_election_quorum` on, the group has no write leader while too few data nodes can answer, so a failover takes at least `route_writer_election_timeout`. The timeout also bounds the failover time of a Quorum Commit group. See [Understanding write leader failover](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/overview/#understanding-write-leader-failover) for how the election works.

Because Quorum Commit uses eager conflict resolution, applications encounter serialization errors more often than with asynchronous replication. Wrap transactions in a retry loop to handle serialization errors:

```sql
BEGIN;
SET LOCAL bdr.commit_scope = 'banking_scope';
-- ... application queries ...
COMMIT;
```

If `COMMIT` returns a serialization error, re-execute the transaction from `BEGIN`. The retry rate depends on the workload. Large transactions that modify many rows or overlap heavily with concurrent transactions retry more often.

Set the timeout below `bdr.raft_global_election_timeout` (default 6s) when using global routing, or below `bdr.raft_group_election_timeout` (default 3s) when using local routing. For more details, see [Choosing a timeout](#choosing-a-timeout).

To perform maintenance on a node in a cluster running Quorum Commit transactions, for example before taking it offline, transfer leadership away from the node without naming a specific replacement. Quorum Commit always routes writes through the best available write leader, and assigning a specific new leader can conflict with that selection. Use [`bdr.transfer_all_leaderships`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/functions/#bdrtransfer_all_leaderships) to drain all write and Raft leaderships from the node instead:

```sql
SELECT bdr.transfer_all_leaderships();
```

The CLI commands [`pgd group set-leader`](https://www.enterprisedb.com/docs/pgd/latest/reference/cli/command_ref/group/set-leader/) and [`pgd raft set-leader`](https://www.enterprisedb.com/docs/pgd/latest/reference/cli/command_ref/raft/set-leader/) require naming a specific replacement leader, so don't use them to move leadership away from a node running Quorum Commit.

## Compatibility

Quorum Commit is compatible with [Parallel Apply](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/parallelapply/). You don't need to disable Parallel Apply when using Quorum Commit.

From PGD 6.5, Quorum Commit is compatible with [transaction streaming](https://www.enterprisedb.com/docs/pgd/latest/advanced-functionality/transaction-streaming/) using any value of [`bdr.default_streaming_mode`](https://www.enterprisedb.com/docs/pgd/latest/reference/tables-views-functions/pgd-settings/#bdrdefault_streaming_mode) (`off`, `file`, `writer`, and `auto`). PGD detects Quorum Commit transactions at the origin and streams them to file regardless of the cluster's `default_streaming_mode` setting, so no special configuration is required.

During a rolling upgrade, keep `bdr.default_streaming_mode` set to `file` or `off` until every node is on PGD 6.5 or later. Nodes on earlier versions don't emit the hint Quorum Commit relies on, so PGD logs a warning at `create_commit_scope` time while any peer is on an earlier version.

## Limitations

See the Quorum Commit section of [Known issues and limitations](https://www.enterprisedb.com/docs/pgd/latest/overview/known_issues/#quorum-commit).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
