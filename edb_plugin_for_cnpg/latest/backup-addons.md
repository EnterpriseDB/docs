---
title: Backup Add-ons
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/backup-addons/
lastModified: 2026-12-16T05:35:39Z
---

# Backup Add-ons

Backup add-ons provide a pluggable architecture for integrating snapshot-based backup solutions with CloudNativePG clusters. The EDB plugin supports three integration options: Velero (built-in), Kasten K10 (built-in), and a configurable external adapter for custom backup tools.

These add-ons complement CloudNativePG's native continuous backup capabilities by enabling integration with third-party snapshot-based backup solutions.

## How Backup Add-ons Work

Backup add-ons use a hook-based approach to coordinate backups with PostgreSQL operations:

1. **Pre-backup hook**: Requests instance fencing to ensure a consistent snapshot. The PostgreSQL instance shuts down gracefully before the snapshot is taken.
2. **Post-backup hook**: Signals backup completion and lifts the fencing condition, allowing PostgreSQL to resume operations.
3. **On-error hook**: Removes fencing if the backup fails, ensuring the instance doesn't remain offline.

The plugin automatically:

- Selects a replica instance for backup (preferring replicas over primaries to minimize production impact)
- Applies the necessary hook annotations to the elected instance
- Manages backup metadata and resource exclusions
- Handles instance fencing coordination to ensure data consistency during backups (Cold Backup).

## Velero Integration

[Velero](https://velero.io/) is a popular open-source tool for backing up and restoring Kubernetes cluster resources and persistent volumes.
The EDB plugin integrates seamlessly with Velero's pre/post backup hook mechanism.

### Basic Configuration

Enable Velero integration by adding the `k8s.enterprisedb.io/addons` annotation to your cluster:

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-with-velero
  annotations:
    k8s.enterprisedb.io/addons: '["velero"]'
spec:
  instances: 3
  plugins:
    - name: cnpg.enterprisedb.io
  storage:
    size: 1Gi
```

The plugin will automatically apply Velero [backup hook annotations](https://velero.io/docs/main/backup-hooks/) to the elected backup instance.

See [`cluster_with_velero.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_velero.yaml) for a cluster and a Velero `Backup`.

For more information on Velero operations, see the [Velero documentation](https://velero.io/docs/).

## Kasten K10 Integration

[Kasten K10](https://www.kasten.io/) is a Kubernetes-native data management platform. The EDB plugin integrates with Kasten K10 using Kanister blueprints for backup orchestration.

### Configuration

Enable Kasten integration by adding the `k8s.enterprisedb.io/addons` annotation:

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-with-kasten
  annotations:
    k8s.enterprisedb.io/addons: '["kasten"]'
spec:
  instances: 3
  plugins:
    - name: cnpg.enterprisedb.io
  storage:
    size: 1Gi
```

For more information on Kasten K10 operations, see the [Kasten K10 documentation](https://docs.kasten.io/).

See [`cluster_with_kasten.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_kasten.yaml) for a cluster.

## Custom External Backup Adapter

The external backup adapter allows you to integrate any third-party backup solution by configuring custom hook annotations and resource selection rules. This is an advanced feature for users with specialized backup requirements or custom backup tools.

### Configuration Structure

The external adapter is configured via the `EXTERNAL_BACKUP_ADDON_CONFIGURATION` environment variable in the plugin's ConfigMap. The configuration defines:

1. **Elected resources decorators**: Labels/annotations applied to resources included in the backup
2. **Excluded resources selector**: Label selector for resources to exclude from backup
3. **Excluded resources decorators**: Labels/annotations applied to excluded resources
4. **Backup instance decorators**: Labels/annotations marking the elected backup instance
5. **Pre-backup hook configuration**: Annotation keys for pre-backup hook commands
6. **Post-backup hook configuration**: Annotation keys for post-backup hook commands

### Configuration Fields Reference

| Field                                        | Required | Description                                                  |
| -------------------------------------------- | -------- | ------------------------------------------------------------ |
| `electedResourcesDecorators`                 | Yes      | List of metadata decorators for resources included in backup |
| `electedResourcesDecorators[].key`           | Yes      | Annotation or label key                                      |
| `electedResourcesDecorators[].metadataType`  | Yes      | Either "label" or "annotation"                               |
| `electedResourcesDecorators[].value`         | Yes      | Value to set                                                 |
| `excludedResourcesSelector`                  | No       | Label selector expression for excluded resources             |
| `excludedResourcesDecorators`                | Yes      | List of metadata decorators for excluded resources           |
| `excludedResourcesDecorators[].key`          | Yes      | Annotation or label key                                      |
| `excludedResourcesDecorators[].metadataType` | Yes      | Either "label" or "annotation"                               |
| `excludedResourcesDecorators[].value`        | Yes      | Value to set                                                 |
| `backupInstanceDecorators`                   | Yes      | List of metadata decorators for the backup instance          |
| `backupInstanceDecorators[].key`             | Yes      | Annotation or label key                                      |
| `backupInstanceDecorators[].metadataType`    | Yes      | Either "label" or "annotation"                               |
| `backupInstanceDecorators[].value`           | Yes      | Value to set                                                 |
| `preBackupHookConfiguration`                 | Yes      | Configuration for pre-backup hook                            |
| `preBackupHookConfiguration.container.key`   | Yes      | Annotation key for container name                            |
| `preBackupHookConfiguration.command.key`     | Yes      | Annotation key for hook command                              |
| `preBackupHookConfiguration.onError.key`     | Yes      | Annotation key for error handler                             |
| `postBackupHookConfiguration`                | Yes      | Configuration for post-backup hook                           |
| `postBackupHookConfiguration.container.key`  | Yes      | Annotation key for container name                            |
| `postBackupHookConfiguration.command.key`    | Yes      | Annotation key for hook command                              |

### Complete Example

The files of this example are [`configmap_with_addons_patch.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/configmap_with_addons_patch.yaml) and [`cluster_with_addons.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_addons.yaml).

**Step 1: Create ConfigMap patch file**

Create a file named `configmap-backup-adapter.yaml`:

```yaml
# Apply with: kubectl patch configmap -n cnpg-system edb-plugin-for-cnpg --type strategic --patch-file configmap-backup-adapter.yaml
data:
  EXTERNAL_BACKUP_ADDON_CONFIGURATION: |-
    electedResourcesDecorators:
      - key: "app.example.com/elected"
        metadataType: "label"
        value: "true"
    excludedResourcesSelector: app.example.com/hasHooks notin (true)
    excludedResourcesDecorators:
      - key: "app.example.com/excluded"
        metadataType: "label"
        value: "true"
      - key: "app.example.com/excluded-reason"
        metadataType: "annotation"
        value: "Not necessary for backup"
    backupInstanceDecorators:
      - key: "app.example.com/hasHooks"
        metadataType: "label"
        value: "true"
    preBackupHookConfiguration:
      container:
        key: "app.example.com/pre-backup-container"
      command:
        key: "app.example.com/pre-backup-command"
      onError:
        key: "app.example.com/pre-backup-on-error"
    postBackupHookConfiguration:
      container:
        key: "app.example.com/post-backup-container"
      command:
        key: "app.example.com/post-backup-command"
```

**Step 2: Patch the ConfigMap**

```bash
kubectl patch configmap -n cnpg-system edb-plugin-for-cnpg --type strategic --patch-file configmap-backup-adapter.yaml
```

**Step 3: Restart the plugin**

Restart the plugin pods to load the new configuration:

```bash
kubectl rollout restart deployment -n cnpg-system edb-plugin-for-cnpg
```

**Step 4: Create cluster with external adapter**

Create a file named `cluster-external-adapter.yaml`:

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-with-addons
  annotations:
    k8s.enterprisedb.io/addons: '["external-backup-adapter"]'
spec:
  instances: 3
  plugins:
    - name: cnpg.enterprisedb.io
  storage:
    size: 1Gi
```

Apply the cluster:

```bash
kubectl apply -f cluster-external-adapter.yaml
```

**Step 5: Verify configuration**

Check that the elected backup instance has the configured annotations:

```bash
kubectl get pods -l app.example.com/hasHooks=true -o yaml
```

You should see annotations like:

- `app.example.com/pre-backup-container`
- `app.example.com/pre-backup-command`
- `app.example.com/post-backup-command`

## Allowing Primary Instance Backups

By default, the plugin prefers replica instances for backups to minimize production impact. To allow backups from the primary instance when no replicas are available, add the `k8s.enterprisedb.io/snapshotAllowColdBackupOnPrimary: enabled` annotation to your cluster.

This annotation works with all three backup integration methods (Velero, Kasten, and external adapter):

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-example
  annotations:
    k8s.enterprisedb.io/addons: '["velero"]'
    k8s.enterprisedb.io/snapshotAllowColdBackupOnPrimary: enabled
spec:
  instances: 1
  plugins:
    - name: cnpg.enterprisedb.io
  storage:
    size: 1Gi
```

**Note**: When backing up the primary instance, the PostgreSQL server will be temporarily shut down during the snapshot to ensure data consistency. This is a cold backup operation that will cause a brief service interruption.

See [`cluster_with_velero_primary.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_velero_primary.yaml) for an example.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
