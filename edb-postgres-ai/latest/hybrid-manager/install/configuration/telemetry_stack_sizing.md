---
title: Sizing the telemetry stack
description: Storage, CPU, and memory planning for the Hybrid Manager telemetry stack.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/telemetry_stack_sizing/
lastModified: 2026-12-24T09:08:40Z
---

# Sizing the telemetry stack

Hybrid Manager stores logs, metrics, and traces in the ClickHouse® database. Size its storage, CPU, and memory for the number of Postgres clusters you manage and their workloads. For an overview of how Hybrid Manager collects and stores this data, see [Understanding the monitoring architecture](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/#understanding-the-monitoring-architecture).

## Estimating storage growth

Hybrid Manager stores new telemetry on local disk, known as hot storage. By default, after 24 hours, it moves logs, metrics, and traces to object storage, known as cold storage. It deletes them when they're 30 days old.

To estimate the storage your environment needs, add up the daily figures for Hybrid Manager and for each Postgres cluster that it monitors. Then allow extra space for indexes. Index size depends on your environment, so check actual disk use under your normal workload and leave room for growth.

| Source                                        | Local storage per day |
| --------------------------------------------- | --------------------- |
| Hybrid Manager, no Postgres clusters          | About 1 GB in total   |
| Each Postgres cluster, all queries captured   | About 11 GB           |
| Each Postgres cluster, 10% of queries sampled | About 1.6 GB          |

These figures come from a heavy benchmark workload and are estimates only. Actual storage use depends on your workloads and environment.

## Estimating CPU and memory use

CPU and memory use depends mainly on how many Postgres clusters you monitor, how busy those clusters are, and how many of their queries Hybrid Manager captures. The following table shows example CPU and memory use for each component:

> **Important**
>
> These figures are examples to help you plan. They aren't minimum requirements, recommended limits, or a guarantee of performance. Test with your own workloads before you rely on them.

| Component                           | 10 clusters, capturing all queries | 50 clusters, capturing 10% of queries |
| ----------------------------------- | ---------------------------------- | ------------------------------------- |
| ClickHouse                          | 3.4 cores, 4.7 GiB                 | 3.2 cores, 4.4 GiB                    |
| ClickHouse Keeper                   | 0.1 cores, 440 MiB                 | 0.1 cores, 410 MiB                    |
| Central collector                   | 2.0 cores, 0.5 GiB                 | 1.4 cores, 0.7 GiB                    |
| Node collector, on the busiest node | 0.5 cores, 150 MiB                 | 0.1 cores, 175 MiB                    |
| Cluster collector                   | Under 0.1 cores, 165 MiB           | Under 0.1 cores, 185 MiB              |

Consider the following when you use these figures:

- The figures assume that each Postgres cluster is a single instance with 1 CPU and 1 GiB of memory, running the default `pgbench` workload at scale factor 10 with four clients and no pauses between transactions.
- The figures come from a pre-release build of Hybrid Manager 1.5 on Red Hat OpenShift on Google Cloud, with nine worker nodes of 16 vCPUs and 64 GB of memory each. Results on other platforms and hardware can differ.
- ClickHouse memory use varies over time and can grow as it stores more data.
- The figures cover up to 50 clusters. Expect CPU and memory use to increase with more clusters or busier workloads. Larger environments might need dedicated nodes for ClickHouse and the central collector. Contact EDB Support for help with planning.

### Adjusting CPU and memory

To change a component's resources, set its `resources` in your `HybridControlPlane` custom resource (CR):

| Component         | Key under `spec.componentsParameters`                     |
| ----------------- | --------------------------------------------------------- |
| ClickHouse        | `upm-clickhouse.clickhouse.resources`                     |
| ClickHouse Keeper | `upm-clickhouse.keeper.resources`                         |
| Central collector | `upm-telemetry-otel-collector.centralCollector.resources` |
| Node collector    | `upm-telemetry-otel-collector.nodeCollector.resources`    |
| Cluster collector | `upm-telemetry-otel-collector.clusterCollector.resources` |

The following shows the structure for changing the central collector. Replace the placeholders with your own values:

```yaml
spec:
  componentsParameters:
    upm-telemetry-otel-collector:
      centralCollector:
        resources:
          requests:
            cpu: "<cpu_request>"
            memory: "<memory_request>"
          limits:
            memory: "<memory_limit>"
```

For the collectors, set the requests and the limit together, because your values replace all of that collector's default resources. Changing resources restarts the component's pods.

## Planning storage performance

Storage speed affects how well the telemetry stack performs, so use SSD-backed storage. Burstable volumes work, but they slow down when their burst credits run out, so check that they suit your workloads.

ClickHouse Keeper also needs fast writes, because it writes every change to disk. If Keeper shares a disk with ClickHouse or other write-heavy workloads, put it on a separate disk. To do so, set its StorageClass with `spec.componentsParameters.upm-clickhouse.keeper.storageClass` in your `HybridControlPlane` custom resource (CR) before you install. Changing it later means recreating Keeper's volume.

### Testing storage performance

Before you install Hybrid Manager, check that heavy writes to ClickHouse's storage don't slow down Keeper's. You can use [fio](https://fio.readthedocs.io/en/latest/), an open-source storage testing tool.

This example creates one pod with two temporary volumes. It measures small, Keeper-style writes on their own for two minutes, then again for two minutes while it writes heavily to the other volume.

> **Warning**
>
> This test writes many gigabytes of data and slows down anything else that uses the same disks. Don't run it on storage that's serving production workloads.

1. Save this manifest as `storage-check.yaml`, then edit it for your environment:

   <details>

   <summary>

   storage-check.yaml

   </summary>

   ```yaml
   apiVersion: v1
   kind: PersistentVolumeClaim
   metadata:
     name: storage-check-clickhouse
   spec:
     accessModes: ["ReadWriteOnce"]
     storageClassName: <clickhouse-storage-class>
     resources:
       requests:
         storage: 100Gi
   ---
   apiVersion: v1
   kind: PersistentVolumeClaim
   metadata:
     name: storage-check-keeper
   spec:
     accessModes: ["ReadWriteOnce"]
     storageClassName: <keeper-storage-class>
     resources:
       requests:
         storage: 4Gi
   ---
   apiVersion: v1
   kind: Pod
   metadata:
     name: storage-check
   spec:
     restartPolicy: Never
     nodeSelector:
       edbaiplatform.io/control-plane: "true"
     tolerations:
       - key: edbaiplatform.io/control-plane
         operator: Equal
         value: "true"
         effect: NoSchedule
       - key: kubernetes.io/arch
         operator: Equal
         value: arm64
         effect: NoSchedule
     securityContext:
       fsGroup: 101
     imagePullSecrets:
       - name: <pull-secret>
     containers:
       - name: fio
         image: <fio-image>
         command: ["sh", "-ec"]
         args:
           - |
             keeper="--name=keeper --directory=/keeper --rw=write
               --bs=4k --size=64m --ioengine=sync --overwrite=1
               --fsync=1 --thinktime=10ms --time_based --runtime=120"
             clickhouse="--name=clickhouse --directory=/clickhouse
               --rw=write --bs=1m --size=16g --ioengine=sync
               --time_based --runtime=120"

             echo "=== Keeper writes alone ==="
             fio $keeper

             echo "=== Keeper writes with heavy ClickHouse writes ==="
             fio $keeper $clickhouse
         securityContext:
           allowPrivilegeEscalation: false
           capabilities:
             drop: ["ALL"]
           seccompProfile:
             type: RuntimeDefault
         volumeMounts:
           - name: clickhouse
             mountPath: /clickhouse
           - name: keeper
             mountPath: /keeper
     volumes:
       - name: clickhouse
         persistentVolumeClaim:
           claimName: storage-check-clickhouse
       - name: keeper
         persistentVolumeClaim:
           claimName: storage-check-keeper
   ```

   </details>

   - Replace `<clickhouse-storage-class>` and `<keeper-storage-class>` with the StorageClasses you plan to use.
   - Replace `<fio-image>` with an image that your cluster can pull and that includes `fio` and a shell. The image must support your nodes' CPU architecture.
   - If the image is in a private registry, replace `<pull-secret>` with the name of a pull secret in the same namespace. Otherwise, remove `imagePullSecrets`.
   - If you plan to use a ClickHouse volume larger than 100Gi, request that size, because some storage gets faster as volumes get larger.
   - On OpenShift, remove the `securityContext` that sets `fsGroup`, because OpenShift assigns its own value. Keep the container's `securityContext`.

2. Run the test and watch the pod's status:

   ```bash
   kubectl apply -f storage-check.yaml
   kubectl get pod storage-check --watch
   ```

   The pod runs `fio` twice, for two minutes each time. The first run writes to Keeper's volume on its own. The second run does the same while heavy writes go to the other volume. The whole test takes about five minutes. When the status is `Completed`, press Ctrl+C and go to the next step.

   If the status stays at `Pending`, run `kubectl describe pod storage-check` and check the events. Common causes are nodes without the control plane label and volumes that can't be created.

   If the status is `Error`, the test didn't complete, so ignore its results. Check the pod's logs for the cause.

3. View the results:

   ```bash
   kubectl logs storage-check
   ```

   The output has one section for each run, headed `=== Keeper writes alone ===` and `=== Keeper writes with heavy ClickHouse writes ===`. In each, find the `keeper` job and its `fsync/fdatasync/sync_file_range` section. The `sync percentiles` show how long each write took to reach the disk. Check the unit in the heading, because it can differ between runs.

4. Compare the `99.00th` sync percentile between the two runs. The gap shows how much heavy ClickHouse writes delay Keeper's writes in your environment:

   - If the two values are close, the extra write load doesn't affect Keeper, and you can keep your current storage.
   - If the value from the second run is much higher, heavy ClickHouse writes are slowing Keeper. The bigger the gap, the bigger the impact. If the volumes share a physical disk, set `spec.componentsParameters.upm-clickhouse.keeper.storageClass` in your `HybridControlPlane` CR to a StorageClass that's backed by a different one, before you install. If you use node-local LVM storage, also see [Using node-local LVM storage](#using-node-local-lvm-storage). If they're already on different disks, contact EDB Support.

   On burstable volumes, the whole test can run at burst speed, so the results can look better than the performance you get over time. Check the volume's baseline performance too.

   Results vary between runs, so repeat the test before you change your storage. If you have more than one StorageClass to choose from, run the test with each one and give Keeper the one with the lowest times. If you need help with the results, contact EDB Support.

5. Delete the pod and its volumes:

   ```bash
   kubectl delete -f storage-check.yaml
   ```

   To repeat the test, for example with a different StorageClass, wait until the pod and volumes are gone. Then edit the manifest if needed and apply it again. You can't repeat the test while they still exist, because the manifest reuses the same names.

### Preventing collector restarts on slow storage

The telemetry collector reads its whole disk queue each time it starts. On slow storage, reading the queue can take longer than its startup probe allows, so the collector keeps restarting. To prevent these restarts, lower the `queueSizeBytes` values under `spec.componentsParameters.upm-telemetry-otel-collector.centralCollector.persistence.queues` in your `HybridControlPlane` CR. Smaller queues hold less telemetry during an outage.

The collector keeps a separate queue for each type of telemetry, with these default sizes:

| Queue        | Default `queueSizeBytes` | Default size |
| ------------ | ------------------------ | ------------ |
| `logs`       | `2147483648`             | 2 GiB        |
| `traces`     | `536870912`              | 512 MiB      |
| `metrics`    | `536870912`              | 512 MiB      |
| `queryStats` | `536870912`              | 512 MiB      |

> **Warning**
>
> Enter `queueSizeBytes` as a whole number of bytes. A value with a unit, such as `512Mi`, sets the queue size to 0.

On slow storage, start with a quarter of the default sizes, as in this example:

```yaml
spec:
  componentsParameters:
    upm-telemetry-otel-collector:
      centralCollector:
        persistence:
          queues:
            logs:
              queueSizeBytes: 536870912 # 512 MiB
            traces:
              queueSizeBytes: 134217728 # 128 MiB
            metrics:
              queueSizeBytes: 134217728 # 128 MiB
            queryStats:
              queueSizeBytes: 134217728 # 128 MiB
```

If you use multiple locations, a secondary Hybrid Manager also has a separate set of queues for the telemetry that it forwards to the primary. To lower the sizes of these queues, set the same four names under `queues.crossdc`. The defaults for these queues are half the sizes in the table.

Apply the change with `kubectl apply -f hybridmanager.yaml`. Hybrid Manager then replaces the collector pod, so you don't need to restart it yourself.

### Recovering a collector that keeps restarting

Lowering the queue sizes doesn't remove telemetry that's already queued. To recover a collector that's already restarting repeatedly, also give it more time to read the existing queue by raising `failureThreshold` for its startup probe:

```yaml
spec:
  componentsParameters:
    upm-telemetry-otel-collector:
      centralCollector:
        probes:
          startup:
            failureThreshold: 115
```

`failureThreshold` is the number of failed checks allowed before the collector restarts. Checks run every 10 seconds, so the default of 90 allows 15 minutes. Keep the value below 120, because Hybrid Manager reports the collector as failed if it takes more than 20 minutes to start.

If the collector still can't start, the remaining option is to delete its queue volume, the `central-collector-buffer` persistent volume claim (PVC) in the `edb-observability` namespace. Deleting the volume permanently removes all telemetry still in the queue. Contact EDB Support before you delete it.

### Using node-local LVM storage

With node-local logical volume manager (LVM) storage, such as TopoLVM, volumes on the same physical disk share its I/O, even when they're separate logical volumes. Heavy ClickHouse writes can then stall Keeper. Give Keeper a StorageClass that's backed by a different physical disk than the one ClickHouse uses.

Keeper must run on a node that has this storage. With its default settings, TopoLVM handles the placement for you. If your storage provisioner doesn't, add a label of your choice to the nodes that have the storage, then set it as Keeper's `nodeSelector`. In this example, the StorageClass is `keeper-storage` and the node label is `example.com/keeper-storage`:

```yaml
spec:
  componentsParameters:
    upm-clickhouse:
      keeper:
        storageClass: keeper-storage
        nodeSelector:
          example.com/keeper-storage: "true"
```

Alternatively, run Keeper on nodes that don't run ClickHouse. In your `HybridControlPlane` CR, set a pod anti-affinity rule in `spec.componentsParameters.upm-clickhouse.keeper.affinity` that matches the ClickHouse pod label `app.kubernetes.io/name: clickhouse-server`.

## Changing telemetry retention periods

By default, Hybrid Manager moves telemetry to cold storage after 24 hours and deletes it after 30 days. To change these periods, set `hotRetention` and `coldRetention` for each signal under `spec.componentsParameters.upm-clickhouse.clickhouse.tiering` in your `HybridControlPlane` CR. This example shows the default values for logs:

```yaml
spec:
  componentsParameters:
    upm-clickhouse:
      clickhouse:
        tiering:
          logs:
            hotRetention: "24h"
            coldRetention: "30d"
          # metrics and traces use the same keys
```

`hotRetention` is how long data stays on local disk before it moves to cold storage. `coldRetention` is the age at which data is deleted, so it must be longer than `hotRetention`.

> **Warning**
>
> Lowering `coldRetention` deletes data older than the new value.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
