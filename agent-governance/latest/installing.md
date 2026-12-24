---
title: Installing
description: For administrators installing EDB Agent Governance — prerequisites, the container stack, installing the Helm chart, and the values you set.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/installing/
lastModified: 2026-12-24T08:29:31Z
---

# Installing

Install EDB Agent Governance on Kubernetes. After the stack is running, continue with [Configuring](https://www.enterprisedb.com/docs/agent-governance/latest/administration/) and [Connecting an aidb database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/). To learn what data the dashboard reads from AIDB, see [Architecture and data flow](https://www.enterprisedb.com/docs/agent-governance/latest/architecture/#understanding-what-the-dashboard-shows). For the legacy sources, see [Connecting Hybrid Manager or Loki](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/).

## Understanding the container stack

Review the containers before you install. EDB Agent Governance deploys as a Dex-fronted stack of four containers:

| Service     | Description                                                                                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bootstrap` | A one-shot helper that generates secrets and the internal certificates the stack needs on first run.                                                                                                    |
| `dex`       | Identity federation — Brokers login to your upstream identity providers.                                                                                                                                |
| `nginx`     | Terminates HTTPS, serves the viewer's static assets, and routes API and single-sign-on requests to the right service so the browser talks to a single origin.                                           |
| `bff`       | The backend — OIDC client of Dex, instance management, the Hybrid Manager (HM) or Loki proxy that parses logs and caches sessions, and the reader for Postgres databases that run the `aidb` extension. |

A shared Postgres service backs the stack, hosting the backend's database for instance configuration and sessions, and the Dex database for identity provider connectors. The Helm chart runs that Postgres for you by default, or points the stack at a database you manage.

## Prerequisites

Make sure you have the following before you install:

- A Kubernetes cluster running 1.25 or later, and Helm 3.
- A Postgres database for the backend and Dex: either let the chart run one for you (needs a default StorageClass, or set `postgres.persistence.storageClass`), or bring your own PostgreSQL 16 or later — see [Configuring the Postgres database](#configuring-the-postgres-database) to decide before you install.
- Your EDB subscription token. The same token gives you the Helm chart and the container images. See [Get your token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/).
- A TLS certificate and key for your domain, from any certificate authority your users trust. A self-signed certificate is acceptable for local testing.
- At least one upstream data source to audit: a Postgres database running the `aidb` extension 7.7.0 or later (see [Connecting an aidb database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/)), an [HM instance with a machine user API key](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/governance/), or a standalone Loki instance receiving Postgres logs from AI agent workloads.

## Getting the software

Get three things before you install: the Helm chart and the container images, both published by EDB to the `pgai-platform` repository in EDB Repos 2.0 (the same repository Hybrid Manager installs from), and — only if you use the bundled Postgres — the public `postgres:16-alpine` image from Docker Hub, which EDB doesn't publish. You don't build anything from source.

| Artifact                         | Package                                                                                                                           | Source              |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Helm chart                       | `governance`                                                                                                                      | EDB Repos 2.0       |
| Container images                 | `governance-bootstrap`, `governance-dex`, `governance-nginx`, and `governance-bff`, under `docker.enterprisedb.com/pgai-platform` | EDB Repos 2.0       |
| Bundled Postgres image (if used) | `postgres:16-alpine`                                                                                                              | Docker Hub (public) |

The chart version matches the Agent Governance release, and the chart pins each image to that same version — you don't set image tags by hand.

> **Note: Processor architecture**
>
> The images are published for `linux/amd64` only — schedule Agent Governance on amd64 nodes.

On a restricted or air-gapped network, either point `postgres.image` at your own mirror of the bundled Postgres image or use an external database (see [Configuring the Postgres database](#configuring-the-postgres-database)).

The instructions that follow assume your subscription token is in an environment variable named `EDB_SUBSCRIPTION_TOKEN`.

## Choosing a deployment mode

Decide who terminates TLS for the deployment: the nginx container the chart installs (bundled nginx), or an ingress controller you already run in the cluster (external ingress). The selected mode determines which secret you create in step 3 of [Deploying on Kubernetes](#deploying-on-kubernetes) and which values you pass to `helm install` in step 4.

| Mode                    | What it means                                                                   | How to set it                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Bundled nginx (default) | The chart's own nginx terminates TLS from the certificate you provide.          | `ingress.enabled=false`, `tls.existingSecret=<your-secret>` (or inline `tls.cert`/`tls.key`, testing only)            |
| External ingress        | Your cluster's ingress controller terminates TLS in front of the chart instead. | `ingress.enabled=true`, `ingress.className=<your-controller>`, plus `ingress.tlsSecret` or `ingress.externalTLS=true` |

In bundled mode, the backend reaches the OIDC issuer over the in-cluster nginx service, so you don't need split-horizon DNS or a hairpin route. In external ingress mode, `publicBaseURL` must also resolve and be reachable from inside the cluster, because the backend performs OIDC discovery and token exchange against it directly — if internal DNS doesn't resolve it, set `bff.oidcDialAddress` to the in-cluster `host:port` that terminates TLS for it, or map the host to that address through `extraHostAliases`.

## Configuring the Postgres database

Decide whether to use the bundled Postgres or bring your own before you install the chart — you can't switch afterward. The backend and Dex both persist to PostgreSQL — the backend in database `bff`, Dex in a separate `dex` database on the same server.

- Bundled (`postgres.enabled=true`, the default) — The chart runs a single `postgres:16-alpine` StatefulSet with a PersistentVolumeClaim and creates the `dex` database on first start. The password is generated once and kept in the `gov-governance-postgres` secret, which survives `helm uninstall` so the data and the credential stay in sync on reinstall. Size the volume with `postgres.persistence.size` (8Gi by default) and pick a class with `postgres.persistence.storageClass`.
- External (`postgres.enabled=false`) — Point the stack at a Postgres database you manage with `postgres.host`, `postgres.username`, `postgres.password`, `postgres.port`, and `postgres.sslmode`. Before deploying, create both databases yourself — the chart doesn't create either for you:

  ```sql
  CREATE DATABASE bff;
  CREATE DATABASE dex;
  ```

## Deploying on Kubernetes

Follow these steps to deploy the chart:

1. Add the governance Helm chart repository. List the available chart versions:

   ```bash
   helm repo add enterprisedb-edbpgai "https://downloads.enterprisedb.com/${EDB_SUBSCRIPTION_TOKEN}/pgai-platform/helm/charts/"
   helm repo update
   helm search repo enterprisedb-edbpgai/governance --versions
   ```

2. Create the namespace and image pull secret. This command lets the cluster pull from `docker.enterprisedb.com`:

   ```bash
   kubectl create namespace governance

   kubectl create secret -n governance docker-registry edb-pull-secret \
     --docker-server=docker.enterprisedb.com \
     --docker-username=pgai-platform \
     --docker-password=${EDB_SUBSCRIPTION_TOKEN}
   ```

   > **Note**
   >
   > The username must match the repository you're pulling from — here `pgai-platform`. Docker stores credentials keyed by registry with no distinction between repositories, so if you also pull other EDB products from `docker.enterprisedb.com` (for example with username `clickhouse` or `k8s`), each login overwrites the previous one.

3. Provide your TLS certificate. For bundled nginx (the default) or TLS termination at an external ingress controller, create a `kubernetes.io/tls` secret in the deployment namespace, or use an existing one:

   ```bash
   kubectl create secret tls -n governance governance-tls \
     --cert=fullchain.pem --key=privkey.pem
   ```

   For bundled nginx, reference this secret with `tls.existingSecret`. For an external ingress controller, use `ingress.tlsSecret`. The chart doesn't create the secret for `ingress.tlsSecret`; if a certificate manager provides it, make sure it's available in the deployment namespace.

   If TLS is terminated outside the ingress controller, skip creating this secret and set `ingress.externalTLS=true` instead of `ingress.tlsSecret`.

4. Install the chart. For bundled nginx:

   ```bash
   helm install gov enterprisedb-edbpgai/governance \
     --namespace governance \
     --version <chart-version> \
     --set "global.imagePullSecrets[0].name=edb-pull-secret" \
     --set publicBaseURL=https://governance.example.com \
     --set adminEmail=admin@example.com \
     --set postgres.enabled=true \
     --set tls.existingSecret=governance-tls
   ```

   For an external ingress controller:

   ```bash
   helm install gov enterprisedb-edbpgai/governance \
     --namespace governance \
     --version <chart-version> \
     --set "global.imagePullSecrets[0].name=edb-pull-secret" \
     --set publicBaseURL=https://governance.example.com \
     --set adminEmail=admin@example.com \
     --set postgres.enabled=true \
     --set ingress.enabled=true \
     --set ingress.className=<your-controller> \
     --set ingress.tlsSecret=governance-tls
   ```

   Both examples assume the bundled Postgres (`postgres.enabled=true`, the default) — set it to `false` and add your external database's `postgres.*` values instead if you're bringing your own, and use `ingress.externalTLS=true` in place of `ingress.tlsSecret` if TLS is terminated out of band.

   See [Configuration values](#configuration-values) for the full list of values, including which are required.

5. Point DNS at the deployment. For bundled nginx, the nginx service is a `LoadBalancer` by default. Read its external address and make the host in `publicBaseURL` resolve to it:

   ```bash
   kubectl -n governance get svc gov-governance-nginx
   ```

   For an external ingress controller, point DNS to the controller's external address instead. The application's nginx service is a `ClusterIP` service in this mode and has no external address. If TLS is terminated by a separate proxy or load balancer in front of the controller, point DNS to that entry point.

6. Sign in and federate. Retrieve the break-glass admin password the bootstrap job generated:

   ```bash
   kubectl -n governance get secret gov-governance-secrets \
     -o jsonpath='{.data.admin-password}' | base64 -d ; echo
   ```

7. Add your identity provider. Open your `publicBaseURL` in a browser and sign in with `adminEmail` and that password. After the first sign-in, the viewer opens the Get Started page. See [Opening a dashboard](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#opening-a-dashboard). Add your upstream identity provider on **Identity Providers** in the cluster menu and switch day-to-day login to it. See [Managing identity providers](https://www.enterprisedb.com/docs/agent-governance/latest/administration/#managing-identity-providers).

> **Note**
>
> The examples use the release name `gov`, which is why the generated objects are called `gov-governance-nginx` and `gov-governance-secrets`. If you choose a different release name, adjust those names accordingly.

### Configuration values

Set any of these as Helm `--set` flags in step 4, or later with `helm upgrade`.

| Value                             | Required | Default | Description                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------- | -------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `publicBaseURL`                   | Yes      | —       | The public origin — Scheme and host, no path and no trailing slash. The OIDC issuer (`<publicBaseURL>/sso`) and the redirect URIs derive from it.                                                                                                                                                                                                                     |
| `adminEmail`                      | Yes      | —       | The email of the initial break-glass administrator. Also the admin allowlist, alongside anyone whose `groups` claim includes `governance-admin`.                                                                                                                                                                                                                      |
| `global.imagePullSecrets[0].name` | No       | —       | The pull secret that holds your subscription token. Required to pull from a private registry. The chart installs without it. If the registry needs credentials, the pods then fail to pull the images.                                                                                                                                                                |
| `postgres.enabled`                | No       | `true`  | Whether the chart runs its own Postgres. Set to `false` to use an external database — see [Configuring the Postgres database](#configuring-the-postgres-database).                                                                                                                                                                                                    |
| `bff.idleTTL`                     | No       | 2h      | How long an idle session lasts before it expires.                                                                                                                                                                                                                                                                                                                     |
| `bff.absoluteTTL`                 | No       | 12h     | The maximum lifetime of a session regardless of activity.                                                                                                                                                                                                                                                                                                             |
| `bff.samlIdleTTL`                 | No       | 30m     | Idle timeout for SAML sessions, which can't be refreshed silently.                                                                                                                                                                                                                                                                                                    |
| `bff.samlAbsoluteTTL`             | No       | 8h      | Maximum lifetime of a SAML session.                                                                                                                                                                                                                                                                                                                                   |
| `bff.extraTrustedCABundle`        | No       | —       | A PEM CA bundle to trust an OIDC issuer signed by a private CA. TLS verification stays on; this adds trust rather than bypassing it.                                                                                                                                                                                                                                  |
| `bff.waitForDex`                  | No       | `false` | Adds an init container that waits until the OIDC issuer answers before the backend starts, avoiding the brief restart loop on first install. The probe runs from the backend image and honors `bff.extraTrustedCABundle`.                                                                                                                                             |
| `bff.idpCrudEnabled`              | No       | `true`  | Whether identity providers are managed in the app. Set it to `false` to freeze the configuration, in which case `bff.idpPolicy` becomes required.                                                                                                                                                                                                                     |
| `bff.blockPrivateEgress`          | No       | `true`  | Whether the backend blocks registered instances from reaching private network ranges ([RFC 1918](https://www.rfc-editor.org/rfc/rfc1918), carrier-grade NAT, IPv6 unique-local). Set it to `false` only for on-premises deployments whose HM or Loki upstreams live on private addresses. Cloud metadata, loopback, and link-local addresses stay blocked regardless. |
| `bff.aidbOtelEnabled`             | No       | `true`  | Whether the backend accepts Postgres (aidb\_otel) instances — databases running the `aidb` extension. See [Connecting an aidb database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/).                                                                                                                                                  |
| `bff.governanceDecisionsEnabled`  | No       | `true`  | Whether the viewer shows the governance decisions (allow/deny) that `aidb` records on agent calls. Requires `bff.aidbOtelEnabled`.                                                                                                                                                                                                                                    |
| `bff.aidbBlockPrivate`            | No       | `false` | Whether the backend refuses aidb connection strings that point at private network ranges. Source databases usually live on private addresses, so leave it off unless the viewer must only reach public endpoints.                                                                                                                                                     |
| `bff.aidbAllowInsecureTLS`        | No       | `false` | Development only. Accepts aidb connection strings with `sslmode` below `verify-ca`. Never set it in production.                                                                                                                                                                                                                                                       |
| `nginx.replicaCount`              | No       | 1       | The number of nginx replicas. The backend and Dex are pinned at one replica each and can't be scaled.                                                                                                                                                                                                                                                                 |

The chart refuses to install if a required value is missing or malformed, or if the deployment mode you chose has no TLS configured.

### Generated secrets

Don't set the remaining secrets by hand. The bootstrap job generates them on first install and stores them in the `gov-governance-secrets` secret:

- `BFF_OIDC_CLIENT_SECRET` and `DEX_BFF_CLIENT_SECRET` — the shared OIDC client secret between the backend and Dex.
- `BFF_SESSION_HASH_KEY` — the session signing key.
- `BFF_REFRESH_TOKEN_ENC_KEY` and `BFF_INSTANCE_ENC_KEY` — the token and instance encryption keys.
- The break-glass admin's identifier and password.

The `gov-governance-secrets` secret is deliberately not managed by Helm, so it survives `helm uninstall`. Delete it explicitly if you want a genuinely clean reinstall.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
