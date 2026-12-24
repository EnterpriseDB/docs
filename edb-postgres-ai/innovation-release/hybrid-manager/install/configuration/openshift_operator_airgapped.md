---
title: Installing the HM operator on air-gapped OpenShift
description: Install and upgrade the Hybrid Manager operator through OLM/OperatorHub on disconnected or air-gapped OpenShift, either by mirroring the Red Hat certified catalog with oc-mirror or by building your own catalog from the EDB-published bundle.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/openshift_operator_airgapped/
lastModified: 2026-12-18T15:37:45-05:00
---

# Installing the HM operator on air-gapped OpenShift

**Related installation phase:** [Phase 4: Preparing the environment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/environment_prep/)

On OpenShift, the Hybrid Manager (HM) operator (`edb-hcp-operator`) is managed through the Operator Lifecycle Manager (OLM) / OperatorHub. On a **connected** cluster you install it directly from OperatorHub, from the Red Hat certified-operators catalog — nothing custom is required.

This page covers **disconnected or air-gapped (restricted-egress) OpenShift**, where the public certified catalog isn't reachable and the operator must be served from a registry you host. There are two supported approaches, described below. A Helm-based install is also a valid path on OpenShift — see [Install the EDB Postgres AI Operator](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/install_hm/#install-the-edb-postgres-ai-operator).

### Choosing an approach

| Approach                                                           | Use when                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A — Mirror the Red Hat certified catalog** (with `oc mirror` v2) | Your cluster already follows Red Hat's disconnected-mirroring workflow. The HM operator is mirrored the same way you mirror the OpenShift release payload and every other operator. **This is the recommended path when you consume the Red Hat certified catalog.** |
| **B — Build your own catalog from the EDB bundle**                 | Your security policy doesn't allow consuming Red Hat catalogs/registries, or you don't run an `oc mirror` workflow. You assemble a File-Based Catalog (FBC) from EDB's published bundle image and host it in your own registry.                                      |

Both approaches install the operator via OLM, so it appears in the OpenShift console and its lifecycle (install, upgrade) is OperatorHub-managed.

---

### Prerequisites

- A working OpenShift **4.18+** cluster you can `oc` against, with cluster-admin.
- A container registry your cluster can pull from (referred to throughout this page as `<your-registry>`).
- `oc` and, depending on the approach, the [`oc-mirror` plugin v2](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/disconnected_environments/about-installing-oc-mirror-v2) (approach A) or the [`opm` CLI](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/cli_tools/opm-cli) plus a container build tool (approach B).
- The HM **platform images** (the data-plane container images the operator deploys) synced into `<your-registry>`. These aren't part of any operator catalog; sync them as described in [Syncing images to a local private registry](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/sync_images/).
- **cert-manager (required)** — Install the Red Hat cert-manager Operator from the catalog with the **All namespaces** install mode (an empty `spec` on its `OperatorGroup`) before installing the HM operator. The HM operator bundle declares a dependency on `cert-manager.io/v1` `Certificate`, and OLM reuses a cluster-wide cert-manager only if it's already `AllNamespaces` — see [Verifying the cert-manager dependency](#verifying-the-cert-manager-dependency). A namespace-scoped (`OwnNamespace`) cert-manager isn't a supported starting state. EDB hasn't verified what OLM does in that case — if you hit this, contact EDB support rather than working around it.
- **Registry allow-list (if your cluster restricts pulls)** — if `registrySources.allowedRegistries` is set, add `docker.enterprisedb.com` to it, plus `registry.connect.redhat.com` if you use approach A. Keep `<your-registry>` and OpenShift's own registries (`registry.redhat.io`, `quay.io`, and `image-registry.openshift-image-registry.svc:5000`) on the list too. An `ImageDigestMirrorSet` redirects where an image is fetched from, not the reference in the pod spec, which still reads `docker.enterprisedb.com/pgai-platform/...`. The allowlist is enforced against that name.
- **Istio Service Mesh (shared clusters only)** — HM deploys Istio Service Mesh as one of its own included components, not as an external operator. A cluster that already runs its own Istio Service Mesh is a shared cluster, not a dedicated one — see [Checking for a pre-existing Istio Service Mesh](#checking-for-a-pre-existing-istio-service-mesh).

---

## Approach A — Mirror the Red Hat certified catalog with oc-mirror

EDB publishes `edb-hcp-operator` to the Red Hat **certified-operators** catalog, so a disconnected cluster mirrors it with the same `oc mirror` v2 workflow it already uses for OpenShift and other operators.

### 1. Add the operator to your ImageSetConfiguration

Add `edb-hcp-operator` — plus the HM operator dependencies you need — to your `ImageSetConfiguration`. The catalog tag matches your cluster's OpenShift minor version (`v4.22` is the example used throughout this page). Confirm each operator's channel for your OpenShift version in OperatorHub, as channels vary:

```yaml
mirror:
  operators:
  - catalog: registry.redhat.io/redhat/redhat-operator-index:v4.22
    packages:
    - name: openshift-cert-manager-operator   # required — install AllNamespaces before the HM operator
      channels:
      - name: stable-v1
    - name: nfd                               # AI scenario only
      channels:
      - name: stable
  - catalog: registry.redhat.io/redhat/certified-operator-index:v4.22
    packages:
    - name: edb-hcp-operator
      channels:
      - name: stable
    - name: gpu-operator-certified            # AI scenario only
      channels:
      - name: v26.3
```

With only a channel specified, `oc mirror` mirrors the current head of that channel; to pin or bound versions, add `minVersion`/`maxVersion`. Omit `nfd` and `gpu-operator-certified` unless you're enabling the AI scenario (see [Operators HM installs during deployment](#operators-hm-installs-during-deployment)).

### 2. Disable signature mirroring for the partner registry

`oc-mirror` v2 mirrors cosign signatures by default, but Red Hat doesn't publish signatures for certified/partner content on `registry.connect.redhat.com` (where the operator bundle lives). Mirroring therefore fails on a missing signature unless you disable signature mirroring **for that registry only** — a supported, [documented](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/disconnected_environments/about-installing-oc-mirror-v2#oc-mirror-signature-mirroring_about-installing-oc-mirror-v2) setting. Create the following file in `/etc/containers/registries.d/` on the host running `oc mirror`:

```yaml
# /etc/containers/registries.d/registry.connect.redhat.com.yaml
docker:
  registry.connect.redhat.com:
    use-sigstore-attachments: false
```

Signature mirroring stays enabled for `registry.redhat.io` and the OpenShift release payload.

> **Note**
>
> The operator's runtime images are referenced at `docker.enterprisedb.com/pgai-platform/...`. Add your [EDB Repos 2.0 token](https://www.enterprisedb.com/docs/repos/getting_started/) (username `pgai-platform`) for that registry to the pull secret `oc mirror` uses (for example `~/.docker/config.json`) so it can mirror them. `oc mirror` then generates the `ImageDigestMirrorSet` (IDMS) that redirects those references to `<your-registry>`.

### 3. Run oc mirror and apply the generated resources

Run `oc mirror` as usual. Alongside the mirrored images it generates cluster resources under `working-dir/cluster-resources/` — a `CatalogSource` and one or more `ImageDigestMirrorSet` objects. Apply them:

```bash
oc apply -f working-dir/cluster-resources/
```

Confirm the operator appears in the catalog:

```bash
oc get packagemanifest edb-hcp-operator -n openshift-marketplace
```

### 4. Install the operator

Create an `OperatorGroup` and `Subscription` (or install from the OpenShift console) — see [Install the operator](#install-the-operator) below. `oc mirror` generates the `CatalogSource` (typically named `cs-certified-operator-index-...`), so use that name as the Subscription `source`.

---

## Approach B — Build your own catalog from the EDB bundle

Use this when you can't or won't consume Red Hat catalogs. EDB publishes one bundle image per certified operator release, which you assemble into an FBC catalog hosted in your own registry.

### 1. Get the bundle (and platform) images into your registry

[Syncing images to a local private registry](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/sync_images/) copies the operator **bundle** image, the operator manager image, the operator Helm chart, and the HM platform images for a given HM version into `<your-registry>` in one step, preserving digests. That's the simplest way to get everything the install needs.

To mirror a **specific bundle version** manually instead — for example an older release you want to keep in the catalog's upgrade graph — copy it with `skopeo` (authenticating to `docker.enterprisedb.com` with your [EDB Repos 2.0 token](https://www.enterprisedb.com/docs/repos/getting_started/), username `pgai-platform`), preserving digests:

```bash
skopeo copy --all --preserve-digests \
  docker://docker.enterprisedb.com/pgai-platform/edb-hcp-operator/bundle:v2.0.0 \
  docker://<your-registry>/edb-hcp-operator/bundle:v2.0.0
```

The bundle's ClusterServiceVersion (CSV) references the operator manager and platform images by digest at `docker.enterprisedb.com/pgai-platform/...`; those must also be present in `<your-registry>` (which the Syncing images step ensures).

### 2. Assemble an FBC catalog

```bash
mkdir -p /tmp/edb-catalog/edb-hcp-operator
cd /tmp/edb-catalog

cat > edb-hcp-operator/index.yaml <<'EOF'
---
schema: olm.package
name: edb-hcp-operator
defaultChannel: stable
---
schema: olm.channel
package: edb-hcp-operator
name: stable
entries:
  - name: edb-hcp-operator.v2.0.0
EOF

opm render <your-registry>/edb-hcp-operator/bundle:v2.0.0 -o yaml >> edb-hcp-operator/index.yaml
opm validate edb-hcp-operator/
```

> **Note**
>
> If `<your-registry>` uses a self-signed certificate, add `--skip-tls-verify` to `opm render` (and `--tls-verify=false` to the build/push commands below), or make sure the registry's CA is trusted on the host running these commands.

The `entries` list is the channel's upgrade graph; with a single version it's just the channel head (see [Upgrading](#upgrading)).

### 3. Build and push the catalog image

Generate the Dockerfile, then build and push the catalog image. With `docker buildx` (multi-arch):

```bash
opm generate dockerfile edb-hcp-operator

docker buildx build --platform linux/amd64,linux/arm64 \
  -f edb-hcp-operator.Dockerfile \
  -t <your-registry>/edb-hcp-operator/catalog:latest \
  . --push
```

Or with `podman` (single-arch shown; for multi-arch build per-arch and combine with `podman manifest`, or use `docker buildx`):

```bash
opm generate dockerfile edb-hcp-operator

podman build -f edb-hcp-operator.Dockerfile \
  -t <your-registry>/edb-hcp-operator/catalog:latest .
podman push <your-registry>/edb-hcp-operator/catalog:latest
```

### 4. Redirect the EDB image references

Because the bundle's CSV references images at `docker.enterprisedb.com/pgai-platform/...` by digest, redirect those pulls to your registry with an `ImageDigestMirrorSet`:

```yaml
apiVersion: config.openshift.io/v1
kind: ImageDigestMirrorSet
metadata:
  name: edb-hcp-operator-mirror
spec:
  imageDigestMirrors:
  - source: docker.enterprisedb.com/pgai-platform
    mirrors:
    - <your-registry>
```

> **Note**
>
> Creating an `ImageDigestMirrorSet` is non-disruptive: the Machine Config Operator applies a `registries.conf` change via a rolling CRI-O restart — it **doesn't** drain or reboot nodes (per the [OCP 4.22 docs](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/images/image-configuration-classic#images-configuration-registry-mirror_image-configuration)). Modifying or deleting an existing IDMS, or any `ImageTagMirrorSet`, does drain and reboot.

Apply a `CatalogSource` pointing at your catalog image:

```yaml
apiVersion: operators.coreos.com/v1alpha1
kind: CatalogSource
metadata:
  name: edb-hcp-operator
  namespace: openshift-marketplace
spec:
  sourceType: grpc
  image: <your-registry>/edb-hcp-operator/catalog:latest
  displayName: HM Operator
  publisher: EnterpriseDB
  updateStrategy:
    registryPoll:
      interval: 10m
```

---

## Install the operator

Give the cluster pull access to `<your-registry>` (merge its credentials into the global pull secret), then create an `OperatorGroup` and `Subscription`:

```bash
oc get secret/pull-secret -n openshift-config -o jsonpath='{.data.\.dockerconfigjson}' | base64 -d > /tmp/pull-secret.json
oc registry login --registry="<your-registry>" --auth-basic="<user>:<password>" --to=/tmp/pull-secret.json
oc set data secret/pull-secret -n openshift-config --from-file=.dockerconfigjson=/tmp/pull-secret.json
```

Set the Subscription `source` to the name of your `CatalogSource`: **`edb-hcp-operator`** if you created it in approach B, or the `oc mirror`–generated name (for example `cs-certified-operator-index-v4-22`, matching your OpenShift version) in approach A.

```yaml
apiVersion: project.openshift.io/v1
kind: Project
metadata:
  name: edb-hcp-operator-system
---
apiVersion: operators.coreos.com/v1
kind: OperatorGroup
metadata:
  name: edb-hcp-operator-group
  namespace: edb-hcp-operator-system
spec: {}
---
apiVersion: operators.coreos.com/v1alpha1
kind: Subscription
metadata:
  name: edb-hcp-operator
  namespace: edb-hcp-operator-system
spec:
  channel: stable
  installPlanApproval: Automatic
  name: edb-hcp-operator
  source: edb-hcp-operator            # your CatalogSource name (see above)
  sourceNamespace: openshift-marketplace
```

Watch the install and confirm the CSV reaches `Succeeded`:

```bash
oc get csv -n edb-hcp-operator-system -w
```

### Verifying the cert-manager dependency

Installing the HM operator also creates a second Subscription for its cert-manager dependency. If a cluster-wide (`AllNamespaces`) cert-manager already exists, OLM reuses it — no new cert-manager is actually installed, and the existing one is untouched.

Confirm this with:

```bash
oc get subscription -n edb-hcp-operator-system
```

Expected output — two Subscriptions, one for the HM operator and one for the cert-manager dependency:

```
NAME                                                                               PACKAGE                           SOURCE                CHANNEL
edb-hcp-operator                                                                   edb-hcp-operator                  certified-operators   stable
openshift-cert-manager-operator-stable-v1-redhat-operators-openshift-marketplace   openshift-cert-manager-operator   redhat-operators      stable-v1
```

On an air-gapped cluster, `SOURCE` and the cert-manager Subscription's name show your mirrored catalog names instead.

Then check the resulting ClusterServiceVersions:

```bash
oc get csv -n edb-hcp-operator-system -o custom-columns='NAME:.metadata.name,REASON:.status.reason,OPERATOR-NAMESPACE:.metadata.annotations.olm\.operatorNamespace'
```

```
NAME                            REASON             OPERATOR-NAMESPACE
cert-manager-operator.v1.20.0   Copied             cert-manager-operator
edb-hcp-operator.v2.x.y         InstallSucceeded   edb-hcp-operator-system
```

A `REASON` of `Copied` is the expected, healthy result: it confirms OLM detected your pre-installed, cluster-wide cert-manager Operator (see [Prerequisites](#prerequisites)) and reused it instead of installing a second one — you don't need to do anything else. `OPERATOR-NAMESPACE` is where the operator actually runs; `cert-manager-operator` is only Red Hat's suggested name, so read it from this column. Deleting the cert-manager Subscription is harmless, but OLM recreates it the next time the HM operator is installed or upgraded.

If the cert-manager CSV's `REASON` shows anything other than `Copied` (for example `InstallSucceeded`), OLM didn't detect an existing `AllNamespaces` cert-manager and installed its own instead. Check whether a cert-manager Operator is already running elsewhere in the cluster: if it is, you now have two independent cert-manager installs, which can conflict — reinstall your existing one with the **All namespaces** install mode (see [Prerequisites](#prerequisites)) so OLM reuses it on the next operator install or upgrade. If you don't already run cert-manager elsewhere, the freshly installed one works on its own, but its lifecycle is now tied to the HM operator's dependency instead of a catalog entry you manage directly.

> **Note**
>
> HM automatically disables its own bundled cert-manager component (`upm-cert-manager`) on OpenShift, since the Red Hat cert-manager Operator serves this role instead. You don't need to set this yourself. The operator writes the setting into the `HybridControlPlane` CR when applied, so you can confirm it with:
>
> ```bash
> oc get hybridcontrolplane edbpgai -o jsonpath='{.spec.disabledComponents}'
>
> `upm-cert-manager` is the cert-manager that HM deploys itself on other platforms (EKS, AKS, GKE, RKE2). It isn't the Red Hat cert-manager Operator described above.
>
> HM looks for cert-manager in the namespace set by `spec.componentsParameters.upm-trust-manager.cert_manager_namespace` on the `HybridControlPlane` CR, which defaults to `cert-manager`. Red Hat's cert-manager Operator always runs cert-manager itself in that namespace, whatever namespace the operator is installed in, so on OpenShift you don't need to set it.
> ```

---

## Checking for a pre-existing Istio Service Mesh

A **dedicated cluster** is the only officially supported installation model for HM. If a cluster already has its own Istio Service Mesh installed — commonly the case on a shared cluster running other workloads — that's a conflict: HM deploys its own included Istio Service Mesh, and the two can't coexist as installed.

Identify a pre-existing Istio Service Mesh before installing by completing the pre-install customer survey during [Phase 4: Preparing the environment](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/install_guide/environment_prep/). As a manual fallback, check the cluster directly:

```bash
kubectl get ns | grep istio
kubectl get pods -A | grep istio
```

If either command returns results, disable HM's own Istio Service Mesh component before installing by adding this to the `HybridControlPlane` custom resource:

```yaml
disabledComponents:
 - upm-istio
```

HM still requires the `istio-system` namespace for its gateway, even with its own Istio Service Mesh component disabled.

> **Note**
>
> Installing HM alongside a pre-existing Istio Service Mesh isn't a supported configuration — a dedicated cluster is the only supported model. It can still work in practice, but shared clusters can carry arbitrary workloads and configurations, and Istio Service Mesh itself can be configured in different ways (for example, excluded namespaces), so success can't be guaranteed. Depending on the existing Istio Service Mesh configuration, additional network policies may also be required.

---

## Operators HM installs during deployment

> **Warning: Not available in Hybrid Manager 2026.10.1 and later**
>
> The `ai` scenario, including model serving, GPU scheduling, and Inference Services, isn't available in Hybrid Manager 2026.10.1 and later. It's expected to return in a future release. Agent Studio (Langflow) and Pipeline Designer were permanently removed.

If you enable the **AI scenario** (GPU/AI workloads), HM — once running — installs two more OpenShift operators through OperatorHub, with automatic approval:

- **Node Feature Discovery (`nfd`)** — from the `redhat-operators` catalog (namespace `openshift-nfd`).
- **NVIDIA GPU Operator (`gpu-operator-certified`)** — from the `certified-operators` catalog (namespace `nvidia-gpu-operator`).

On disconnected/air-gapped OpenShift these must already be **mirrored into your environment** (the same way as the HM operator), or the HM deployment **hangs** waiting for them to install. Mirroring is sufficient — HM approves the installs automatically — but **pre-installing them from the catalog beforehand is a good reliability step** that avoids having to triage a stuck deployment. They come from the Red Hat catalogs regardless of how you installed the HM operator: approach B only changes where the _EDB_ operator comes from, not `nfd`/`gpu-operator-certified`.

> **Note**
>
> `nfd` and `gpu-operator-certified` are needed **only if you enable the AI scenario**. A deployment without GPU/AI workloads doesn't require them, and they can be left out of the mirror set.

---

## Upgrading

**Approach A.** Re-run `oc mirror`: it mirrors the current head of the `stable` channel, so a newly published release is picked up automatically, then re-apply the generated resources. To control exactly which versions are mirrored, set `minVersion`/`maxVersion` on the package or channel in your `ImageSetConfiguration`. OLM upgrades along the certified catalog's upgrade graph — the same workflow you run for every other operator.

**Approach B.** Add the new release to your catalog. For example, to move from `2.0.0` to a future `2.1.0`:

1. Get the new bundle (and its images) into `<your-registry>` — re-run [Syncing images](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/sync_images/) for the new HM version, or `skopeo copy` the specific bundle.

2. Add it to the channel with a `replaces:` edge to the previous version and append its rendered bundle:

   ```yaml
   entries:
     - name: edb-hcp-operator.v2.0.0
     - name: edb-hcp-operator.v2.1.0
       replaces: edb-hcp-operator.v2.0.0
   ```

   ```bash
   opm render <your-registry>/edb-hcp-operator/bundle:v2.1.0 -o yaml >> edb-hcp-operator/index.yaml
   opm validate edb-hcp-operator/
   ```

3. Rebuild and push the catalog image (step 3 above), then re-apply. Within the `CatalogSource` poll interval OLM detects the new version and (with `installPlanApproval: Automatic`) applies the upgrade.

> **Note: Air-gapped HM version changes**
>
> The operator upgrades independently of the HM platform version. When you change the HM version itself (the `HybridControlPlane` spec), the release-tagged platform images for the new version — including the `bootstrap` image the operator deploys — must already be present in `<your-registry>`. Sync them first (see [Syncing images to a local private registry](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/sync_images/)); a missing version-tagged image surfaces as an `ImagePullBackOff`.

---

## Troubleshooting

- **CatalogSource pod stuck `CONNECTING`** — The catalog image isn't being pulled. Verify the global pull secret includes credentials for `<your-registry>`.
- **Operator or platform pod `ImagePullBackOff`** — The bundle references images at `docker.enterprisedb.com/pgai-platform/...`; confirm the `ImageDigestMirrorSet` redirects that source to `<your-registry>` and that the images (including the platform images and, for HM version changes, the `bootstrap` image) are actually mirrored there.
- **cert-manager-related install issues** — Confirm cert-manager is installed with the **All namespaces** install mode (see [Prerequisites](#prerequisites)). If you're seeing unexpected behavior beyond this, contact EDB support.
- **`oc mirror` fails on `registry.connect.redhat.com` signatures** (approach A) — Apply the `use-sigstore-attachments: false` registries.d file from [step 2](#2-disable-signature-mirroring-for-the-partner-registry).
- **`SignatureValidationFailed: ... Source image rejected ... rejected by policy`** — Despite the reason name, this isn't a signing problem: `rejected by policy` means the image's registry isn't in `registrySources.allowedRegistries`. Run `oc get image.config.openshift.io/cluster -o yaml` and confirm `docker.enterprisedb.com` is allow-listed, not just `<your-registry>`. See [Prerequisites](#prerequisites) for why the source registry has to be listed even though the `ImageDigestMirrorSet` redirects the actual pull.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
