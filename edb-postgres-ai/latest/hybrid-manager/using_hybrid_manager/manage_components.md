---
title: Managing Hybrid Manager components
description: Suspend, resume, retry, or permanently disable individual Hybrid Manager components to resolve installation conflicts, reduce resource usage, or recover from error states.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/manage_components/
lastModified: 2026-12-18T15:30:23-05:00
---

# Managing Hybrid Manager components

> **Role:** Kubernetes administrator

HM is made up of individual components — each a distinct service deployed to its own Kubernetes namespace (for example, `upm-istio`, `upm-marketplace`). In most cases these components install and run automatically. Occasionally, you may need to interact with a specific component directly to skip one that conflicts with your environment, to recover one that has entered an error state, or to exclude one that your deployment doesn't require. Use `hm` commands from [`edbctl`](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/edbctl/), the Hybrid Manager CLI, to suspend, resume, or retry a component at runtime. Use the `disabledComponents` field in the `HybridControlPlane` CR to prevent a component from installing.

## Choosing a component management approach

| Approach              | Command / field                | Effect                                    | Reversible?                                   | When to use                                                       |
| --------------------- | ------------------------------ | ----------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| **Temporary suspend** | `edbctl hm suspend-component`  | Pauses a running component                | Yes — use `resume-component`                  | Troubleshooting a failed component; temporarily freeing resources |
| **Retry**             | `edbctl hm retry-component`    | Triggers a fresh install attempt          | N/A                                           | Recovering a component from a transient `failed` state            |
| **Permanent disable** | `disabledComponents` in the CR | Prevents a component from being installed | Yes — remove from the list and reapply the CR | Permanently excluding an optional component from your deployment  |

> **Note**
>
> Suspending a component acts on a component that's already installed. Use `disabledComponents` in the `HybridControlPlane` CR if you want to prevent a component from being installed in the first place.

## Checking component status

Before suspending, retrying, or permanently disabling a component, check its current state:

```shell
edbctl hm status
```

Or inspect the `HybridControlPlane` resource directly:

```shell
kubectl get hybridcontrolplane edbpgai -o yaml
```

Look for the `status.components` section. The state value can be `pending`, `success`, `failed`, or `deleted`:

```yaml
status:
  components:
    - name: upm-istio
      state: success
      version: "1.4.0"
```

## Suspending and resuming a component

Suspending pauses a component that's already running. Don't suspend a component to replace it with your own installation. To have HM use an Istio, cert-manager, Velero, or Prometheus Operator installation you already run, disable HM's component with `disabledComponents` before you install. See [Using your own third-party components](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/).

### Suspend a component

Suspending pauses the component without removing it. Use this command to temporarily stop a component that's conflicting with your environment or consuming resources you need elsewhere.

```shell
edbctl hm suspend-component <component-name>
```

The command prompts for confirmation. To skip the prompt in scripts or CI pipelines, add `--yes`:

```shell
edbctl hm suspend-component <component-name> --yes
```

### Resume a component

Resume brings a suspended component back into service.

```shell
edbctl hm resume-component <component-name>
```

For example:

```shell
edbctl hm resume-component upm-istio
```

## Retrying a failed component

During installation or upgrades, a component may enter a `failed` state due to a transient error, such as an image pull failure or a timing issue. Use `edbctl hm retry-component` to trigger a fresh install attempt without restarting the entire HM deployment.

```shell
edbctl hm retry-component <component-name>
```

For example:

```shell
edbctl hm retry-component upm-istio
```

## Permanently disabling a component

Some components are included in a default scenario but aren't required for all deployments. If your deployment doesn't use a particular optional component, disabling it reduces CPU and memory overhead.

> **Warning**
>
> Component management should be done with careful consideration. Complex interdependencies between components can cause unexpected behavior if components are suspended or disabled without a thorough understanding of your deployment. Using HM scenarios at install time is the recommended approach for excluding components.

### Disable a component

To prevent a component from being installed at all, add it to the `disabledComponents` list in your `HybridControlPlane` manifest and reapply:

```yaml
spec:
  # ...
  disabledComponents:
    - <component-name>
```

Then apply the updated manifest:

```shell
kubectl apply -f hybridmanager.yaml
```

> **Note**
>
> Before disabling any component, verify with your EDB support contact that it's safe to exclude for your deployment. To replace cert-manager, Istio, Velero, or the Prometheus Operator with your own installation, see [Using your own third-party components](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/) for the minimum versions and requirements. On OpenShift, HM automatically disables its own cert-manager component (`upm-cert-manager`) for you, since the platform uses the Red Hat cert-manager Operator instead — see [Verifying the cert-manager dependency](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/openshift_operator_airgapped/#verifying-the-cert-manager-dependency).

### Re-enable a component

To re-enable a disabled component, remove it from `disabledComponents` and reapply the manifest.

## Reference

- [edbctl hybrid-manager suspend-component](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_hybrid_manager/#edbctl-hybrid-manager-suspend-component)
- [edbctl hybrid-manager resume-component](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_hybrid_manager/#edbctl-hybrid-manager-resume-component)
- [edbctl hybrid-manager retry-component](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_hybrid_manager/#edbctl-hybrid-manager-retry-component)
- [edbctl hybrid-manager status](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_hybrid_manager/#edbctl-hybrid-manager-status)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
