---
title: Migrating from bootstrap to operator installation
description: Guide for migrating existing bootstrap installations to the operator-based installation method.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/migrate_bootstrap_to_operator/
lastModified: 2026-12-18T15:37:45-05:00
---

# Migrating from bootstrap to operator installation

Use this guide only if you're upgrading an existing bootstrap installation (HM 1.3.x, or an Innovation Release at 2026.5.1) to HM 1.4. If you installed on 1.4.0, 2026.7, or later versions, you don't need this page. For supported upgrade paths, see [Upgrading Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/upgrading_hm/).

## Overview

If you previously installed Hybrid Manager using the **bootstrap method** (`edbpgai-bootstrap` helm chart with `values.yaml`) and want to migrate to the **operator method** (`edb-hcp-operator` helm chart with `HybridControlPlane` CR), this guide provides the necessary steps.

> **Danger: Critical Warning - Read This First**
>
> **DO NOT use `helm uninstall edbpgai-bootstrap` without following this guide!**
>
> Simply uninstalling the bootstrap **deletes all CRDs (Custom Resource Definitions)**, which will **cascade to delete all your database clusters and destroy your data**. Follow the CRD-preserving migration steps in this guide to avoid data loss.

> **Warning: Important**
>
> You **cannot** directly install the operator helm chart on top of an existing bootstrap installation without first removing the bootstrap deployment.
> Attempting to do so results in Helm ownership conflicts.

## Understanding the migration challenge

### The Helm ownership conflict

If you try to install the operator on top of an existing bootstrap installation, you encounter an error like this:

```
Release "edb-hcp-operator" does not exist. Installing it now.
Error: Unable to continue with install: ServiceAccount "edb-hcp-operator-controller-manager"
in namespace "edbpgai-bootstrap" exists and cannot be imported into the current release:
invalid ownership metadata; annotation validation error: key "meta.helm.sh/release-name"
must equal "edb-hcp-operator": current value is "edbpgai-bootstrap"
```

#### Why this happens

- The bootstrap installation creates Kubernetes resources owned by the `edbpgai-bootstrap` Helm release
- The operator installation tries to create resources owned by the `edb-hcp-operator` Helm release
- Helm prevents one release from taking ownership of another release's resources
- Both installations use overlapping namespaces and resource names

### The CRD deletion problem

> **Danger: Critical**
>
> **DO NOT use `helm uninstall edbpgai-bootstrap`** without preserving CRDs first!
>
> When you uninstall the bootstrap helm chart, it **deletes all Custom Resource Definitions (CRDs)**, which **cascade to delete all your database clusters and custom resources**. This must be avoided so that data is not lost.

The bootstrap installation manages CRDs (Custom Resource Definitions) that define resources like:

- HybridControlPlane
- Preflight
- Postflight

If these CRDs are deleted, Kubernetes automatically deletes **all instances** of these custom resources, rendering your HM platform non-functional.

## Prepare the migration with edbctl

The recommended way to migrate from the bootstrap installation to the operator installation is to use [`edbctl`](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/edbctl/), the Hybrid Manager CLI, with `hm prepare-bootstrap-operator-conversion`. The command does both halves of the migration in a single invocation:

1. **Exports** the current `HybridControlPlane` CR to a local YAML file (defaults to `hybridmanager.yaml`) so you have a starting point for the operator-managed manifest.
2. **Transfers Helm ownership** of the bootstrap-installed resources (CRDs, ClusterRoles, ClusterRoleBindings, Roles, RoleBindings, ServiceAccounts, Services, webhook configurations) from the `edbpgai-bootstrap` release to the `edb-hcp-operator` release, so a subsequent `helm install`/`edbctl hm upgrade-operator` adopts the existing resources cleanly without ownership errors.

CRDs and custom resources are preserved — your database clusters keep running throughout the migration.

> **Note: Minimum edbctl version**
>
> `edbctl hm prepare-bootstrap-operator-conversion` ships in edbctl `1.7.0` and later. Earlier versions require the manual migration path shown in the [Manual migration path](#manual-migration-path) section below.

### Run the conversion

With your kubeconfig pointed at the cluster where the bootstrap-installed HM lives, run:

```bash
edbctl hm prepare-bootstrap-operator-conversion
```

```output title="Output"
Migration prepared. Next steps:
  1. Review the generated CR: hybridmanager.yaml
  2. Install the operator chart for release "edb-hcp-operator" into namespace "edbpgai-bootstrap" — the transfer
     stamped Helm ownership for that namespace, so install there (not elsewhere):
       helm install edb-hcp-operator <chart> -n edbpgai-bootstrap
     or install the latest operator with edbctl:
       edbctl hm upgrade-operator --release-name edb-hcp-operator --namespace edbpgai-bootstrap --registry-uri <uri> --registry-username <user> --registry-password <password>
  3. Apply the reviewed CR: kubectl apply -f hybridmanager.yaml
```

Defaults:

- `--namespace edbpgai-bootstrap` — namespace where the bootstrap release lives.
- `--operator-namespace <same as --namespace>` — namespace the operator chart will be installed into. The ownership transfer stamps this namespace, so the subsequent `helm install`/`edbctl hm upgrade-operator` **must** target it.
- `--source-release edbpgai-bootstrap` — Helm release currently owning the resources.
- `--target-release edb-hcp-operator` — Helm release to transfer ownership to.
- `--output hybridmanager.yaml` — file where the exported CR is written.

Override any of them if your installation uses non-default names. Use `--dry-run` to preview deletions and annotations without changing the cluster.

> **Important**
>
> Review the generated `hybridmanager.yaml` before applying it. In particular:
>
> - **`spec.version`**: derived from the live CR. The operator uses its own versioning scheme — `spec.version` is the HM bootstrap version (e.g., `v1.4.0`), not the operator's own version (`2.0.0` or later from the `2.x` lineage).
> - **`spec.registry.imagePullSecrets`**: each entry needs both `name` and `namespace`; verify they reference the right namespace if you store secrets outside `edbpgai-bootstrap`.
> - **Registry settings**: the exported CR may still carry the deprecated `spec.imageRegistry`, `spec.imagePullSecrets`, and `spec.beaconAgent.provisioning` image discovery fields. They still apply, but move them under `spec.registry`. See [Configuring image discovery](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/image_discovery/#deprecated-registry-fields).

### Next steps after running the command

1. Review the generated `hybridmanager.yaml`.

2. Install (or upgrade to) the operator chart in the namespace the conversion stamped — `edbctl hm upgrade-operator --namespace edbpgai-bootstrap --registry-uri <REGISTRY_URI> --registry-username <USER> --registry-password <PASSWORD>` (auto-discovers the latest operator version from the registry).

3. Apply the reviewed CR: `kubectl apply -f hybridmanager.yaml`. The conversion command already protected these resources, so a later `helm uninstall edbpgai-bootstrap` leaves the CRDs, your `HybridControlPlane` and your database clusters in place.

## Manual migration path

The manual flow below predates `edbctl hm prepare-bootstrap-operator-conversion` and is kept for reference only. Use edbctl `1.7.0` or later instead. If you do use the manual flow, never run `helm uninstall edbpgai-bootstrap` or delete the `edbpgai-bootstrap` namespace afterwards: both can destroy your installation.

### Configuration mapping reference

The following table shows how `values.yaml` fields map to `HybridControlPlane` CR fields, if you need to hand-write the CR from a bootstrap `values.yaml`:

| values.yaml field          | HybridControlPlane field                | Description                                                                                                                                                                            |
| -------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `system`                   | `spec.flavour`                          | Kubernetes distribution (eks, aks, gke, rhos, etc.)                                                                                                                                    |
| `containerRegistryURL`     | `spec.registry.url`                     | Container registry URL                                                                                                                                                                 |
| `bootstrapImageTag`        | `spec.version`                          | HM version to install                                                                                                                                                                  |
| `imagePullSecrets`         | `spec.registry.imagePullSecrets[]`      | Image pull secret references. In `values.yaml` this is a list of secret names (strings). In the CR, each entry requires `name` and `namespace` fields.                                 |
| `disabledComponents`       | `spec.disabledComponents[]`             | Components to disable                                                                                                                                                                  |
| `parameters.global.*`      | `spec.globalParameters`                 | Global configuration parameters                                                                                                                                                        |
| `parameters.<component>.*` | `spec.componentsParameters.<component>` | Component-specific parameters                                                                                                                                                          |
| `beaconServer`             | `spec.beaconServer`                     | Beacon server configuration                                                                                                                                                            |
| `beaconAgent`              | `spec.beaconAgent`                      | Beacon agent configuration                                                                                                                                                             |
| `clusterGroups`            | `spec.clusterGroups`                    | Multi-DC cluster topology                                                                                                                                                              |
| `scenarios`                | `spec.scenarios[]`                      | Installation scenarios (core, dbaas, ai, analytics, pgd, and marketplace). In `values.yaml` this is a comma-separated string (for example, `"core,ai"`). In the CR, it is a YAML list. |
| `resourceAnnotations`      | `spec.resourceAnnotations[]`            | Custom resource annotations                                                                                                                                                            |
| `source.remote`            | `spec.source.remote`                    | Use remote bootstrap image for manifests                                                                                                                                               |

### Convert using the migration script

Use the following script to automatically generate a `HybridControlPlane` CR from your existing `values.yaml`.

**Prerequisites:** `yq` (version 4+) must be installed.

```bash
#!/bin/bash
# convert-values-to-hcp.sh
# Converts a bootstrap values.yaml to a HybridControlPlane Custom Resource manifest.
#
# Usage: ./convert-values-to-hcp.sh <values.yaml> [output-file]
#   If output-file is omitted, prints to stdout.

set -euo pipefail

VALUES_FILE="${1:?Usage: $0 <values.yaml> [output-file]}"
OUTPUT_FILE="${2:-}"

if [ ! -f "$VALUES_FILE" ]; then
  echo "Error: File '$VALUES_FILE' not found." >&2
  exit 1
fi

if ! command -v yq &> /dev/null; then
  echo "Error: 'yq' (v4+) is required. Install from https://github.com/mikefarah/yq" >&2
  exit 1
fi

# Build the HybridControlPlane CR using yq
HCP=$(yq -n '
  .apiVersion = "edbpgai.edb.com/v1alpha1" |
  .kind = "HybridControlPlane" |
  .metadata.name = "edbpgai" |
  .metadata.annotations."biganimal.enterprisedb.io/deletion-protect" = "enabled"
')

# Basic configuration mapping
SYSTEM=$(yq '.system // ""' "$VALUES_FILE")
[ -n "$SYSTEM" ] && HCP=$(echo "$HCP" | yq ".spec.flavour = \"$SYSTEM\"")

REGISTRY=$(yq '.containerRegistryURL // ""' "$VALUES_FILE")
[ -n "$REGISTRY" ] && HCP=$(echo "$HCP" | yq ".spec.registry.url = \"$REGISTRY\"")

VERSION=$(yq '.bootstrapImageTag // ""' "$VALUES_FILE")
[ -n "$VERSION" ] && HCP=$(echo "$HCP" | yq ".spec.version = \"$VERSION\"")

# Source configuration
SOURCE_REMOTE=$(yq '.source.remote // ""' "$VALUES_FILE")
if [ -n "$SOURCE_REMOTE" ] && [ "$SOURCE_REMOTE" = "true" ]; then
  HCP=$(echo "$HCP" | yq ".spec.source.remote = true")
else
  HCP=$(echo "$HCP" | yq ".spec.source.useLocalKustomizations = true")
fi

# Image pull secrets
PULL_SECRETS_COUNT=$(yq '.imagePullSecrets | length // 0' "$VALUES_FILE" 2>/dev/null || echo "0")
if [ "$PULL_SECRETS_COUNT" -gt 0 ]; then
  SECRETS_JSON=$(yq -o=json '.imagePullSecrets | [.[] | select(. != null and . != "") | {"name": ., "namespace": "edbpgai-bootstrap"}]' "$VALUES_FILE")
  HCP=$(echo "$HCP" | yq ".spec.registry.imagePullSecrets = $SECRETS_JSON")
fi

# Global parameters (parameters.global.* -> spec.globalParameters)
GLOBAL_PARAMS=$(yq '.parameters.global // ""' "$VALUES_FILE")
if [ -n "$GLOBAL_PARAMS" ] && [ "$GLOBAL_PARAMS" != "null" ]; then
  HCP=$(echo "$HCP" | yq ".spec.globalParameters = $(yq -o=json '.parameters.global' "$VALUES_FILE")")
  [ -n "$REGISTRY" ] && HCP=$(echo "$HCP" | yq ".spec.globalParameters.CONTAINER_REGISTRY_URL = \"$REGISTRY\"")
  [ -n "$VERSION" ] && HCP=$(echo "$HCP" | yq ".spec.globalParameters.HCP_VERSION = \"$VERSION\"")
fi

# Component-specific parameters (parameters.<component>.* -> spec.componentsParameters.<component>)
COMPONENTS=$(yq '.parameters | keys | .[] | select(. != "global")' "$VALUES_FILE" 2>/dev/null || true)
if [ -n "$COMPONENTS" ]; then
  while IFS= read -r component; do
    HCP=$(echo "$HCP" | yq ".spec.componentsParameters.[\"$component\"] = $(yq -o=json ".parameters.[\"$component\"]" "$VALUES_FILE")")
  done <<< "$COMPONENTS"
fi

# Beacon server configuration
BEACON_SERVER=$(yq '.beaconServer // ""' "$VALUES_FILE")
if [ -n "$BEACON_SERVER" ] && [ "$BEACON_SERVER" != "null" ]; then
  HCP=$(echo "$HCP" | yq ".spec.beaconServer = $(yq -o=json '.beaconServer' "$VALUES_FILE")")
fi

# Beacon agent configuration
BEACON_AGENT=$(yq '.beaconAgent // ""' "$VALUES_FILE")
if [ -n "$BEACON_AGENT" ] && [ "$BEACON_AGENT" != "null" ]; then
  HCP=$(echo "$HCP" | yq ".spec.beaconAgent = $(yq -o=json '.beaconAgent' "$VALUES_FILE")")
fi

# Cluster groups
CLUSTER_GROUPS=$(yq '.clusterGroups // ""' "$VALUES_FILE")
if [ -n "$CLUSTER_GROUPS" ] && [ "$CLUSTER_GROUPS" != "null" ]; then
  HCP=$(echo "$HCP" | yq ".spec.clusterGroups = $(yq -o=json '.clusterGroups' "$VALUES_FILE")")
fi

# Installation scenarios
SCENARIOS=$(yq '.scenarios // ""' "$VALUES_FILE")
if [ -n "$SCENARIOS" ] && [ "$SCENARIOS" != "null" ]; then
  SCENARIOS_JSON=$(echo "$SCENARIOS" | tr ',' '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' | yq -o=json '[.[] | select(. != "")]' -)
  HCP=$(echo "$HCP" | yq ".spec.scenarios = $SCENARIOS_JSON")
fi

# Disabled components
DISABLED=$(yq '.disabledComponents // ""' "$VALUES_FILE")
if [ -n "$DISABLED" ] && [ "$DISABLED" != "null" ]; then
  HCP=$(echo "$HCP" | yq ".spec.disabledComponents = $(yq -o=json '.disabledComponents' "$VALUES_FILE")")
fi

# Resource annotations
ANNOTATIONS=$(yq '.resourceAnnotations // ""' "$VALUES_FILE")
if [ -n "$ANNOTATIONS" ] && [ "$ANNOTATIONS" != "null" ]; then
  HCP=$(echo "$HCP" | yq ".spec.resourceAnnotations = $(yq -o=json '.resourceAnnotations' "$VALUES_FILE")")
fi

# Output
if [ -n "$OUTPUT_FILE" ]; then
  echo "$HCP" > "$OUTPUT_FILE"
  echo "HybridControlPlane CR written to: $OUTPUT_FILE"
else
  echo "$HCP"
fi
```

**Usage:**

```bash
# Print the converted CR to stdout:
chmod +x convert-values-to-hcp.sh
./convert-values-to-hcp.sh values.yaml

# Write to a file:
./convert-values-to-hcp.sh values.yaml hybridmanager.yaml
```

> **Important**
>
> Review the generated manifest carefully before applying it:
>
> - **`spec.version`**: The bootstrap `bootstrapImageTag` may use a different versioning scheme than the operator `spec.version`.
> - **`spec.registry.imagePullSecrets`**: The script assumes all secrets are in the `edbpgai-bootstrap` namespace. Adjust if your secrets are in a different namespace.

Once you have a validated `hybridmanager.yaml`, proceed with the Helm ownership transfer below. You will apply the CR after the transfer is complete.

### Helm ownership transfer (manual)

This approach transfers Helm ownership of existing resources from the `edbpgai-bootstrap` release to the `edb-hcp-operator` release.
This allows the operator to adopt and manage the existing infrastructure without recreating anything.

> **Note**
>
> This method preserves **all resources** (CRDs, RBAC, webhooks, database clusters) and simply changes the Helm ownership annotations. Your database clusters will remain running throughout the migration, and the operator will seamlessly take over management.

#### How it works

The migration works by changing the `meta.helm.sh/release-name` annotation on all resources from `edbpgai-bootstrap` to `edb-hcp-operator`. This tells Helm that these resources now belong to the operator release instead of the bootstrap release.

**Key benefits of this approach:**

1. **No resource deletion** - CRDs, hybridControlPlane, preflight and postflight resources remain intact

2. **No Helm conflicts** - The operator can adopt existing resources without ownership errors

3. **Minimal downtime** - Only the HM operator pods are affected during the transition

4. **Simple rollback** - Can transfer annotations back if needed

5. **Clean migration** - After verification, the bootstrap namespace can be safely removed

**What gets transferred:**

- Custom Resource Definitions (CRDs)
- ClusterRoles and ClusterRoleBindings
- Roles and RoleBindings in the bootstrap namespace
- ServiceAccounts
- Services
- Webhook configurations

#### Prerequisites

- Access to kubectl and helm CLI tools
- `jq` command-line JSON processor installed

The following script performs all migration steps in sequence. You can run it as a single script or execute each step manually.

```bash
#!/bin/bash
set -e

echo "Starting migration from bootstrap to operator installation..."

echo "Step 1: Deleting bootstrap deployments..."
kubectl delete deployments -n edbpgai-bootstrap --all

echo "Step 2: Transferring Helm ownership of ServiceAccount..."
kubectl annotate sa edb-hcp-operator-controller-manager \
  meta.helm.sh/release-name=edb-hcp-operator \
  --overwrite \
  -n edbpgai-bootstrap

echo "Step 3: Transferring Helm ownership of CRDs..."
for line in $(kubectl get crd | grep edbpgai.edb.com | awk '{print $1}'); do
  kubectl annotate crd $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite
done

echo "Step 4: Transferring Helm ownership of ClusterRoles..."
for line in $(kubectl get clusterroles -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate clusterrole $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite
done

echo "Step 5: Transferring Helm ownership of ClusterRoleBindings..."
for line in $(kubectl get clusterrolebindings -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate clusterrolebinding $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite
done

echo "Step 6: Transferring Helm ownership of Roles..."
for line in $(kubectl get roles -n edbpgai-bootstrap -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate role $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite \
    -n edbpgai-bootstrap
done

echo "Step 7: Transferring Helm ownership of RoleBindings..."
for line in $(kubectl get rolebindings -n edbpgai-bootstrap -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate rolebinding $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite \
    -n edbpgai-bootstrap
done

echo "Step 8: Transferring Helm ownership of Services..."
for line in $(kubectl get svc -n edbpgai-bootstrap -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate svc $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite \
    -n edbpgai-bootstrap
done

echo "Step 9: Transferring Helm ownership of Webhook Configurations..."
kubectl annotate mutatingwebhookconfiguration \
  edb-hcp-operator-mutating-webhook-configuration \
  meta.helm.sh/release-name=edb-hcp-operator \
  --overwrite

kubectl annotate validatingwebhookconfiguration \
  edb-hcp-operator-validating-webhook-configuration \
  meta.helm.sh/release-name=edb-hcp-operator \
  --overwrite

echo "migration completed successfully! Now the operator can be installed without conflicts."
```

#### Step 1: Delete bootstrap deployments

Remove all deployments in the bootstrap namespace. This stops the bootstrap controllers:

```bash
# Delete all deployments in the bootstrap namespace
kubectl delete deployments -n edbpgai-bootstrap --all
```

```output title="Output"
deployment.apps "edb-hcp-operator-controller-manager" deleted
deployment.apps "file-server" deleted
```

```bash
# Verify deployments are removed
kubectl get deployments -n edbpgai-bootstrap
```

```output title="Output"
No resources found in edbpgai-bootstrap namespace.
```

> **Success: Safe Operation**
>
> This only removes the running controllers, not the CRDs or custom resources. Your hybrid manager remain untouched.

#### Step 2: Transfer Helm ownership - ServiceAccount

Transfer the service account ownership annotation:

```bash
# Re-annotate the service account to change Helm ownership
kubectl annotate sa edb-hcp-operator-controller-manager \
  meta.helm.sh/release-name=edb-hcp-operator \
  --overwrite \
  -n edbpgai-bootstrap
```

```output title="Output"
serviceaccount/edb-hcp-operator-controller-manager annotated
```

#### Step 3: Transfer Helm ownership - CRDs

Transfer ownership of all CRDs under `edbpgai.edb.com`:

```bash
# Update Helm release annotation for all edbpgai.edb.com CRDs
for line in $(kubectl get crd | grep edbpgai.edb.com | awk '{print $1}'); do
  kubectl annotate crd $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite
done
```

```output title="Output"
customresourcedefinition.apiextensions.k8s.io/hybridcontrolplanes.edbpgai.edb.com annotated
customresourcedefinition.apiextensions.k8s.io/postflights.edbpgai.edb.com annotated
customresourcedefinition.apiextensions.k8s.io/preflights.edbpgai.edb.com annotated
```

```bash
# Verify the annotations were updated
kubectl get crd | grep edbpgai.edb.com | head -5 | while read crd rest; do
  echo "CRD: $crd"
  kubectl get crd $crd -o jsonpath='{.metadata.annotations.meta\.helm\.sh/release-name}'
  echo ""
done
```

```output title="Output"
CRD: hybridcontrolplanes.edbpgai.edb.com
edb-hcp-operator
CRD: postflights.edbpgai.edb.com
edb-hcp-operator
CRD: preflights.edbpgai.edb.com
edb-hcp-operator
```

#### Step 4: Transfer Helm ownership - ClusterRoles

Transfer ownership of ClusterRoles:

```bash
# Update Helm release annotation for ClusterRoles
for line in $(kubectl get clusterroles -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate clusterrole $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite
done
```

```output title="Output"
clusterrole.rbac.authorization.k8s.io/create-hcp annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-hybridcontrolplane-editor-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-hybridcontrolplane-viewer-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-manager-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-metrics-auth-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-metrics-reader annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-postflight-admin-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-postflight-editor-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-postflight-viewer-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-preflight-admin-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-preflight-editor-role annotated
clusterrole.rbac.authorization.k8s.io/edb-hcp-operator-preflight-viewer-role annotated
```

#### Step 5: Transfer Helm ownership - ClusterRoleBindings

Transfer ownership of ClusterRoleBindings:

```bash
# Update Helm release annotation for ClusterRoleBindings
for line in $(kubectl get clusterrolebindings -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate clusterrolebinding $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite
done
```

```output title="Output"
clusterrolebinding.rbac.authorization.k8s.io/create-hcp annotated
clusterrolebinding.rbac.authorization.k8s.io/edb-hcp-operator-manager-rolebinding annotated
clusterrolebinding.rbac.authorization.k8s.io/edb-hcp-operator-metrics-auth-rolebinding annotated
```

#### Step 6: Transfer Helm ownership - Roles

Transfer ownership of Roles in the bootstrap namespace:

```bash
# Update Helm release annotation for Roles
for line in $(kubectl get roles -n edbpgai-bootstrap -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate role $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite \
    -n edbpgai-bootstrap
done
```

```output title="Output"
role.rbac.authorization.k8s.io/edb-hcp-operator-leader-election-role annotated
```

#### Step 7: Transfer Helm ownership - RoleBindings

Transfer ownership of RoleBindings in the bootstrap namespace:

```bash
# Update Helm release annotation for RoleBindings
for line in $(kubectl get rolebindings -n edbpgai-bootstrap -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate rolebinding $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite \
    -n edbpgai-bootstrap
done
```

```output title="Output"
rolebinding.rbac.authorization.k8s.io/edb-hcp-operator-leader-election-rolebinding annotated
```

#### Step 8: Transfer Helm ownership - Services

Transfer ownership of Services in the bootstrap namespace:

```bash
# Update Helm release annotation for Services
for line in $(kubectl get svc -n edbpgai-bootstrap -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edbpgai-bootstrap") | .metadata.name'); do
  kubectl annotate svc $line \
    meta.helm.sh/release-name=edb-hcp-operator \
    --overwrite \
    -n edbpgai-bootstrap
done
```

```output title="Output"
service/edb-hcp-operator-controller-manager-metrics-service annotated
service/edb-hcp-operator-webhook-service annotated
```

#### Step 9: Transfer Helm ownership - Webhook Configurations

Transfer ownership of webhook configurations:

```bash
# Update MutatingWebhookConfiguration
kubectl annotate mutatingwebhookconfiguration \
  edb-hcp-operator-mutating-webhook-configuration \
  meta.helm.sh/release-name=edb-hcp-operator \
  --overwrite
```

```output title="Output"
mutatingwebhookconfiguration.admissionregistration.k8s.io/edb-hcp-operator-mutating-webhook-configuration annotated
```

```bash
# Update ValidatingWebhookConfiguration
kubectl annotate validatingwebhookconfiguration \
  edb-hcp-operator-validating-webhook-configuration \
  meta.helm.sh/release-name=edb-hcp-operator \
  --overwrite
```

```output title="Output"
validatingwebhookconfiguration.admissionregistration.k8s.io/edb-hcp-operator-validating-webhook-configuration annotated
```

#### Step 10: Verify ownership transfer

Verify that resources now have the correct Helm ownership:

```bash
# Check a sample of resources
echo "Checking CRD ownership:"
kubectl get crd | grep edbpgai.edb.com | head -1 | awk '{print $1}' | xargs -I {} \
  kubectl get crd {} -o jsonpath='{.metadata.annotations.meta\.helm\.sh/release-name}'
echo ""

echo "Checking ClusterRole ownership:"
kubectl get clusterroles -o json | \
  jq -r '.items[] | select(.metadata.annotations["meta.helm.sh/release-name"] == "edb-hcp-operator") | .metadata.name' | head -3
```

## Support

If you encounter issues during migration:

- Check the [troubleshooting guide](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/troubleshooting/)
- Contact EDB Support with migration logs and error messages
- Consult EDB Professional Services for complex migration scenarios

## Next steps

After successful migration:

- Review the [operator installation guide](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/install_hm/) for ongoing management
- Learn about [updating HCP configuration](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/install_hm/#managing-the-hybridcontrolplane)
- See [upgrading HM version](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/install_hm/#upgrading-hm-version) using the operator

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
