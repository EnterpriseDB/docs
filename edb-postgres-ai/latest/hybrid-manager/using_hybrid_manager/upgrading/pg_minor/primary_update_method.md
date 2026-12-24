---
title: Choosing how the primary is updated during a minor upgrade
description: Choose whether a Postgres minor upgrade restarts the primary in place or switches over to an updated replica first.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading/pg_minor/primary_update_method/
lastModified: 2026-12-18T15:30:34-05:00
---

# Choosing how the primary is updated during a minor upgrade

When a cluster with replicas gets a [minor version upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading/pg_minor/) (a container image change), Hybrid Manager (HM) updates the replicas first. The primary update method controls what happens to the primary after that:

| Method              | What happens to the primary                                                                          | Implications                                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `restart` (default) | The primary restarts in place on the new image.                                                      | The primary stays on the same instance. If the image isn't already on that instance's node, the restart might also wait for the image download. |
| `switchover`        | An updated replica is promoted to primary. The old primary is then updated and rejoins as a replica. | The primary moves to another instance. The new primary already runs the new image, so it doesn't wait for an image download.                    |

Both methods interrupt connections to the primary while the upgrade completes, so applications must reconnect.

The setting applies to High Availability (HA) clusters, including their replica clusters. It isn't available for Distributed High Availability (DHA) clusters.

Upgrades run by the [automatic image upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/hm_automations/automatic_image_upgrade/) automation also follow this setting.

> **Warning**
>
> Don't use `switchover` on a single-instance cluster. With no replica to switch over to, HM restarts the primary in place, the same as `restart`, but the `switchover` restrictions on [combining changes with an image change](#changes-you-cant-combine-with-an-image-change) still apply. Use `restart`.

> **Note**
>
> The primary update method is a cluster-wide setting. It applies to the primary location and to every replica cluster, so a replica cluster's designated primary is updated the same way. You can't set it per replica cluster, and it's kept when a replica cluster is promoted.

## Setting the method

Set the method before the upgrade, or in the same request as the image change.

### Using edbctl

The `primaryUpdateMethod` option requires edbctl 1.12 or later.

1. Create a file named `primary-update-method.yaml` that includes `primaryUpdateMethod`. Valid values are `restart` and `switchover`:

   ```yaml
   clusterType: ha
   clusterId: p-abc123
   primaryUpdateMethod: switchover
   ```

2. Apply the file:

   ```shell
   edbctl cluster edit -F primary-update-method.yaml -y
   ```

To set the method and [upgrade the cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading/pg_minor/) in one step, add the new `imageId` to the same file.

### Using the API

Send `primaryUpdateMethod` in the `psr` object of a cluster patch. The API uses `psr` for HA clusters. For the `patch-cluster.sh` script and environment setup, see [Editing a cluster programmatically](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/edit-clusters-programmatically/).

Create a file named `patch-primary-update-method.json`:

```json
{
  "psr": {
    "primaryUpdateMethod": "PRIMARY_UPDATE_METHOD_SWITCHOVER"
  }
}
```

Run the script, passing the JSON file as an argument:

```shell
./patch-cluster.sh patch-primary-update-method.json
```

The field accepts these values:

| Value                                           | Meaning                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| `PRIMARY_UPDATE_METHOD_RESTART`                 | Restart the primary in place.                                             |
| `PRIMARY_UPDATE_METHOD_SWITCHOVER`              | Switch over to an updated replica first.                                  |
| `PRIMARY_UPDATE_METHOD_UNSPECIFIED`, or omitted | Keep the current setting. A cluster that never had it set uses `restart`. |

To check the current value, run `get-cluster.sh` from [Retrieving the current cluster configuration](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/edit-clusters-programmatically/#retrieving-the-current-cluster-configuration). The response includes `primaryUpdateMethod`.

## Changes you can't combine with an image change

HM rejects a request that combines an image change with certain other changes, depending on the primary update method. The request fails with a conflicting cluster changes error before the upgrade starts. Send the image change first, then send the other changes in separate requests.

| Change sent with an image change | `restart` | `switchover` |
| -------------------------------- | --------- | ------------ |
| PostgreSQL parameter changes     | Rejected  | Rejected     |
| CPU or memory changes            | Allowed   | Rejected     |
| Disk size changes                | Rejected  | Rejected     |

With `switchover`, CPU and memory changes are also rejected. Resizing an instance changes parameters derived from its size, such as `shared_buffers`, and a switchover update can't change the image and PostgreSQL parameters together.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
