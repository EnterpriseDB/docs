---
title: Known issues
description: Review the known issues in Hybrid Manager 1.5.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/known_issues/
lastModified: 2026-12-24T08:41:53Z
---

# Known issues

These are the currently known issues and limitations identified in Hybrid Manager (HM) 1.5. Workarounds can sometimes help you mitigate the impact of these issues. These issues are actively tracked and will be resolved in a future release.

## Core platform and resources

### IdP configuration fails after upgrade to version 2026.2

[UPM-78482, limitation]: #

**Description:** In some cases, upgrading from version 2026.1 to 2026.2 can cause your Identity Provider (IdP) configuration to display the **Expiring Soon** status in the HM console. This is caused by a race condition during the migration process. While this issue doesn't occur in every environment, it prevents users from successfully authenticating via their IdP provider if triggered.

**Workaround:** To resolve this state and allow the configuration to restore correctly, a cluster administrator must manually update the internal application database.

Execute the following SQL statement on the internal `app-db` database **before** attempting to re-setup the IdP integration in the HM console:

```sql
UPDATE upm_api_admin.idp SET deleted_at = NOW() WHERE deleted_at IS NULL;
```

### No `kapp-controller` support in Hybrid Manager app to pull images

**Description:** The `kapp-controller` doesn't support Managed Identity/IAM Roles for pulling images.

**Workaround:** Users must manually configure the `PackageRepository` using a `SecretRef` (Kubernetes Secret) for registry authentication, as cloud-native managed identities are currently not supported.

### SPIRE agent fails to start on RKE2 with SELinux enabled

[UPM-87538]: #

**Description:** On RKE2 clusters running on RHEL (or other Linux distributions with SELinux in enforcing mode), the SPIRE agent pod enters a `CrashLoopBackOff` state with the error `create UDS listener: listen unix /tmp/spire-agent/public/spire-agent.sock: bind: permission denied`. This occurs because SELinux blocks the container process from creating a Unix domain socket on the `HostPath` volume `/run/spire/agent-sockets`. Environments without SELinux (such as Ubuntu-based RKE2 clusters) aren't affected.

**Workaround:** Disable SELinux on all RKE2 cluster nodes. For this, set `SELINUX=disabled` in `/etc/selinux/config` and reboot the nodes. After reboot, verify that `getenforce` shows `Disabled`. The SPIRE agent pods will recover automatically, though pods already in `CrashLoopBackOff` state may take several minutes due to the backoff timer.

### Postgres clusters are unavailable for several minutes during the upgrade from 1.4 to 1.5

[UPM-141578]: #

**Description:** During the upgrade from HM 1.4.x to 1.5, the Postgres instance pods of your database clusters are recreated. Pod creation is denied until a component that handles object storage credentials is running again, and that component isn't restored until later in the upgrade. The database clusters have no running pods, and writes stop, for about 3.5 to 6 minutes. Single-instance and distributed high availability clusters are both affected. High availability clusters run with one fewer instance until the component is restored.

**Workaround:** None.

### Post-upgrade cleanup fails when another tool created a `PackageRepository` in the `default` namespace

[UPM-141579]: #

**Description:** After the upgrade from HM 1.4.x to 1.5, HM moves its Carvel `PackageRepository` from the `default` namespace to the `edb-system` namespace and deletes the old one. If something other than HM created a `PackageRepository` in the `default` namespace, for example a team that uses HM's kapp-controller for its own Carvel packages, the cleanup step waits for a matching repository in `edb-system` that never appears. Each attempt fails after 10 minutes. The upgrade job retries for about two hours before the upgrade is marked as failed.

## Database cluster engine

### Failure to create 3-node EDB Postgres® AI Distributed (PGD) cluster when `max_connections` is non-default

**Description:** Creating a 3-data-node PGD cluster fails if the configuration parameter `max_connections` is set to a non-default value during initial cluster provisioning.

**Workaround:** Create the PGD 3-data-node cluster using the default `max_connections` value. Update the value after the cluster is successfully provisioned.

[UPM-67733, backlog]: #

### HA clusters use `verify-ca` instead of `verify-full` for streaming replication certificate authentication

**Description:** Replica clusters use the less strict `verify-ca` setting for streaming replication authentication instead of the recommended, most secure `verify-full`. This is currently necessary because the underlying CloudNativePG (CNP) clusters don't support IP subject alternative names (IP SANs), which are required for `verify-full` in certain environments (like GKE load balancers).

**Workaround:** None. A fix depends on the underlying CNP component supporting IP SANs.

[UPM-67365, blocked due to CNP dependency]: #

### CNPG operator enters an infinite reconcile loop when bootstrap `Job` creation is interrupted

[UPM-91096]: #

**Description:** If a cluster reconciliation is interrupted after the PVC is created but before the bootstrap `Job` is created — for example, due to an optimistic locking conflict — subsequent reconciles enter an infinite loop. The operator waits for the PVC to reach a `Ready` status, but this can never occur without the `Job`, causing the loop to continue indefinitely.

**Workaround:** Delete the affected PVC to allow the operator to recreate it and break the loop. Because this issue only affects newly created PVCs, the PV won't contain any data yet and it's safe to delete.

```shell
kubectl delete pvc <pvc-name> -n <cluster-namespace>
```

### Distributed high availability cluster creation or scaling fails with five or more data groups and a witness group

[UPM-141397, UPM-141459]: #

**Description:** Creating or scaling a distributed high availability cluster to five or more data groups plus a witness group using the HM API can fail because the default values of three Postgres settings are too low for the number of locations. By default, `max_wal_senders` is 15, `max_replication_slots` is 32, and `max_worker_processes` is 64.

- With five data groups, the `pg_basebackup` copy can fail if the number of requested standby connections exceeds the limit.
- With six data groups, the new data group's pods might not start, and the cluster can remain in the `PGD - Waiting for global raft consensus` phase if `max_replication_slots` or `max_worker_processes` is reached.

The witness group can't be assigned database settings through the API, so it always runs on the defaults.

**Workaround:** Before you scale up, raise `max_wal_senders`, `max_replication_slots`, and `max_worker_processes` above their default values. Each location maintains a connection to every other location, so each node's requirements increase with the number of locations. For five data groups plus a witness group, use at least 100, 100, and 128. All three settings require a restart.

### Major version upgrade fails when the target image is older than the current image

[UPM-141716]: #

**Description:** A major version upgrade fails if the target image was built before the image the cluster currently runs. An older image can ship older versions of the extensions installed in the cluster. `pg_upgrade` can't restore an extension at an older version than the one installed, so the upgrade fails and the cluster doesn't return to a healthy state.

Official HM image tags use the format `<major>.<minor>-<timestamp>-<size>`, where `<timestamp>` is the build time in `YYMMDDHHMM` format and `<size>` indicates the set of extensions included in the image, such as `full`. For example, in `edb-postgres-extended:16.16-2612040246-full`, the timestamp `2612040246` is a build from 2026-12-04 at 02:46.

**Workaround:** Never choose a target image whose timestamp is older than the current image's timestamp. Choose one with the same or a later timestamp.

For example, for a cluster on `edb-postgres-extended:16.16-2612040246-full`:

- `edb-postgres-extended:17.9-2605202012-full` fails. Its timestamp (`2605202012`) is older, and it ships `edb_wait_states` 1.5.2 while the cluster has 1.7.
- `edb-postgres-extended:17.12-2612040246-full` works. Its timestamp is the same.

### Connections to distributed high availability clusters through external endpoints fail with `sslmode=verify-full`

[UPM-141540]: #

**Description:** Clients can't connect to a PGD cluster through its external endpoint using `sslmode=verify-full`. The server certificate doesn't include the external hostname shown in the cluster's connection details, so the client rejects the connection with a hostname mismatch error. High availability clusters are affected only in some configurations. With the read-only connection disabled, `sslmode=verify-full` works on the read/write connection. With the read-only connection enabled, it works only on the read-only connection. Single node clusters aren't affected.

**Workaround:** Connect using `sslmode=verify-ca` and provide the cluster's CA certificate with `sslrootcert`. This setting verifies that the certificate was issued by the cluster's CA but doesn't verify the hostname.

## Backup and recovery

### Volume snapshot restoration is limited to the same region

**Description:** While HM automatically handles cross-region data synchronization for replica clusters using the internal backup mechanism, manual restoration of a cluster from a volume snapshot doesn't support cross-region operations. If you attempt to restore a cluster to a location in a different region using a volume snapshot, the operation will fail because snapshots are geographically restricted to their source region.

**Workaround:** To restore data to a location in a different region, use a Barman backup instead of a volume snapshot. Barman backups are accessible across regions.

[UPM-78346]: #

### WAL archiving is slow due to default parallel configuration

**Description:** The default setting for `wal.maxParallel` is too restrictive, which slows down WAL archiving during heavy data loads. This can cause a backlog of ready-to-archive WAL files, potentially leading to disk-full conditions. This parameter isn't yet configurable on the HM console.

**Workaround:** Manually edit the `objectstores.barmancloud.cnpg.io` Kubernetes resource for the specific backup object store and increase the `wal.maxParallel` value (for example, to 20) to accelerate archiving.

[UPM-65033, backlog]: #

## Agent Factory and model management

> **Note**
>
> Hybrid Manager 2026.10.1 removed the `ai` scenario, and Hybrid Manager 1.5 adds it back with model serving only. The issues in this section were reported on earlier releases and are kept for reference. They might not apply to 1.5. For details about the removal, see the [2026.10.1 release notes](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.10.1_rel_notes/#ai-factory).

### Failure to deploy `nim-nvidia-nvclip` model with profile cache

**Description:** Model creation for the `nim-nvidia-nvclip` model fails in the Agent Factory when the profile cache is used during the deployment process.

**Workaround:** An administrator must manually download the necessary model profile from the NVIDIA registry to a local machine. They must then upload the profile files directly to HM's object storage path. Then they deploy the model by patching the Kubernetes InferenceService YAML with a specific environment variable to force it to use the pre-cached files instead of attempting a failed network download.

[UPM-67298, ticket says blocked, dependency on nvidia]: #

<details>

<summary>

Workaround details

</summary>

1. Log in to the NVIDIA Container Registry (nvcr.io) using your NGC API key:

   ```shell
   docker login nvcr.io -u '$oauthtoken' -p $NGC_API_KEY
   ```

2. Pull the Docker image to your local machine:

   ```shell
   docker pull nvcr.io/nim/nvidia/nvclip:latest
   ```

3. Prepare a local directory for the downloaded profiles:

   ```shell
   mkdir -p ./model-cache
   chmod -R a+w ./model-cache
   ```

4. Select the profile for your target GPU.

   For example, A100 GPU profile: `9367a7048d21c405768203724f863e116d9aeb71d4847fca004930b9b9584bb6`

5. Run the container to download the profile. The container is run in CPU-only mode (`NIM\_CPU\_ONLY=1`) to prevent GPU-specific initialization issues on the download machine.

   ```shell
   export NIM_MANIFEST_PROFILE=9367a7048d21c405768203724f863e116d9aeb71d4847fca004930b9b9584bb6
   export NIM_CPU_ONLY=1

   docker run -v ./model-cache:/opt/nim/.cache -u $(id -u) -e NGC_API_KEY -e NIM_CPU_ONLY -e NIM_MANIFEST_PROFILE --rm nvcr.io/nim/nvidia/nvclip:latest
   ```

   This container doesn't exit. You must manually stop the run (Ctrl+C) after you see the line `Health method called` in the logs, which confirms the profile download is complete.

6. Upload the profiles from your local machine to the object storage bucket used by your HM deployment:

   ```shell
   gcloud storage cp -r ./model-cache gs://uat-gke-edb-object-storage/model-cache/nim-nvidia-nvclip
   ```

   > **Note**
   >
   > Adjust the `gs://` path to match your deployment's configured object storage location.

7. Create the model `nim-nvidia-nvclip` using the HM console, specifying the **Model Profiles Path** field as the previous location (for example, `/model-cache/nim-nvidia-nvclip`). The deployment will initially fail or become stuck.

8. Export the InferenceService YAML from the HM Kubernetes cluster.

9. Add the necessary environment variable, `NIM_IGNORE_MODEL_DOWNLOAD_FAIL`, to the env section of the `spec.predictor.model` block in the exported YAML. This flag tells the NIM container to use the locally available cache (the files you uploaded) and ignore the network download failure.

   ```YAML
   # --- Snippet of the modified InferenceService YAML ---
   spec:
     predictor:
       minReplicas: 1
       model:
         modelFormat:
           name: nim-nvidia-nvclip
         name: ""
         env:
         - name: NIM_IGNORE_MODEL_DOWNLOAD_FAIL  # <-- ADD THIS LINE
           value: "1"                         # <-- ADD THIS LINE
         resources:
           # ... resource requests/limits ...
         runtime: nim-nvidia-nvclip
         storageUri: gs://uat-gke-edb-object-storage/model-cache/nim-nvidia-nvclip
   # ---------------------------------------------------
   ```

10. Apply the modified YAML using kubectl to force the deployment to use the pre-downloaded profiles:

    ```shell
    kubectl apply -f <modified-inference-service-file.yaml> -n <model-cluster-namespace>
    ```

The pods now start successfully, using the model profiles you manually provided using object storage.

</details>

<br/>

### External cloud-hosted OCR models fail to register via the HM console

[AID-2055]: #

**Description:** The `aidb.sync_hcp_models` function automatically appends a `/v1/infer` suffix to all model URLs during synchronization. While this suffix is required for local containerized NIM models, it breaks connectivity for external cloud-hosted models such as NVIDIA's PaddleOCR (which uses a URL path like `.../cv/baidu/paddleocr`). As a result, external OCR models cannot be successfully configured or used via the HM console.

**Workaround:** Bypass the HM console registration flow and register the model directly in the database using SQL via the `aidb.create_model` function, providing the correct URL explicitly.

Option 1 — use the built-in default URL for remote NVIDIA models:

```sql
SELECT aidb.create_model(
    'my_ocr_model',
    'nim_paddle_ocr',
    credentials => jsonb_build_object('api_key', current_setting('aidb.nvidia_nim_api_key', true)),
    replace_credentials => true
);
```

Option 2 — explicitly set a custom full URL:

```sql
SELECT aidb.create_model(
    'my_ocr_model',
    'nim_paddle_ocr',
    config => '{"url":"https://ai.api.nvidia.com/v1/cv/baidu/paddleocr"}'::JSONB,
    credentials => jsonb_build_object('api_key', current_setting('aidb.nvidia_nim_api_key', true)),
    replace_credentials => true
);
```

## HM console and observability

### Metabase fails to deploy when using an EPAS cluster as its database backend

[UPM-92303]: #

**Description:** Deploying Metabase from the **OSS Library** fails when the selected database cluster is an EDB Postgres Advanced Server (EPAS) instance. Metabase enters a `CrashLoopBackOff` state with a Liquibase migration error: `ERROR: syntax error at or near "$"`. This occurs because Liquibase identifies EDB Postgres Advanced Server as a different database type than community PostgreSQL. As a result, property definitions scoped to `dbms="postgresql"` (such as `${TEXT.TYPE}` and `${TIMESTAMP_TYPE}`) are skipped, while dependent changesets still execute with unresolved placeholders, causing the SQL syntax error.

**Workaround:** Use a community PostgreSQL cluster as Metabase's database backend instead of EDB Postgres Advanced Server. EDB Postgres Advanced Server clusters can still be connected to Metabase as data sources for analytics after deployment.

### Superset deployment fails with `DuplicateTable` error

[UPM-91925, limitation]: #

**Description:** Deploying Superset from the OSS Library may fail with a `DuplicateTable` error: `psycopg2.errors.DuplicateTable: relation "idx_user_id" already exists`. This occurs when the selected backend database already contains tables from a previous Superset deployment, or is shared with another app.

**Workaround:** Use a dedicated database for each app you deploy from the OSS Library, rather than sharing one database across multiple apps. See [OSS Library apps](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hm_overview/oss_library_apps/) for guidance on deploying apps correctly.

### OSS Library app deployment fails on GKE ARM64 when the requested storage size is less than 4Gi

**Description:** On GKE node pools running the `arm64` `n4a` (Google Axion) machine family, legacy Persistent Disks are unsupported, requiring a switch to a `hyperdisk-balanced` StorageClass. This transition introduces a strict Google Cloud infrastructure constraint: a hard minimum volume size of `4Gi` is enforced on all `hyperdisk-balanced` provisions.

If you deploy an OSS Library app (for example pgBadger, pgAdmin 4 etc.) and request a persistent volume smaller than 4Gi, provisioning fails at the storage layer. The following happens:

- The app's `PersistentVolumeClaim` (PVC) stays in a `Pending` state indefinitely.
- The app never reaches the `Ready` status in **Estate > Apps**.
- Describing the PVC (`kubectl describe pvc <pvc-name> -n <app-namespace>`) shows a `ProvisioningFailed` event with an error similar to:

  ```output
  failed to provision volume with StorageClass "hyperdisk-balanced":
  rpc error: code = InvalidArgument desc = ... requested size ... is less than the minimum required size 4Gi
  ```

This issue only affects GKE node pools running the `arm64` `n4a` (Google Axion) machine family with `hyperdisk-balanced` storage class. AMD64 (`x86_64`) node pools and other cloud providers aren't affected.

**Workaround:** Before deploying an OSS Library app on a GKE ARM64 cluster, set the app's persistent volume size parameter to `4Gi` or larger:

If a deployment has already failed because of this issue, delete the app and redeploy it with a storage size of `4Gi` or greater.

### ClickHouse replication stalls after an unclean restart of the node

[UPM-141375, UPM-141374]: #

**Description:** After a hard reset or power loss of the node running ClickHouse for the telemetry stack, a replicated table can be left with a replication queue entry that never completes. This issue occurs when data parts recorded in Keeper weren't yet durable on disk at the time of the reset. The following symptoms appear:

- A `GET_PART` entry in `system.replication_queue` fails repeatedly with `NO_REPLICA_HAS_PART`.
- The replica's `absolute_delay` never clears, and the replication queue size stays above zero.
- `broken-on-start_*` and `covered-by-broken_*` entries appear in `system.detached_parts`.
- Mutations on the table stall.

This is an upstream ClickHouse bug ([ClickHouse issue 132832](https://github.com/ClickHouse/ClickHouse/issues/132832)), and the HM configuration and deployment mode makes it more likely to occur. Running a second replica normally avoids the stuck state, but a replica cloned from a stuck replica inherits the stuck entry. A fix is planned in ClickHouse server, and it isn't yet available in HM 1.5.0.

**Workaround:** [Contact EDB Support](https://support.enterprisedb.com) for help recovering from this issue. As a fallback, you can remove the stuck queue entries from Keeper and then restart the replica of each affected table. This workaround clears the stalled queue but doesn't recover rows that were in parts lost during the reset.

<details>

<summary>

Manual repair steps

</summary>

Run all commands in the same bash or zsh session, with your kubeconfig pointing at the HM primary cluster. The commands don't work in a Windows cmd or PowerShell session. On Windows, run them from a Linux host over SSH, or from a fully privileged `kubectl debug` pod with an admin `KUBECONFIG`.

> **Note**
>
> On Red Hat OpenShift, replace `kubectl` with `oc` in all commands.

1. Define the `ch` and `kz` helper functions for the ClickHouse client and the Keeper client. The remaining commands use them:

   ```shell
   NS=edb-observability
   POD=chi-clickhouse-cluster-0-0-0

   ch() { kubectl -n "$NS" exec "$POD" -c clickhouse -- clickhouse-client --port 9001 "$@"; }
   kz() { kubectl -n "$NS" exec "$POD" -c clickhouse -- env HOME=/tmp \
          clickhouse-keeper-client --host clickhouse-keeper --port 2181 \
          --history-file /tmp/keeper-history -q "$1"; }
   ```

2. List the stuck entries. An entry is stuck only if `source_replica` is empty. If the query returns no rows, this issue isn't the cause:

   ```shell
   ch -q "SELECT database, table, node_name, new_part_name, num_tries,
                 substring(last_exception, 1, 90) AS error
          FROM system.replication_queue
          WHERE type = 'GET_PART' AND source_replica = ''
            AND last_exception LIKE '%NO_REPLICA_HAS_PART%'
          ORDER BY table"
   ```

3. For each stuck table, check that nothing else can produce the missing part:

   ```shell
   ch -q "SELECT table, type, new_part_name FROM system.replication_queue
          WHERE type != 'GET_PART' AND table = '<table>'"
   ch -q "SELECT total_replicas, active_replicas FROM system.replicas
          WHERE database = 'observability' AND table = '<table>'"
   ```

   The first query must return no rows, and `total_replicas` must be 1. Otherwise, stop and [contact EDB Support](https://support.enterprisedb.com).

4. Delete the stuck queue entries from Keeper:

   ```shell
   ch -q "SELECT p.replica_path, r.node_name
          FROM system.replication_queue r
          JOIN system.replicas p ON p.database = r.database AND p.table = r.table
          WHERE r.type = 'GET_PART' AND r.source_replica = ''
            AND r.last_exception LIKE '%NO_REPLICA_HAS_PART%'
          FORMAT TSV" |
   while IFS=$'\t' read -r replica_path node_name; do
     echo "removing $replica_path/queue/$node_name"
     kz "rm '$replica_path/queue/$node_name'"
   done
   ```

5. Restart the replica of each stuck table so that it reloads its queue from Keeper:

   ```shell
   ch -q "SYSTEM RESTART REPLICA observability.<table>"
   ```

6. After a short wait, check that the queue and mutations have cleared. Both queries should return no rows. The `lost_part_count` metric stays non-zero because it's a historical counter.

   ```shell
   ch -q "SELECT table, queue_size, absolute_delay FROM system.replicas
          WHERE queue_size > 0 OR absolute_delay > 0"
   ch -q "SELECT table, mutation_id FROM system.mutations WHERE NOT is_done"
   ```

</details>

### ClickHouse memory limit falls over time when transparent huge pages are enabled

[UPM-141862, UPM-141934]: #

**Description:** On nodes where transparent huge pages (THP) are enabled, ClickHouse in the HM telemetry stack can calculate its dynamic memory limit incorrectly. The container's memory usage includes memory held by partly unmapped huge pages that the kernel doesn't release until it comes under memory pressure. ClickHouse tunes its memory limit from this inflated figure, so the limit falls over time. The result is poor performance and `MEMORY_LIMIT_EXCEEDED` errors in queries and background merges that would otherwise succeed. Over time, failing merges can accumulate and further degrade performance.

THP can also cause ClickHouse and Keeper to use more memory than they otherwise would.

To check the THP mode on a node, run the following command on the node. The active mode is shown in brackets:

```shell
cat /sys/kernel/mm/transparent_hugepage/enabled
```

This output shows THP enabled (`always`):

```output
[always] madvise never
```

Nodes where the active mode is `always` are affected. Nodes with `madvise` or `never` aren't.

ClickHouse also logs a warning at startup when the node's THP mode is `always`:

```output
<Warning> Context: Linux transparent hugepages are set to "always". Check /sys/kernel/mm/transparent_hugepage/enabled
```

The warning still appears after you apply the `MALLOC_CONF` workaround, because ClickHouse checks the node's THP setting and not the `MALLOC_CONF` value. You can ignore it in that case.

In HM 1.5.0, you can't turn off THP for ClickHouse and Keeper from HM configuration.

**Workaround:** Use one of the following options:

- Turn off THP, or set it to `madvise`, on the Kubernetes nodes that run the HM primary cluster's telemetry stack. Follow your platform's documented procedure for configuring node kernel settings. If other workloads on those nodes benefit from THP, use taints, tolerations, and node affinity to run those workloads on nodes with THP enabled and keep the telemetry stack on nodes without it.
- Use a mutating admission webhook or policy to inject the environment variable `MALLOC_CONF=thp:never` into the ClickHouse and Keeper containers in the `edb-observability` namespace. Mutate the pods, not the StatefulSets, so the operator's StatefulSet definitions stay unchanged. You can use a policy engine such as Kyverno or OPA Gatekeeper, or the native Kubernetes `MutatingAdmissionPolicy` (generally available and enabled by default in Kubernetes 1.36 and later). For a policy you can adapt, expand the **Example MutatingAdmissionPolicy** section.
- Double the default memory requests and limits for ClickHouse and Keeper, and turn off ClickHouse's automatic memory limit tuning so that it uses a fixed limit of 90% of the container memory limit. Set these in the `HybridControlPlane` custom resource, under `spec.componentsParameters.upm-clickhouse`. For the `resources` keys to use, see [Adjusting CPU and memory](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/telemetry_stack_sizing/#adjusting-cpu-and-memory). To turn off automatic memory limit tuning, expand the **Disable automatic memory limit adjustment in ClickHouse** section.

<details>

<summary>

Example MutatingAdmissionPolicy

</summary>

This example uses the native Kubernetes `MutatingAdmissionPolicy`, which requires Kubernetes 1.36 or later. On earlier versions, use a third-party admission controller, such as Kyverno or OPA Gatekeeper, to inject the same environment variable.

This policy sets `MALLOC_CONF=thp:never` on the `clickhouse` and `clickhouse-keeper` containers when their pods are created. It doesn't change other containers, such as the Istio sidecar. Apply it, then delete the ClickHouse and Keeper pods so they're recreated with the variable.

```yaml
apiVersion: admissionregistration.k8s.io/v1
kind: MutatingAdmissionPolicy
metadata:
  name: clickhouse-thp-never
spec:
  failurePolicy: Fail
  reinvocationPolicy: IfNeeded
  matchConstraints:
    resourceRules:
      - apiGroups: [""]
        apiVersions: ["v1"]
        operations: ["CREATE"]
        resources: ["pods"]
  matchConditions:
    - name: has-clickhouse-or-keeper-container
      expression: >-
        object.spec.containers.exists(c, c.name in ["clickhouse", "clickhouse-keeper"])
  mutations:
    - patchType: ApplyConfiguration
      applyConfiguration:
        expression: >-
          Object{
            spec: Object.spec{
              containers: object.spec.containers
                .filter(c, c.name in ["clickhouse", "clickhouse-keeper"])
                .map(c, Object.spec.containers{
                  name: c.name,
                  env: [Object.spec.containers.env{name: "MALLOC_CONF", value: "thp:never"}]
                })
            }
          }
---
apiVersion: admissionregistration.k8s.io/v1
kind: MutatingAdmissionPolicyBinding
metadata:
  name: clickhouse-thp-never
spec:
  policyName: clickhouse-thp-never
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: edb-observability
```

With `failurePolicy: Fail`, a broken policy blocks pod creation, so test it before you rely on it.

</details>

<details>

<summary>

Disable automatic memory limit adjustment in ClickHouse

</summary>

Edit the `HybridControlPlane` custom resource and add the following parameters for the `upm-clickhouse` component. Then apply the change with `kubectl apply -f hybridmanager.yaml`. The change restarts ClickHouse.

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  componentsParameters:
    upm-clickhouse:
      clickhouse:
        extraConfig:
          memory_worker_dynamic_hard_limit: false
```

Setting `memory_worker_dynamic_hard_limit` to `false` stops ClickHouse from recalculating its memory limit from the container's current memory usage. ClickHouse then uses a fixed limit of 90% of the container memory limit, which is the default `max_server_memory_usage_to_ram_ratio`. This setting applies to ClickHouse only. You can't change the Keeper memory limit behavior in HM 1.5.0.

> **Note**
>
> This setting doesn't fix the excess memory consumption that THP causes. The container's memory usage still includes memory held by partly unmapped huge pages. The setting only stops ClickHouse from lowering its own memory limit in response. To reduce the excess memory use itself, turn off THP.

To confirm the setting after the restart, run the following query in the `clickhouse` container of the `chi-clickhouse-cluster-0-0-0` pod in the `edb-observability` namespace:

```sql
SELECT name, value FROM system.server_settings
WHERE name = 'memory_worker_dynamic_hard_limit';
```

</details>

### ClickHouse doesn't start on OpenShift with `CreateContainerError`

[UPM-141081]: #

**Description:** On OpenShift, CRI-O relabels every file on the ClickHouse data volume each time the container starts. When the volume holds many files, this can take longer than the kubelet allows, and the pod stays in `CreateContainerError`.

**Workaround:** Edit the `HybridControlPlane` custom resource and set the SELinux mode for ClickHouse to `spcT`. Then apply the change with `kubectl apply -f hybridmanager.yaml`.

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  componentsParameters:
    upm-clickhouse:
      clickhouse:
        selinux:
          mode: spcT
```

ClickHouse then runs as `spc_t`, which skips the relabel but also removes SELinux confinement. If the ClickHouse Keeper pod has the same error, set `spec.componentsParameters.upm-clickhouse.keeper.selinux.mode` to `spcT` too.

### Telemetry from a new pod can appear under another project when a pod IP address is reused

[UPM-141668]: #

**Description:** HM identifies the pod that sent telemetry to the node collector by the pod's IP address. Kubernetes can give a deleted pod's IP address to a new pod soon after the old pod is removed. If this happens before the collector updates its record of which pod holds that address, telemetry from the new pod can be tagged with the old pod's name and project. For a short time after the new pod starts, up to about 70 seconds, its telemetry can then appear under the project of the pod that previously held the IP address, which can be a different project. After that, telemetry is attributed correctly.

The OpenTelemetry Collector's Kubernetes attributes processor has a known gap that causes this misattribution ([opentelemetry-collector-contrib issue 53701](https://github.com/open-telemetry/opentelemetry-collector-contrib/issues/53701)).

This issue doesn't affect Kubernetes container logs, including Postgres server logs. Their project attribution doesn't rely on pod IP address lookups, so they can be missing project attribution but are never attributed to another project. Query advisor signals, which contain query text, could be affected, but this is very unlikely.

**Workaround:** None.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
