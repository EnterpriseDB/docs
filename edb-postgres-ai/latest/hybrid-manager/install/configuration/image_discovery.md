---
title: Configuring image discovery
description: Configure the HM-internal beacon agent to automatically discover and register available Postgres container images from your private registry.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/image_discovery/
lastModified: 2026-12-18T15:31:19-05:00
---

# Configuring image discovery

**Related installation phase:** [Phase 4: Preparing the Environment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/)

### Prerequisites

- [**Synced images to your local container registry**](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/sync_images/) (Completed) - You must have a private registry populated with EDB images.

- **Registry Compliance:** Your registry must be [OCI compliant](https://github.com/opencontainers/distribution-spec).

- **Permissions:** Access to configure IAM roles (AWS/GCP) or Registry Access Control (On-Prem).

---

## Overview

**Image discovery** is a background process running within the **HM-internal beacon agent**.
It connects to your private container registry, scans for available Postgres versions (tags), and registers them in the Hybrid Manager (HM).

Image discovery ensures that when you sync new database versions to your registry, they automatically become available for your users to provision without manual intervention.

## Configure image discovery

To enable this feature, you must tell HM where your registry is and how to reach it.

All of the container registry settings of a `HybridControlPlane` live under a single `spec.registry` block:

- `spec.registry.url` and `spec.registry.imagePullSecrets` for pulling the HM images
- `spec.registry.tls` for the trust used to reach the registry
- `spec.registry.discovery` for image discovery itself

Edit your `HybridControlPlane` CR to add the image discovery settings under `spec.registry`:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  registry:
    # The registry the HM images are pulled from. Image discovery scans this
    # same registry unless you set spec.registry.discovery.url.
    url: "<your-private-registry-uri>"
    imagePullSecrets:
      - name: edb-cred
        namespace: edbpgai-bootstrap
    discovery:
      enabled: true
      provider: "oci"
      authenticationType: "token"
      credentialsSecretName: "edb-cred"
    tls:
      # Optional: PEM-encoded CA certificate to verify a private-CA registry over HTTPS
      caCerts: |
        -----BEGIN CERTIFICATE-----
        <your-private-CA-certificate>
        -----END CERTIFICATE-----
      # Keep false; to trust a private or internal CA, set caCerts above
      dangerousSkipTLSVerify: false
```

Apply the updated CR:

```bash
kubectl apply -f hybridmanager.yaml
```

> **Note: Operator version**
>
> `spec.registry` requires HM operator 2.2.0 or later. For the operator version that each HM release requires, see the [operator compatibility matrix](https://www.enterprisedb.com/docs/hm-operator/latest/compatibility_matrix/).

### Deprecated registry fields

The registry fields that `spec.registry` replaces are deprecated. An existing manifest keeps working unchanged where the corresponding `spec.registry` value is unset, but applying it returns an admission warning naming the field to use instead. A future API version removes the deprecated fields. A value under `spec.registry` takes precedence over its older counterpart.

| Deprecated field                                                               | Use instead                                     |
| :----------------------------------------------------------------------------- | :---------------------------------------------- |
| `spec.imageRegistry`                                                           | `spec.registry.url`                             |
| `spec.imagePullSecrets`                                                        | `spec.registry.imagePullSecrets`                |
| `spec.beaconAgent.provisioning.imageDiscovery`                                 | `spec.registry.discovery.enabled`               |
| `spec.beaconAgent.provisioning.imagesetDiscoveryContainerRegistryURL`          | `spec.registry.discovery.url`                   |
| `spec.beaconAgent.provisioning.imagesetDiscoveryContainerRegistryProvider`     | `spec.registry.discovery.provider`              |
| `spec.beaconAgent.provisioning.imagesetDiscoveryAuthenticationType`            | `spec.registry.discovery.authenticationType`    |
| `spec.componentsParameters.upm-beacon.image_discovery_credentials_secret_name` | `spec.registry.discovery.credentialsSecretName` |
| `spec.beaconAgent.provisioning.imagesetDiscoveryCACerts`                       | `spec.registry.tls.caCerts`                     |
| `spec.componentsParameters.upm-beacon.imageset_discovery_ca_certs`             | `spec.registry.tls.caCerts`                     |
| `spec.kappController.caCerts`                                                  | `spec.registry.tls.caCerts`                     |
| `spec.beaconAgent.provisioning.imagesetDiscoveryAllowInsecureRegistry`         | `spec.registry.tls.dangerousSkipTLSVerify`      |
| `spec.kappController.dangerousSkipTLSVerify`                                   | `spec.registry.tls.dangerousSkipTLSVerify`      |

When you point at an [in-cluster registry](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/in_cluster_registry/) with `spec.hmRegistryRef`, the operator populates `spec.registry.url`, `spec.registry.tls.dangerousSkipTLSVerify`, and the `spec.registry.discovery` URL, provider, and authentication type for you.

### discovery.enabled

This boolean option enables or disables the image discovery feature.
It defaults to `false`.

### discovery.url

This option specifies the URL of the container registry to scan for Postgres images.

It's optional. When it's unset, discovery scans the registry that pulls the HM images (`spec.registry.url`), including its path if it has one. Set it to scan a different registry, or only part of one.

For registries that use the `oci` provider, the URL can be the host only or the host plus a path:

- Host only (for example, `myregistry.azurecr.io`): discovery scans every repository in the registry.
- Host plus a path (for example, `harbor.example.com/<project>`): discovery scans only the repositories under that path.

EDB Repo 2.0 also uses the `oci` provider, but its URL must include the `/pgai-platform` path. With the host only, discovery finds no images and doesn't report an error.

GitLab and JFrog Artifactory use their own providers, with their own URL rules (see the notes after the table).

The discovery URL for each registry provider:

| Registry provider                                                                               | Discovery URL                                                     | Example                                        |
| :---------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- | :--------------------------------------------- |
| [EDB Repo 2.0](https://www.enterprisedb.com/docs/repos/)                                        | `docker.enterprisedb.com/pgai-platform`                           | `docker.enterprisedb.com/pgai-platform`        |
| [Azure Container Registry (ACR)](https://azure.microsoft.com/en-us/products/container-registry) | `<registry-name>.azurecr.io[/<path>]`                             | `myregistry.azurecr.io`                        |
| [Amazon Elastic Container Registry (ECR)](https://aws.amazon.com/ecr/)                          | `<aws-account-id>.dkr.ecr.<aws-region-id>.amazonaws.com[/<path>]` | `123456079902.dkr.ecr.us-east-1.amazonaws.com` |
| [Google Artifact Registry (GAR)](https://cloud.google.com/artifact-registry/docs)               | `<gcp-region-id>-docker.pkg.dev[/<path>]`                         | `us-east1-docker.pkg.dev`                      |
| [GitLab Container Registry](https://docs.gitlab.com/user/packages/container_registry/)          | `registry.gitlab.com[/<namespace>]`                               | `registry.gitlab.com/my-group`                 |
| [JFrog Artifactory](https://jfrog.com/artifactory/)                                             | `<artifactory-host>/<repo-key>`                                   | `mycompany.jfrog.io/docker-local`              |
| [Harbor Registry](https://goharbor.io/)                                                         | `<harbor-host>[/<project>]`                                       | `harbor.example.com/my-project`                |
| [Red Hat Quay](https://www.redhat.com/en/technologies/cloud-computing/quay)                     | `<quay-host>[/<organization>]`                                    | `quay.example.com/my-org`                      |
| [MicroK8s Built-in Registry](https://canonical.com/microk8s/docs/registry-built-in)             | `localhost:32000`                                                 | `localhost:32000`                              |

> **Note**
>
> - **GitLab:** Only `gitlab.com` is supported. The namespace is optional and can be a group, a subgroup at any depth, or a project, for example `registry.gitlab.com/my-group/my-subgroup`. Without a namespace, discovery scans every repository the token can see. With one, it scans only the repositories under it.
>
> - **JFrog Artifactory:** The repository key is required. You can also use the API URL, `<artifactory-host>/artifactory/api/docker/<repo-key>`. Only the default `/artifactory` context path is supported.
>
> - **Harbor:** We recommend including the project. With the host only, the account must be able to list the whole registry, such as a system robot account that can read the catalog. A project robot account can't.
>
> - **Red Hat Quay:** The organization is optional. Quay filters its catalog to the repositories the account can read, so an organization robot account with read access to the organization's repositories works with or without the organization in the URL, and needs no extra catalog permission. With the organization, discovery scans only the repositories under it.
>
> - **Harbor and Red Hat Quay:** With the host only, repository names include the project or organization, for example `my-project/edb-postgres-advanced`, so write any custom [repository rules](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/image-management/manage-repositories/) to match them.

If `spec.registry.url` uses a path (for example, a Harbor project path), pass only the registry host to `edbctl image-pull-secret create --registry` (for example `harbor.example.com`, not `harbor.example.com/<project>`). A host-only entry in your credentials secret works for every provider, including GitLab and JFrog Artifactory — for example, the secret entry is `mycompany.jfrog.io`, not `mycompany.jfrog.io/docker-local`.

### discovery.provider

This option defines the provider for the registry that discovery scans. It defaults to `oci`.

| Provider | Description                                                                                                                                                                          |
| :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oci`    | Set this if your container registry provider is fully [OCI compliant](https://github.com/opencontainers/distribution-spec/blob/main/spec.md), including the `/v2/_catalog` endpoint. |
| `gitlab` | Set this if your container registry provider is [GitLab Container Registry](https://docs.gitlab.com/user/packages/container_registry/).                                              |
| `jfrog`  | Set this if your container registry provider is [JFrog Artifactory](https://jfrog.com/artifactory/). Requires HM 1.5 or later.                                                       |

The recommended provider value per registry provider is as follows:

| Registry provider                                                                               | Provider value |
| :---------------------------------------------------------------------------------------------- | :------------- |
| [EDB Repo 2.0](https://www.enterprisedb.com/docs/repos/)                                        | `oci`          |
| [Azure Container Registry (ACR)](https://azure.microsoft.com/en-us/products/container-registry) | `oci`          |
| [Amazon Elastic Container Registry (ECR)](https://aws.amazon.com/ecr/)                          | `oci`          |
| [Google Artifact Registry (GAR)](https://cloud.google.com/artifact-registry/docs)               | `oci`          |
| [GitLab Container Registry](https://docs.gitlab.com/user/packages/container_registry/)          | `gitlab`       |
| [JFrog Artifactory](https://jfrog.com/artifactory/)                                             | `jfrog`        |
| [Harbor Registry](https://goharbor.io/)                                                         | `oci`          |
| [Red Hat Quay](https://www.redhat.com/en/technologies/cloud-computing/quay)                     | `oci`          |
| [MicroK8s Built-in Registry](https://canonical.com/microk8s/docs/registry-built-in)             | `oci`          |

### discovery.authenticationType

This option indicates the type of authentication to use when connecting to the registry during image discovery.

The supported authentication types by registry provider are as follows:

| Registry provider                                                                               | Supported                          | Recommended            |
| :---------------------------------------------------------------------------------------------- | :--------------------------------- | :--------------------- |
| [EDB Repo 2.0](https://www.enterprisedb.com/docs/repos/)                                        | `token`                            | `token`                |
| [Azure Container Registry (ACR)](https://azure.microsoft.com/en-us/products/container-registry) | `token`, `basic`                   | `token`                |
| [Amazon Elastic Container Registry (ECR)](https://aws.amazon.com/ecr/)                          | `eks_managed_identity`             | `eks_managed_identity` |
| [Google Artifact Registry (GAR)](https://cloud.google.com/artifact-registry/docs)               | `token`, `basic`                   | `basic`                |
| [GitLab Container Registry](https://docs.gitlab.com/user/packages/container_registry/)          | `basic`, `token` (same as `basic`) | `basic`                |
| [JFrog Artifactory](https://jfrog.com/artifactory/)                                             | `basic`, `token` (same as `basic`) | `basic`                |
| [Harbor Registry](https://goharbor.io/)                                                         | `basic`                            | `basic`                |
| [Red Hat Quay](https://www.redhat.com/en/technologies/cloud-computing/quay)                     | `basic`, `token` (same as `basic`) | `basic`                |
| [MicroK8s Built-in Registry](https://canonical.com/microk8s/docs/registry-built-in)             | `none`                             | `none`                 |

### discovery.credentialsSecretName

This value is the name of the Kubernetes secret containing the credentials of the registry used for image discovery.
Defaults to `edb-cred`.

### tls.caCerts

Use this option to have HM trust a container registry that's served with a certificate signed by a private or internal certificate authority (CA), without disabling certificate validation.

Provide the CA as an inline, PEM-encoded certificate bundle. When this option is set and `dangerousSkipTLSVerify` is `false`, HM verifies the CA in addition to the system trust store, and the connection uses TLS 1.2 or later.

This is the recommended way to reach a private-CA registry over HTTPS in regulated or air-gapped environments that must use HTTPS and can't enable insecure mode.

You supply the CA once, and both consumers that contact the registry from inside HM use it: the HM-internal beacon agent scanning for image tags, and kapp-controller pulling the HM component packages. Earlier releases required the same PEM bundle in two independent fields, which risked drifting out of sync.

```yaml
spec:
  registry:
    tls:
      caCerts: |
        -----BEGIN CERTIFICATE-----
        <your-private-CA-certificate>
        -----END CERTIFICATE-----
      dangerousSkipTLSVerify: false
```

> **Note**
>
> `caCerts` and `dangerousSkipTLSVerify` solve the same problem in different ways. Prefer `caCerts`, which keeps certificate validation enabled. Enable `dangerousSkipTLSVerify` only when you can't supply a CA, because it disables validation entirely. If `dangerousSkipTLSVerify` is `true`, certificate validation is skipped and `caCerts` has no effect.

#### Rotating the CA

To rotate or replace the CA, replace the `spec.registry.tls.caCerts` value on the `HybridControlPlane` CR with the new CA certificate and apply it. You don't need to keep the old certificate alongside the new one. For image discovery, the change is applied automatically and **no beacon agent pod restart is required**:

1. The `edb-hcp-operator` reconciles the updated CR and refreshes the ConfigMap that holds the CA certificate.
2. Kubernetes syncs the updated certificate into the HM-internal beacon agent pod's mounted volume (typically within about a minute).
3. The HM-internal beacon agent re-reads the certificate file on its next discovery cycle and uses the new CA from then on.

The new CA typically takes effect within a couple of minutes. Removing the field reverts to the system trust store only, so a private-CA registry stops being trusted.

> **Note**
>
> This option covers the connections HM makes to the registry — the HM-internal beacon agent scanning it for available tags, and kapp-controller pulling component packages from it. It does **not** configure the trust that the Kubernetes nodes use when they pull the discovered images to provision a cluster.
>
> If the registry is served with a private CA, node image pulls fail independently — even when discovery succeeds — with an error such as `x509: certificate signed by unknown authority`. Trusting the private CA at the node level is the responsibility of your **Kubernetes cluster administrator**; it's outside the scope of Hybrid Manager configuration. The administrator must add the CA to each node's container runtime or operating system trust store, for example:
>
> - **containerd:** add the CA under the registry's `certs.d` directory (for example, `/etc/containerd/certs.d/<registry-host>/`).
> - **Operating system:** install the CA into the node's system trust store (for example, `/etc/pki/ca-trust` or `/usr/local/share/ca-certificates`) and refresh it.
>
> Apply this configuration to every node that pulls images, and reapply it as nodes are added or replaced.

### tls.dangerousSkipTLSVerify

Enabling this option treats the registry as fully insecure: it disables certificate validation and permits a plaintext HTTP fallback.
It defaults to `false`.

Because both image discovery and kapp-controller image pulls read the same `spec.registry.tls` block, enabling this option makes both connections insecure.

---

## Configure registry permissions

The HM-internal beacon agent requires specific permissions to scan your registry.

It must be able to:

- List repositories
- List tags
- Read tag manifests

Select your platform below to configure the necessary permissions.

### Generic / on-Premises (RKE2/OpenShift)

If you are using a standard OCI registry (like Harbor or Quay), ensure the username/password you provided when creating your [_Image Pull Secret_](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/#create-image-pull-secret) has `read` and `list` permissions on the target repositories.

On Harbor, use a project robot account that has both the **Pull** and **List** permissions on the project's repositories. With **Pull** only, HM can pull images but discovery can't find them. Alternatively, use a system robot account that can read the catalog.

On Red Hat Quay, use an organization robot account with read permission on the organization's repositories. You don't need extra catalog permission. See [Red Hat Quay Robot Account overview](https://docs.redhat.com/en/documentation/red_hat_quay/latest/html/use_red_hat_quay/allow-robot-access-user-repo) for more information. For the robot account username format, see [Understanding your container registry](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/registries/registry_landscape/).

For other registries, refer to your registry's documentation to configure the service account.

### Azure Container Registry (ACR)

The ACR token used as a Kubernetes image pull secret must have the `_repositories_pull_metadata_read` scope-map.

```bash
az acr token create --name <token-name> --registry <registry-name> \
    --scope-map "_repositories_pull_metadata_read"
```

### AWS Elastic Container Registry (ECR)

When running on EKS with ECR, **EKS Managed Identity** is the required authentication method.

You must create an IAM role with the `AmazonEC2ContainerRegistryReadOnly` policy and associate it with the HM-internal beacon agent's service account.

**Run this script to configure the IAM Role and Pod Identity:**

```bash
# Configuration Variables
EKS_CLUSTER_NAME="<eks_cluster_name>"
EKS_CLUSTER_REGION="<eks_cluster_region>"
IMAGE_DISCOVERY_IAM_ROLE_NAME="<iam_role_name>"

# 1. Create Trust Policy
cat <<EOF > ./image-discovery-trust.json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "AllowEksAuthToAssumeRoleForPodIdentity",
            "Effect": "Allow",
            "Principal": {
                "Service": "pods.eks.amazonaws.com"
            },
            "Action": [
                "sts:AssumeRole",
                "sts:TagSession"
            ]
        }
    ]
}
EOF

# 2. Create Role & Attach Policy
aws iam create-role --role-name "${IMAGE_DISCOVERY_IAM_ROLE_NAME}" \
    --assume-role-policy-document file://image-discovery-trust.json

aws iam attach-role-policy --role-name "${IMAGE_DISCOVERY_IAM_ROLE_NAME}" \
    --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly

# 3. Associate with EKS Service Account
IMAGE_DISCOVERY_IAM_ROLE_ARN=$(aws iam get-role --role-name ${IMAGE_DISCOVERY_IAM_ROLE_NAME} | jq -r '.Role.Arn')

aws eks create-pod-identity-association --cluster-name "${EKS_CLUSTER_NAME}" \
    --namespace upm-beacon \
    --service-account upm-beacon-agent-k8s \
    --role-arn "${IMAGE_DISCOVERY_IAM_ROLE_ARN}" \
    --region "${EKS_CLUSTER_REGION}"
```

### Additional configuration for package installation

To allow **package installation** for downloading and deploying packages, you must also grant ECR access to the **kapp-controller** component.

The kapp-controller is responsible for pulling Helm charts and package manifests from ECR during application deployment.
Without this configuration, package installations will fail with credential errors.

Add Pod Identity association for kapp-controller:

```bash
# Use the same IAM role ARN from above
aws eks create-pod-identity-association --cluster-name "${EKS_CLUSTER_NAME}" \
    --namespace kapp-controller \
    --service-account kapp-controller-sa \
    --role-arn "${IMAGE_DISCOVERY_IAM_ROLE_ARN}" \
    --region "${EKS_CLUSTER_REGION}"
```

### Google Artifact Registry (GAR)

When running on GKE, the service account used by the HM-internal beacon agent must have permissions to list projects and read artifacts.

**Required Roles:**

- `roles/artifactregistry.reader` (to read images)
- `roles/browser` (specifically `resourcemanager.projects.list` to find repositories)

**Run this script to apply the IAM bindings:**

```bash
# Replace with your Project ID and Service Account Name
PROJECT_ID="<your-project-id>"
SERVICE_ACCOUNT_EMAIL="<service-account-name>@${PROJECT_ID}.iam.gserviceaccount.com"

# Grant Reader Role
gcloud projects add-iam-policy-binding ${PROJECT_ID} \
    --member="serviceAccount:${SERVICE_ACCOUNT_EMAIL}" \
    --role="roles/artifactregistry.reader"

# Grant Browser Role (Required for discovery)
gcloud projects add-iam-policy-binding ${PROJECT_ID} \
    --member="serviceAccount:${SERVICE_ACCOUNT_EMAIL}" \
    --role="roles/browser"
```

### GitLab Container Registry

The [Personal access token](https://docs.gitlab.com/user/profile/personal_access_tokens/) used as a Kubernetes image pull secret must have the following scopes:

- `read_registry` — allows read-only access to container registry images on private projects.
- `read_api` — allows read access to projects and container repositories.

For more details, see the [GitLab Personal access token scopes](https://docs.gitlab.com/user/profile/personal_access_tokens/#personal-access-token-scopes).

> **Note**
>
> Only `legacy` tokens are supported.

### JFrog Artifactory

In the credentials secret, add an entry for the Artifactory host only (for example, `mycompany.jfrog.io`, without the repository key). Use the JFrog username as the username and an identity token or access token for that user as the password. The user needs read access to the repository that discovery scans. Don't use API keys; they're deprecated in current Artifactory versions.

---

## Configure Kubernetes Secret

The final step is ensuring HM knows which Kubernetes Secret contains the registry credentials (if not using Cloud Identity).

Confirm or update the credentials secret name in your `HybridControlPlane` CR under `spec.registry.discovery`:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  registry:
    discovery:
      credentialsSecretName: "edb-cred"
    # ... your other registry settings
```

Apply the updated CR:

```bash
kubectl apply -f hybridmanager.yaml
```

## Verifying image discovery

After you apply the CR, confirm that discovery is working:

1. Check that the `ImageDiscoveryReady` condition on the HM location is `True`:

   ```bash
   kubectl get location -n edb-system \
     -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.conditions[?(@.type=="ImageDiscoveryReady")].status}{"\n"}{end}'
   ```

2. In the HM console, open the [asset library](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/image-management/asset-library/) and confirm that [**Total Image Tags**](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/image-management/container-images/) shows the images you synced to your registry. Discovery runs periodically, so new images can take a few minutes to appear.

### Troubleshooting image discovery

If the `ImageDiscoveryReady` status is `False`, view the condition's message for the cause:

```bash
kubectl get location -n edb-system \
  -o jsonpath='{range .items[*]}{.status.conditions[?(@.type=="ImageDiscoveryReady")].message}{"\n"}{end}'
```

If images don't appear, check the logs of the HM-internal beacon agent pod in the `upm-beacon` namespace for registry authentication or TLS errors:

```bash
kubectl get pods -n upm-beacon
kubectl logs -n upm-beacon <beacon-agent-pod-name>
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
