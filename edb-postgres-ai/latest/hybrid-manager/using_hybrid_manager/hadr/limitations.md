---
title: Limitations of disaster recovery
description: Review what a Hybrid Manager disaster recovery doesn't restore, and the limitations of operator-driven recovery and of promoting a standby secondary.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/
lastModified: 2026-12-18T15:30:51-05:00
---

# Limitations of disaster recovery

Disaster recovery (DR) for Hybrid Manager (HM) has the limitations on this page. Issues that Jira tracks for a fix are on the [Known issues](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/known_issues/) page.

## What a recovery doesn't restore

- Query diagnostics and recommendations. HM excludes the data in the **Query Diagnostics** and **Recommendations** tabs of a cluster's view from backups, because it's transient. After the recovery, HM generates new data that reflects the current state of your Postgres clusters.

- Identity provider (IdP) settings. Configure your IdP on the recovered HM again.

- Postgres clusters. Restore each cluster from its backups in the HM console. In a multi-DC deployment, only the clusters that ran in the lost locations need this, and with a bucket for each location, you can't restore them into another location.

## Operator-driven recovery

### Bucket reuse

The recovered HM keeps using the bucket of the old one. Recovering into an environment with its own bucket isn't supported: the restored resources still point at the old bucket, and the backups of your Postgres clusters stay there.

For a single installation, recovering into an environment with a new bucket is supported. See the [manual procedure](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/).

### Records the operator doesn't recover

If the old installation was itself recovered manually with the Velero plugin at some point, the operator doesn't restore the records that manual recovery restored. They carry the `beacon.enterprisedb.com/velero-restore` label. They're the deleted clusters from before that recovery, kept so you could restore from their backups. Clusters you created or restored after it are recovered as usual. The manual restores in the recovery procedures leave these records out too.

To find them, run this while the installation is running, for example when you test your DR procedure:

```shell
kubectl get clusterwrappers.beacon.enterprisedb.com -n edb-system -l beacon.enterprisedb.com/velero-restore=true
```

After the recovery, these deleted clusters and their backups no longer show in HM. The backup files stay in the bucket.

The operator also skips backups imported with `edbctl backup import`. Run the import again after the recovery if you still need it.

### Recovery settings and retries

- You can't change `spec.recoveryFrom` after the installation starts, because it drives what the installation does. If a value is wrong, rebuild the environment.

- The Velero stages don't retry on their own. A Velero `Restore` keeps the result it was given, so once `RestoreLocations` or `RestorePGManagement` fails, it reports the same failure every minute, even after you fix the cause. You delete the failed `Restore` to retry the stage. See the procedure for a [single installation](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/operator_driven/) or for a [multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/).

## Promotion of a standby secondary

The limitations of operator-driven recovery and what a recovery doesn't restore apply to a promotion as well. For example, you restore the Postgres clusters of the lost location and your IdP settings yourself.

- No planned move of the HM primary. The preflight refuses to take over from a primary that still answers its peers, so a promotion recovers from a lost primary only. Moving the primary between healthy locations isn't supported. This includes moving the primary back to the old primary while the current primary runs.

- The operator doesn't probe whether the old primary is down. You confirm that it's down before you promote. The takeover relies on the mesh sweep, which detects a primary that still answers its peers.

- No shared portal name. HM serves its portal only under its own domain. After a promotion, point the HM console and edbctl at the new primary's portal domain, and the EDB Postgres AI agents that monitor databases outside HM at its beacon server host.

- No proxy that remaps the advertised address. Where the other locations can reach a location only through an ingress or proxy that you add in front of HM, such as an OpenShift Route, and that listens on a different host or port than the one the location advertises, they can't reach its roster, so they can't follow a promotion.

- One beacon port for every location. Every location must expose the beacon SPIRE port on the same port. Locations that expose it on different NodePorts, or that mix NodePorts and load balancers, can't follow a promotion, because each location's beacon agent dials the new primary on its own port.

- No restore into another location with a bucket for each location. With pairing tokens, the Postgres clusters that ran only in a lost location can't be restored into the new primary or into any other surviving location. Their backups stay in the lost location's bucket. See [Restoring a Postgres cluster into a different location](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/pairing-tokens/#restoring-a-postgres-cluster-into-a-different-location).

- Limits of the ownership record. A standby secondary that reuses the old primary's portal domain can't fence the old primary. On object storage without conditional writes, two standbys promoted at once can both win. On a replica of the old primary's bucket, the claim never reaches the bucket the old primary reads.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
