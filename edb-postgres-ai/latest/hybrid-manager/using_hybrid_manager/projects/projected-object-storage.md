---
title: Configure dedicated object storage for a project
description: Learn how to configure dedicated object storage for individual projects in Hybrid Manager to isolate backup and WAL data.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/projects/projected-object-storage/
lastModified: 2026-12-18T15:30:14-05:00
---

# Configure dedicated object storage for a project

By default, all projects share the same object storage configured during the installation. If you need to isolate project resources, you can configure dedicated object storage for each project.

To configure dedicated object storage with one command, use [edbctl project create-object-store](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_project/#edbctl-project-create-object-store) (edbctl 1.11 or later). The command takes the project name or ID and names the secret. With `--version`, the command creates the secret in the `edb-system` namespace.

1. In the Hybrid Manager console (HM), select the **Projects** tab.
2. Select the project for which you want to configure dedicated object storage.
3. Get the project ID from the URL. The project ID is the string of characters after `/projects/` in the URL.

   For example, in the URL `https://hybrid-manager.example.com/projects/prj_Abc123`, the project ID is `prj_Abc123`.
4. Normalize the project ID by replacing all underscores (`_`) with hyphens (`-`) and convert all letters to lowercase. For example, `prj_Abc123` becomes `prj-abc123`.
5. Create the object storage secret in your Kubernetes cluster. Use the provider-specific `stringData:` block from [Configuring object storage](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/object_storage/). The secret body is identical to the default `edb-object-storage` secret — only the name differs, and it must be `edb-object-storage-<normalized-project-id>`.

   ```yaml
   apiVersion: v1
   kind: Secret
   metadata:
     name: edb-object-storage-<normalized-project-id>
     namespace: edb-system
   stringData:
     # Provider-specific fields — see Configuring object storage.
     ...
   ```

> **Important**
>
> - Configure dedicated object storage before creating any Postgres workloads in the project. Once a project is bound to an object storage secret, the association can't be changed.
> - If your HM deployment has multiple locations, apply the object storage secret to all locations.

## Verifying the binding

HM stores project-to-storage mappings in the `slo-kv-store` ConfigMap in the `edb-system` namespace. To check which object storage a project is bound to, run:

```shell
kubectl get cm slo-kv-store -o yaml -n edb-system
```

The `data` section maps each project ID to its object storage secret name. For example:

```yaml
data:
  prj_C9cgaIh5QAZdX977: edb-object-storage-prj-c9cgaih5qazdx977  # dedicated storage
  prj_EyHfzLGVDmQCsEC2: edb-object-storage                        # default storage
```

If a project ID doesn't appear in the ConfigMap, the project hasn't been bound yet. Binding happens automatically when the first Postgres workload is created within the project.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
