---
title: Preparing a standby secondary for a promotion in a multi-DC deployment
description: Prepare a standby secondary to take over as primary. Install it, check its trust with every location, and record the values that a promotion needs while the primary is healthy.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/prepare_standby/
lastModified: 2026-12-18T15:30:49-05:00
---

# Preparing a standby secondary for a promotion in a multi-DC deployment

A standby secondary is a cold standby: it runs as a secondary in the multi-DC deployment, but it holds no copy of the primary's control plane and doesn't take over on its own. When the primary is lost, you promote it manually with `edbctl multi-dc promote`, and it restores the old primary's control plane from the backups in object storage.

To be able to promote a standby secondary in a disaster, prepare it while the primary is healthy. A promotion installs nothing and establishes no trust. It only reads the old primary's backups and writes its claim to the old primary's backup folder. So before the disaster, install a standby with the primary's scenarios and join it to the deployment, or turn a data-only secondary into one by adding the primary's scenarios and enabling its HM console (`upm-ui`), which a data-only secondary has disabled. See [Components for secondary locations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/#components-for-secondary-locations). Then give it read and write access to the old primary's object storage.

## Before you start

Make yourself familiar with:

- [Promoting a standby secondary after the primary is lost](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/)
- [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/)
- [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/)

## Prerequisites

- HM operator 2.4.0 or later on every location, including the old primary, which needs it to fence itself if it comes back. See the [operator compatibility matrix](https://www.enterprisedb.com/docs/hm-operator/latest/compatibility_matrix/).

- The same beacon SPIRE port on every location, 9445/TCP by default. A location's beacon agent dials the primary on its own port, so a custom NodePort or a remapped ingress must use the same port everywhere. Set it when you install each location. See the [network prerequisites](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/#architecture-prerequisites).

- The same HM version on the standby as on the old primary. A promotion restores a version, it doesn't upgrade one.

- Both kinds of backup in the old primary's backup folder: the Velero backups of the Kubernetes state, and the internal database backups.

- Read and write access from the standby to the old primary's object storage, because the takeover reads the backup folder and writes its claim there. With a shared bucket, every location already uses it. With a bucket for each location, the old primary's bucket must survive the loss of its location. Even then, HM can't restore the Postgres clusters that ran only in the old primary's location into the standby or into any other location, because a restore needs the same bucket as the backups. If you need to restore them after a promotion, use shared object storage, or give each of those clusters a replica or a data group in another location. If you reach object storage through workload identity, the standby's identity needs access to the old primary's bucket as well as its own. See [Object storage across locations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/#object-storage-across-locations).

- With a shared bucket, an object storage secret that describes the bucket the same way on every location, including its region. On GCP, for example, `location_id` is the region of the bucket, not of the location. HM compares the provider, the bucket name and the region to decide whether two locations share a bucket. If they differ, restoring a cluster of a lost location into another location fails with `cannot restore into a different Location whose object storage bucket differs from the source cluster's`.

- Object storage with conditional writes. The claim is a conditional write, which lets exactly one of two standbys promoted at once win. Without them, both can win. On S3, the standby's identity also needs `s3:ListBucket` on the old primary's bucket. Without it, a missing record reads as access denied, and the first takeover is refused.

- A portal domain of the standby's own. A standby that reuses the old primary's portal domain can't fence the old primary when it comes back.

## 1. Installing the standby secondary and joining it

Install the standby with the `secondary` role, and join it to the primary either through the shared bucket or with a pairing token:

- With a shared bucket, as described in [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/).

- With a pairing token, run `edbctl multi-dc create-token` on the primary and `edbctl multi-dc join` on the standby, as described in [Linking locations with pairing tokens](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/pairing-tokens/).

Install the standby with the primary's scenarios, keep the HM console on it, and give its location the same capacity as the primary's, because after a promotion it runs the full control plane. See [Components for secondary locations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/#components-for-secondary-locations). The operator's preflight refuses a standby that doesn't run every scenario the old primary ran, but it runs only in a real takeover, and no command checks a standby beforehand. Compare the scenarios of the standby with the primary's yourself.

> **Important**
>
> A promotion replaces the standby's internal databases and control plane state with the old primary's. Anything held only in the standby's own internal databases doesn't survive it. The Postgres clusters that run in the standby's location are managed by the primary, so they come back with the primary's Postgres management resources.

## 2. Checking the trust with every location

The standby gets this trust when you join it to the multi-DC deployment. To check that the trust is complete, run this on the standby:

```bash
edbctl multi-dc status
```

The `Pairing` line has to read `complete`, which means the standby holds trust with every other location:

- `incomplete` means trust is missing with a location, and the output names that location.

- `unverifiable` means the standby hasn't received the location list yet, or the list doesn't name the standby yet.

A promotion refuses an `incomplete` or `unverifiable` pairing unless you force it.

## 3. Recording the values that a promotion needs

A promotion needs three values about the old primary. Store them where you can reach them after a disaster, such as your DR runbook or your configuration management, and not only on the primary or in a shell session. The old primary isn't there to read them from.

On the primary, read the backup folder and the location ID:

```bash
kubectl get hcp edbpgai -o jsonpath='{.spec.globalParameters.internal_backup_folder}{"\n"}'
kubectl get hcp edbpgai -o jsonpath='{.spec.componentsParameters.upm-beacon.beacon_location_id}{"\n"}'
```

The three values are:

- `FROM_FOLDER` is the folder of the old primary's backups. If you lose it, find it again in the bucket: the `hm-metadata.json` file of each folder names the portal domain of the HM that wrote it.

- `FROM_LOCATION_ID` is the `beacon_location_id` itself, such as `gke-1109133232-main`, not the name of its `Location` resource, such as `managed-gke-1109133232-main`. A promotion with `--mode primary-only` needs it, and nothing in the bucket records it. With `--mode full`, it's optional and names the parked Secrets.

- `FROM_SECRET` is a Secret on the standby that describes the old primary's object storage, in the same shape as `edb-object-storage`. The takeover reads the old primary's folder through it and writes its claim there, so the Secret needs write access as well as read access. Record its namespace and name, as `<namespace>/<name>`.

  - With a shared bucket, the standby's own `edb-object-storage` secret already reads and writes it, so `edb-system/edb-object-storage` works.

  - With a bucket for each location, create a Secret on the standby with the credentials for the primary's bucket. `edbctl hybrid-manager create-object-store` always names the secret `edb-object-storage`, so it can't create this one. Use the manifest for your provider from [Creating the secret](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/object_storage/#creating-the-secret), with the same keys, and change only `metadata.name`, such as `old-primary-store`, to record `edb-system/old-primary-store`. The requirement in those manifests to keep the name `edb-object-storage` applies to the secret that HM uses for its own storage, not to this one. Don't name this one `edb-object-storage`: the storage location operator finds both secrets and conflicts.

When you promote, you set the values as environment variables in the shell where you run the promotion:

```bash
export FROM_FOLDER=<the primary's internal_backup_folder>
export FROM_LOCATION_ID=<the primary's beacon_location_id>
export FROM_SECRET=<namespace/name of a Secret on the standby that reads and writes the primary's bucket>
```

## 4. Understanding the recovery point

A promotion restores two kinds of state, and each one has its own recovery point:

| State                                                                                                                       | Recovered up to                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Internal databases                                                                                                          | Their last archived WAL, so near-continuously                                                                                                                                                                                                              |
| Postgres management resources: the `Location` resources, and what HM records about your Postgres clusters and their backups | The newest completed full Velero backup of the Kubernetes state. See the [default backup schedules](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/#default-backup-configuration) |

The takeover restores these resources from that one backup, so a management change made after it isn't in it. In the surviving locations, where the clusters keep running, a cluster deleted since then comes back, a cluster created since then keeps running without being managed, and a scaling change since then is reversed.

If that matters to you, take backups of the Kubernetes state more often than the defaults, or take a Velero backup after each management change. See [Changing the default backup schedule](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/#changing-the-default-backup-schedule).

## 5. Listing what you point at the new primary after a promotion

The new primary serves HM under its own portal domain, and HM has no shared name to repoint. The surviving locations switch on their own, with no DNS change or reconfiguration.

Everything else holds the address of the old primary, and stops working until you point it at the new primary:

- Users of the HM console, who open the new primary's portal domain.
- edbctl users, who point their credentials at the new primary's portal domain, with an access key from the old primary.
- The EDB Postgres AI agents that monitor databases outside HM, such as [self-managed deployments](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/) and [standalone Kubernetes clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/monitoring_ext_k8s_clusters/). The agents don't use the portal domain. Give each agent the new primary's beacon server host, which is the `upm-beacon.server_host` value you set at install, on port 9443. If the new primary exposes HM through NodePorts, give the NodePort as well.

Store the portal domain of every standby secondary, and the list of these clients, with the values that a promotion needs.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
