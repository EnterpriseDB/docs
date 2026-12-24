---
title: Promoting a standby secondary after the primary is lost
description: Recover a multi-DC Hybrid Manager deployment after losing the primary location by promoting a surviving standby secondary to primary with edbctl multi-dc promote, instead of installing a new control plane.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/
lastModified: 2026-12-18T15:30:47-05:00
---

# Promoting a standby secondary after the primary is lost

In a [multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/), one location runs the primary Hybrid Manager (HM) control plane, and every other location is either a data-only secondary or a standby secondary. A data-only secondary hosts Postgres clusters and can't take over as primary. A standby secondary, or standby, is installed with the full control plane so that you can promote it. When the primary location is lost, you can promote a surviving standby to primary instead of installing a new control plane.

The standby recovers the old primary's control plane from the object storage the old primary wrote to, and takes the old primary's place in the multi-DC topology. The surviving locations find the new primary and follow it on their own.

A promotion is an [operator-driven recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_operator/) that runs on an installed standby secondary instead of a new installation. It also takes the old primary's place in the topology, and replaces the standby's own internal databases with the recovered ones. How long it takes depends on how much control plane data it restores.

Promotion needs HM 1.5 or later. To recover a deployment on an earlier version, see [Lost control plane](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/).

## Choosing the procedure

| What happened                                                                                                                | What to do                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The primary location is lost, and a standby secondary survives along with other locations                                    | Promote the standby with `--mode primary-only`, the default. See [Promote a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/promote/) |
| Only one standby secondary survives. The primary location and every other location are lost                                  | Promote the standby with `--mode full`. See [Promote a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/promote/)                      |
| Every location is lost                                                                                                       | Recover into a new installation. See [Lost control plane](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/control_plane_operator_driven/)                                  |
| The primary is running and you want to move the HM primary to another healthy location, for example to evacuate its location | Not supported. See [Limitations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/#promotion-of-a-standby-secondary)                                                                   |

## What a promotion recovers

| What                                                                                                                       | Recovered by the promotion                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HM internal databases                                                                                                      | Yes, up to their last archived WAL                                                                                                                      |
| `Location` resources and the Postgres management resources: what HM records about your Postgres clusters and their backups | Yes, from the newest completed Velero backup of the Kubernetes state                                                                                    |
| Postgres clusters in the surviving locations                                                                               | They keep running throughout, and the new primary takes them back                                                                                       |
| Postgres clusters that ran in the lost location                                                                            | No. With shared object storage, you restore each one after the promotion. With a bucket for each location, you can't restore them into another location |
| Identity provider (IdP) settings                                                                                           | No. You configure your IdP on the new primary again                                                                                                     |

## Before, during and after a promotion

1. [Prepare a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/prepare_standby/): while the primary is healthy, install a standby, check its trust with every location, and record the values a promotion needs.
2. [Promote a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/promote/): after the primary is lost, promote the standby, follow the takeover, validate it, and recover the Postgres clusters that ran in the lost location.
3. [When the old primary comes back](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/old_primary_returns/): if the old primary returns, decommission it, or demote it and rejoin it, and fail back.

## Limitations

A promotion recovers from a lost primary only. See [Limitations of disaster recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/limitations/#promotion-of-a-standby-secondary).

- [Prepare a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/prepare_standby/): Prepare a standby secondary to take over as primary. Install it, check its trust with every location, and record the values that a promotion needs while the primary is healthy.
- [Promote a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/promote/): Promote a standby secondary to primary with edbctl multi-dc promote after the primary location is lost, monitor the takeover, validate it, and recover the Postgres clusters that ran in the lost location.
- [When the old primary comes back](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/old_primary_returns/): Decommission the old primary or demote it and rejoin it as a standby secondary after a promotion, and fail back by promoting it again when the current primary is lost.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
