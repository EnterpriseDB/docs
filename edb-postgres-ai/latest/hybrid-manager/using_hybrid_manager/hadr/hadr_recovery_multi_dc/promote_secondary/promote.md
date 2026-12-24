---
title: Promoting a standby secondary to primary
description: Promote a standby secondary to primary with edbctl multi-dc promote after the primary location is lost, monitor the takeover, validate it, and recover the Postgres clusters that ran in the lost location.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/promote/
lastModified: 2026-12-18T15:30:52-05:00
---

# Promoting a standby secondary to primary

When the location that runs the primary Hybrid Manager (HM) is lost, `edbctl multi-dc promote` turns a surviving standby secondary into the primary. The HM operator then recovers the old primary's control plane from its object storage.

## Before you start

Make yourself familiar with:

- [Promoting a standby secondary after the primary is lost](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/)
- [Prepare a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/prepare_standby/), which you do while the primary is healthy
- [HM operator recovery reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/)

> **Warning**
>
> You must constantly test and update your organization's DR procedure for it to remain valid. Rehearse a promotion in a test deployment before you need it.

## Prerequisites

- A standby prepared as described in [Prepare a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/prepare_standby/): operator 2.4.0 or later and trust with every location.

- The values about the old primary that you recorded: `FROM_FOLDER`, `FROM_SECRET` and, for a `primary-only` promotion, `FROM_LOCATION_ID`.

- edbctl 1.12 or later, which includes the `multi-dc` commands, and a `kubectl` context that points at the standby. See [edbctl multi-dc](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_multi_dc/) for every command and flag.

## Choosing the mode

What you lost decides the `--mode` of the promotion, and the mode decides how much you recover afterwards:

| What was lost                                                                                    | Mode                        | What you recover afterwards                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The primary location only. Every other location survives and keeps running its Postgres clusters | `primary-only`, the default | The control plane, and the Postgres clusters that ran in the lost location. The surviving locations keep streaming, so the new primary takes back their running Postgres clusters without a restart or a restore |
| The primary location and every other location. Only the standby survives                         | `full`                      | The control plane, and the Postgres clusters that ran in every lost location. The restored locations come back with streaming disabled, because they're lost                                                     |

> **Important**
>
> With a bucket for each location, as with pairing tokens, you can't restore the Postgres clusters of a lost location into another location, including the new primary. HM restores a cluster only into a location that uses the same bucket as its backups, and refuses the restore otherwise. The backups stay in the lost location's bucket. A cluster with a replica or a data group in a surviving location is still available there and doesn't need a restore. See [Restoring a Postgres cluster into a different location](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/pairing-tokens/#restoring-a-postgres-cluster-into-a-different-location).

The standby's own location always keeps streaming.

If you lost some of the other locations too, but not all of them, use `full`. Every restored location except the standby's comes back with streaming disabled, so re-enable streaming on each location that survived:

```bash
edbctl disaster-recovery set-location-streaming --id managed-<beacon-location-id> --enable
```

Until you do, the clusters in that location keep running, but no HM manages them, so do it soon after the promotion. The command needs organization-level permission. See [`mode`](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/#mode).

## 1. Confirming that the primary is down

The promotion doesn't check whether the old primary is down. It refuses to go on only when the old primary still answers the other locations.

Before you promote, make sure that the old primary is down and stays down. If it comes back, it fences itself, as described in [When the old primary comes back](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/old_primary_returns/), but whatever it did after its last backup isn't part of the new primary.

For a failover drill, take the primary out by scaling both its operator and its federation mesh to 0:

```bash
# on the primary
kubectl scale deployment -n edb-hcp-operator-system --replicas=0 \
  edb-hcp-operator-controller-manager edb-hcp-operator-federation-mesh
```

Scale both. If you scale only the operator, the primary still answers the other locations, and the promotion stalls. After the promotion, scale the operator back up, which also brings the federation mesh back. The old primary then fences itself. The fence doesn't wait for the mesh.

> **Note**
>
> A drill that keeps the primary in service can't use a promotion: it claims the old primary's backup folder and fences the old primary. Rehearse with an operator-driven recovery with [`claim: false`](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/#claim) instead.

## 2. Running a dry run

`edbctl multi-dc promote` acts on the HM that your current `kubectl` context points at, so check the context first:

```bash
kubectl config current-context    # the standby
```

With `--dry-run`, the command validates the promotion and changes nothing. Without `--mode`, it validates a `primary-only` promotion. Choose the tab for the [mode](#choosing-the-mode) you need:

### primary-only (default)

Recovers the primary location. The command needs the ID of the location you lost:

```bash
edbctl multi-dc promote \
  --from-folder ${FROM_FOLDER} \
  --from-location-id ${FROM_LOCATION_ID} \
  --from-object-store-secret ${FROM_SECRET} \
  --dry-run
```

### full

Recovers the primary location and all the other locations. `--from-location-id` is optional, and names the parked Secrets:

```bash
edbctl multi-dc promote \
  --mode full \
  --from-folder ${FROM_FOLDER} \
  --from-object-store-secret ${FROM_SECRET} \
  --dry-run
```

The command runs its checks before it changes anything, and reports every failure together. For example, it refuses to promote an HM that isn't a secondary, when another takeover is already recorded, when the folder or location you gave is the standby's own, when the Secret doesn't exist, or when the standby is still applying a change. The dry run doesn't compare the scenarios with the old primary's or test the bucket credentials. The operator runs those checks only in a real takeover. `--force` can't skip these checks. It turns only two other checks into warnings: the standby is superseded, or its trust with another location is missing or unverifiable.

## 3. Promoting the standby secondary

Run the same command without `--dry-run`, and confirm at the prompt. The command returns as soon as the operator accepts the promotion, so an exit status of 0 doesn't mean that the takeover has finished. Don't run `promote` again.

Until the takeover completes, you can't change the standby's scenarios.

## 4. Monitoring the takeover

Check the state of the takeover:

```bash
edbctl multi-dc status
kubectl get hcp edbpgai -o jsonpath='{.status.recovery.phase}/{.status.recovery.stage}: {.status.recovery.message}{"\n"}'
```

`edbctl multi-dc status` exits with 2 while the takeover runs, 0 once it has completed, and 1 when it needs a person. A takeover that the operator keeps retrying after a failed check counts as running, for example when the old primary still claims the primary role. Read the `State` line, and set a time limit on any script that polls.

For what happens in each stage, see [Stages of a promotion](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/#stages-of-a-promotion). A failed takeover and the Velero stages behave as described in [Monitor the recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/#5-monitor-the-recovery).

### The point of no return

Until the `RemoveInternalDatabases` stage records a database, you can undo the promotion with `edbctl multi-dc demote` on the standby. The claim on the old primary's backup folder stays, so the old primary stays fenced, and the deployment has no primary until a location is promoted again.

After that stage records a database, the takeover only goes forward. Demoting is refused, and the way out of a problem is to fix its cause and let the takeover complete.

### What the surviving locations do

The surviving locations need no action. Once their primary has been unreachable for 5 minutes, each one detects the new primary and connects its HM-internal beacon agent to it, so the new primary manages the Postgres clusters that run there again. Those clusters keep running throughout.

## 5. Validating the promotion

Confirm that the takeover completed:

```bash
edbctl multi-dc status
# State: completed, Primary: this location, Pairing: complete
```

Confirm that every surviving location follows the new primary. Each one has to answer and name the new primary's portal domain as its primary:

```bash
kubectl get hcp edbpgai \
  -o jsonpath='{range .status.federationMeshSweep.peers[*]}{.domain} answered={.answered} primary={.primaryDomain} epoch={.epoch}{"\n"}{end}'
```

List the locations. The Streaming column shows `Disabled` for each lost location, and the surviving locations show recent heartbeats:

```bash
edbctl location list
```

After a promotion, edbctl needs an access key from the old primary. The promotion restores the old primary's users and access keys, so a key that you created on the standby stops working and returns a 401 error.

The `Location` of each lost location also needs the status that the backup recorded for it. Without it, HM can't restore that location's Postgres clusters into another location. `<lost-location>` is the name of the lost location's `Location` resource: `managed-` followed by its `beacon_location_id`. For the old primary, that's `managed-` followed by `FROM_LOCATION_ID`. The capabilities are set, and the location reads as unresponsive:

```bash
kubectl get location <lost-location> -n edb-system \
  -o jsonpath='{.status.capabilities}' | head -c 20; echo   # not empty
kubectl get location <lost-location> -n edb-system \
  -o jsonpath='{.status.conditions[?(@.type=="LocationUnresponsive")].status}{"\n"}'   # True, or empty for a minute or two after the takeover
```

If the status is empty, see [The status of the lost location is empty](#the-status-of-the-lost-location-is-empty).

## 6. Removing the Postgres clusters, replicas and groups that ran in the lost location

A promotion recovers the control plane. The Postgres clusters that ran in the lost location are still unmanaged, and you recover them from the HM console on the new primary, as described in [Restoring clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/restore-clusters/).

Before you restore them, clear what HM still holds about each cluster, replica and group of the lost location. Then you can restore the cluster from its backups or rebuild it in a surviving location.

If the lost location was cut off rather than destroyed, as in a network partition or a drill, its clusters can still be running, and no HM manages them. Drop the lost location's PGD nodes before you add a PGD data group.

> **Warning**
>
> If the lost location can come back, restore a copy of a cluster from its backups into another location that uses the same object storage bucket. Then decide what to do with the original.
>
> If you delete the original on the new primary, the delete never reaches the lost location. When that location rejoins, the original keeps running there as a plain cluster that still carries an HM finalizer, and no HM manages it.
>
> If you keep the original, it comes back under management next to the copy when the location rejoins and streaming is re-enabled. Delete the one that you don't keep.

Check every running Postgres cluster. What you can recover depends on each cluster's topology, specifically whether it had replicas or data groups in a surviving location.

> **Important**
>
> Before you remove anything, check streaming across all locations. Repairing a cluster in place, such as with a forced failover or by dropping a lost group, needs every surviving location to be streaming. If a location that was never lost has streaming disabled, re-enable it first.

### A cluster that ran only in lost locations

If all of a cluster's replicas or groups ran in lost locations, nothing of it survives. Delete the cluster in the HM console. You restore it from its most recent backup afterwards, so changes made after that backup are lost.

### A cluster with replicas in a lost location

1. Delete every replica in the lost location that isn't the primary.

2. If the primary was in the lost location, promote a surviving replica with a forced failover:

   ```shell
   edbctl cluster switchover-primary --id <cluster-id> --replica-id <replica-id> --force
   ```

   A forced failover doesn't wait for the former primary, so any changes it hadn't yet replicated are lost. Once the new primary is healthy, delete the former primary.

The cluster keeps running with its surviving replicas. You create replacement replicas once a healthy location is available.

### A cluster with groups in a lost location

If only the witness group survives, the cluster can't be recovered in place. Delete the whole cluster. You restore it from its most recent backup afterwards, so changes made after that backup are lost.

If at least one data group survives:

1. Delete the groups that ran in the lost location, noting their names. In the HM console, use the **Delete** action of each lost data group. The console doesn't let you edit a cluster while any of its locations has streaming disabled, and it can't delete a witness group. To remove a lost witness group, or to remove groups with the CLI, run `edbctl cluster edit` and list only the surviving groups.

2. Connect to each node of every surviving group, including the witness group. After `edbctl cluster edit` removes a group, the remaining group's nodes can still list the removed group's nodes as active. The cluster then stays unhealthy and HM refuses to add a group. For each deleted group, drop each of its nodes with `bdr.drop_node`, then drop the group itself with `bdr.drop_node_group`. A data group usually has three nodes, and a witness group one:

   ```sql
   SELECT bdr.drop_node(node_name := '<node-name>', force := true);
   SELECT bdr.drop_node_group(node_group_name := '<group-name>');
   ```

   `bdr.drop_node_group` can fail with either of these errors. If it does, run it again:

   ```text
   ERROR:  drop of node group <group-name> failed with: could not establish consensus leader (08007)
   ERROR:  drop of node group <group-name> failed with: node group "<group-name>" to drop must not have any unparted nodes
   ```

   If it fails with `ERROR:  drop of node group <group-name> failed with: node group <group-name> not found`, the group is already gone, and you can move on. Distributed high availability clusters (powered by EDB Postgres® AI Distributed) can run some of these commands themselves, so run each command on each node anyway.

   For example, if data group `p-a690el3cg2-a` and witness group `p-a690el3cg2-c` were both lost, run the following on each node of the surviving data group `p-a690el3cg2-b`:

   ```sql
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-1', force := true);
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-2', force := true);
   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-a-3', force := true);
   SELECT bdr.drop_node_group(node_group_name := 'p-a690el3cg2-a');

   SELECT bdr.drop_node(node_name := 'p-a690el3cg2-c-1', force := true);
   SELECT bdr.drop_node_group(node_group_name := 'p-a690el3cg2-c');
   ```

The cluster keeps running on its surviving groups. You create replacement groups once a healthy location is available.

## 7. Rebuilding the Postgres clusters, replicas and groups you removed

Rebuild the topology you lost, in a surviving location or in a replacement location:

- With shared object storage, restore each cluster you deleted from its most recent backup. See [Restoring clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/restore-clusters/).
- Create new replicas for the clusters whose replicas you removed.
- Create new data groups for the clusters whose groups you removed. See [Creating data groups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/).

Then configure your identity provider (IdP) on the new primary again. The promotion doesn't restore IdP settings.

## 8. Pointing the clients at the new primary

The surviving locations switch on their own. Everything else holds the address of the old primary, and stops working until you point it at the new primary:

- Users of the HM console, who open the new primary's portal domain.
- edbctl users, who point their credentials at the new primary's portal domain, with an access key from the old primary.
- The EDB Postgres AI agents that monitor databases outside HM, such as [self-managed deployments](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/) and [standalone Kubernetes clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/monitoring_ext_k8s_clusters/). The agents don't use the portal domain. Give each agent the new primary's beacon server host, which is the `upm-beacon.server_host` value you set at install, on port 9443. If the new primary exposes HM through NodePorts, give the NodePort as well.

## Troubleshooting

### The promotion is refused for missing scenarios

The preflight refuses a standby that doesn't run every scenario the old primary ran. Demote the standby. Then either add the missing scenarios and their install secrets, wait for the standby to deploy them, and promote again, or promote again with `--allow-missing-scenarios` to take over without them. A scenario that the standby lacks is then not running after the promotion.

The old primary's data comes back either way, and so do the install secrets of every scenario.

### The standby is still applying a change

The command is refused with `this Hybrid Manager is not fully deployed`, followed by the phase of the deployment. A change to the standby, such as an installation, an upgrade or a scenario change, hasn't finished. `--force` can't skip this check. Wait until the standby finishes its deployment, and run the command again.

### A topology conflict

Two locations that both claim the primary role are a conflict. A conflict comes from one of these:

- You promoted while the old primary still runs and answers the other locations. The takeover is held at its preflight, before anything is claimed or fenced.

- A location's role was changed to primary manually, without a promotion.

- Two promotions ran at once on object storage without conditional writes.

Only the last two leave two locations acting as the primary. A conflict shows as:

- `FederationTopologyConflict` is `True`, with the reason `DuplicateEpochClaim`.
- `Primary: conflict (epoch <n> claimed by ...)` in the output of `edbctl multi-dc status`.

No fence action runs, and `promote` refuses, even with `--force`. A conflict clears on its own once the other locations find no tie, or once a claimant stops claiming the primary role:

- If the old primary is alive, undo the promotion with `edbctl multi-dc demote` on the standby, before the point of no return. The standby stops claiming, and the conflict clears.

- If the old primary answered after the promotion and was then shut down, the other locations can't confirm that it stopped claiming the primary role, so the conflict stays. Make sure the old primary is down, then demote the standby and promote it again.

- If a role was changed manually, put it back to `secondary`.

### The takeover fails at the claim

Of two standbys promoted at once, the one that loses the claim fails at the `Claim` stage, names the winner, and keeps failing. `edbctl multi-dc status` reports it as failed. Demote it.

A takeover with a Secret that has read access only fails at the `Claim` stage with the message `cannot claim the takeover of` the folder. The Secret that `--from-object-store-secret` names needs write access to the old primary's bucket. A failed takeover retries every minute from the stage that failed, so once you fix the access of that Secret, the next retry claims the folder, and you don't need to demote and promote again. To use a different Secret, demote the standby and promote it again with the new name.

### The status of the lost location is empty

If the lost location's `Location` has no status, HM refuses to restore that location's Postgres clusters elsewhere with the message `cannot verify the source and target locations resolve to the same object storage bucket`. Velero leaves the status empty when the `Location` already existed on the standby, or when Velero failed to write it. Copy the status back from the backup that the takeover restored:

```bash
backup=$(kubectl get hcp edbpgai -o jsonpath='{.status.recovery.sourceBackup}')
velero backup download "${backup}" -n velero    # writes ${backup}-data.tar.gz
file=resources/locations.beacon.enterprisedb.com/namespaces/edb-system/<lost-location>.json
tar -xzf "${backup}-data.tar.gz" "${file}"
jq '{status: .status}' "${file}" > status.json
kubectl patch location <lost-location> -n edb-system --subresource=status \
  --type=merge --patch-file status.json
```

### Adding a PGD data group hangs

If you add a PGD data group while the lost location's PGD nodes are still members of their groups, adding it hangs at `Waiting for physical join`, because the lost location never receives the new group's services. Drop the lost location's PGD nodes first, as described in [Removing the Postgres clusters, replicas and groups that ran in the lost location](#6-removing-the-postgres-clusters-replicas-and-groups-that-ran-in-the-lost-location).

### A restore is refused because the buckets differ

HM refuses a restore with `cannot restore into a different Location whose object storage bucket differs from the source cluster's`. HM restores a cluster only into a location whose object storage secret describes the same bucket as the cluster's backups: the same provider, bucket name and region. With a bucket for each location, the restore is always refused. With shared object storage, make the object storage secret of every location describe the bucket the same way, including its region. On GCP, `location_id` is the region of the bucket, not of the location.

### A client still points at the old primary

A client that points at the old primary's portal, where the portal still answers, gets an error that doesn't say the address is wrong. edbctl returns `503 ... "message":"API Error" ... "Raw response: no healthy upstream"`. Point the client at the new primary's portal domain.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
