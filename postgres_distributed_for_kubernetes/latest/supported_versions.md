---
title: Supported versions
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 2.2.1
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/supported_versions/
lastModified: 2026-12-17T15:36:13Z
---

# Supported versions

_This page lists the status for currently supported
releases of EDB Postgres® AI for CloudNativePG™ Global Cluster_.

## Naming Scheme

The EDB CloudNativePG Global Cluster (PGD4K) release follows Semantic Versioning
2.0.0 and is structured as follows:

```
<major>.<minor>.<patch>
```

- `<major>` maps to the supported [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD) version. Version 1.x.y supports PGD version 5.x,
  version 2.x.y supports PGD version 6.x.
- `<minor>` is incremented for each supported PG4K Long-Term Support release dependency change.
- `<patch>` indexes the patches for the current `<minor>` release,
  representing small changes relative to the `<minor>` release.

Git tags for versions are prefixed with `v`.

## General Support status

EDB CloudNativePG Global Cluster version 1.x is used to manage PGD version 5.x.
The general support status is as follows:

> **Note**
>
> The following table summarizes the general support status for EDB CloudNativePG Global Cluster.
> For detailed support status, including supported Kubernetes versions, PG4K versions,
> Postgres versions, and PGD versions, please refer to the
> [Detailed support status](#detailed-support-status) section below.

| Version | Currently Supported | Release Date (first release) | Supported Kubernetes Versions | Supported PG4K Versions | Supported Postgres versions | Supported PGD versions |
| ------- | ------------------- | ---------------------------- | ----------------------------- | ----------------------- | --------------------------- | ---------------------- |
| 2.x     | Yes                 | Mar 26, 2026                 | v1.33 -                       | v1.28                   | v14 - v18                   | v6.0.0 -               |

The Postgres (operand) versions are limited to those supported by
[PGD](https://www.enterprisedb.com/docs/pgd/latest/).

> **Important**
>
> Please be aware that this page is informative only.
> The ["Platform Compatibility"](https://www.enterprisedb.com/product-compatibility#bdrk8s) page
> from the EDB website contains the official list of supported software and
> Kubernetes distributions.

## Detailed support status

The EDB CloudNativePG Global Cluster (PGD4K) operator uses the PG4K
(PG4K) operator to manage each PGD node as a PG4K Cluster. Each minor release reaches its End of Life
in alignment with the corresponding PG4K LTS release. For details on the support scope of each PG4K LTS
release, please refer to the [platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility#pgk8s)

| Version | Currently Supported | Release Date | Supported Kubernetes Versions | Supported PG4K Versions | Supported Postgres versions | Supported PGD versions         | Supported OpenShift Versions | Supported Cert-manager versions |
| ------- | ------------------- | ------------ | ----------------------------- | ----------------------- | --------------------------- | ------------------------------ | ---------------------------- | ------------------------------- |
| 2.2.1   | Yes                 | Dec 16, 2026 | 1.34, 1.35, 1.36, 1.37        | v1.28.0 - v1.28.7       | v14 - v18                   | v6.4.0, v6.5.0, v6.5.1         | v4.18 - v4.22                | >= v1.10.0                      |
| 2.2.0   | Yes                 | Oct 15, 2026 | 1.34, 1.35, 1.36, 1.37        | v1.28.0 - v1.28.5       | v14 - v18                   | v6.4.0, v6.5.0, v6.5.1         | v4.18 - v4.22                | >= v1.10.0                      |
| 2.1.0   | Yes                 | Sep 10, 2026 | 1.34, 1.35, 1.36              | v1.28.0 - v1.28.4       | v14 - v18                   | v6.4.0, v6.5.0                 | v4.18 - v4.22                | >= v1.10.0                      |
| 2.0.1   | No                  | Mar 26, 2026 | 1.33, 1.34, 1.35              | v1.28.0 - v1.28.3       | v14 - v18                   | v6.3.1, v6.4.0                 | v4.16 - v4.22                | >= v1.10.0                      |
| 2.0.0   | No                  | Mar 26, 2026 | 1.33, 1.34, 1.35              | v1.28.0 - v1.28.3       | v14 - v18                   | v6.1.0, v6.2.0, v6.3.1, v6.4.0 | v4.16 - v4.22                | >= v1.10.0                      |

## PGD Operator manifests

For each EDB CloudNativePG Global Cluster release, we created all-in-one manifests with
EDB CloudNativePG Global Cluster and the latest supported PG4K.
To deploy those all-in-one manifests on Kubernetes, create the [edb-pull-secret](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/installation_upgrade/#install-the-edb-pull-secret) in advance and then apply the manifests.

```
kubectl apply --server-side --force-conflicts -f \
   https://get.enterprisedb.io/pg4k-pgd/pg4k-pgd-2.2.1.yaml
```

| PGD4K release | Nested PG4K release | Manifests                                                                       |
| ------------- | ------------------- | ------------------------------------------------------------------------------- |
| v2.2.1        | v1.28.7             | [pg4k-pgd-2.2.1.yaml](https://get.enterprisedb.io/pg4k-pgd/pg4k-pgd-2.2.1.yaml) |
| v2.2.0        | v1.28.5             | [pg4k-pgd-2.2.0.yaml](https://get.enterprisedb.io/pg4k-pgd/pg4k-pgd-2.2.0.yaml) |
| v2.1.0        | v1.28.4             | [pg4k-pgd-2.1.0.yaml](https://get.enterprisedb.io/pg4k-pgd/pg4k-pgd-2.1.0.yaml) |
| v2.0.1        | v1.28.3             | [pg4k-pgd-2.0.1.yaml](https://get.enterprisedb.io/pg4k-pgd/pg4k-pgd-2.0.1.yaml) |
| v2.0.0        | v1.28.3             | [pg4k-pgd-2.0.0.yaml](https://get.enterprisedb.io/pg4k-pgd/pg4k-pgd-2.0.0.yaml) |

## PGD Operand images

For each minor release of PGD, EDB consistently builds the latest PostgreSQL version integrated with the latest PGD extension. Once a new minor version of PGD is released, EDB switches to build the latest PostgreSQL with the newly released PGD minor.

For example:
If PGD 6.2 is the latest minor release, EDB will continue building PGD images with the latest PostgreSQL patches for each supported PostgreSQL version, along with the latest PGD 6.2 release (e.g., PGD 6.2.1). When PGD 6.3 is released, EDB will then update to build images with the latest PostgreSQL patches combined with PGD 6.3.x.

> **Note**
>
> PGD Essential is no longer supported. Image catalogs are published for the
> expanded edition only, and essential operand images are no longer tested.

We maintain an imageCatalog for each PGD minor release. Each imageCatalog contains the operand image that includes the latest PostgreSQL patches and the latest PGD patch.

| PGD Release | Flavor                    | ImageCatalog                                                                                                                      |
| ----------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| PGD 6.5     | EDB Postgres Advanced PGD | [epas-k8s-pgd65-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/epas-k8s-pgd6.5-expanded-ubi9.yaml)             |
| PGD 6.5     | EDB Postgres Extended PGD | [pgextended-k8s-pgd65-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/pgextended-k8s-pgd6.5-expanded-ubi9.yaml) |
| PGD 6.5     | Postgres Community PGD    | [postgresql-k8s-pgd65-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/postgresql-k8s-pgd6.5-expanded-ubi9.yaml) |
| PGD 6.4     | EDB Postgres Advanced PGD | [epas-k8s-pgd64-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/epas-k8s-pgd6.4-expanded-ubi9.yaml)             |
| PGD 6.4     | EDB Postgres Extended PGD | [pgextended-k8s-pgd64-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/pgextended-k8s-pgd6.4-expanded-ubi9.yaml) |
| PGD 6.4     | Postgres Community PGD    | [postgresql-k8s-pgd64-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/postgresql-k8s-pgd6.4-expanded-ubi9.yaml) |
| PGD 6.3     | EDB Postgres Advanced PGD | [epas-k8s-pgd63-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/epas-k8s-pgd6.3-expanded-ubi9.yaml)             |
| PGD 6.3     | EDB Postgres Extended PGD | [pgextended-k8s-pgd63-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/pgextended-k8s-pgd6.3-expanded-ubi9.yaml) |
| PGD 6.3     | Postgres Community PGD    | [postgresql-k8s-pgd63-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/postgresql-k8s-pgd6.3-expanded-ubi9.yaml) |
| PGD 6.2     | EDB Postgres Advanced PGD | [epas-k8s-pgd62-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/epas-k8s-pgd6.2-expanded-ubi9.yaml)             |
| PGD 6.2     | EDB Postgres Extended PGD | [pgextended-k8s-pgd62-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/pgextended-k8s-pgd6.2-expanded-ubi9.yaml) |
| PGD 6.2     | Postgres Community PGD    | [postgresql-k8s-pgd62-expanded-ubi9](https://get.enterprisedb.io/pgd-k8s-image-catalogs/postgresql-k8s-pgd6.2-expanded-ubi9.yaml) |

> **Note: Repository change for PGD operand**
>
> We're unifying our repositories, and thus operand image paths will change - please follow the [Central Migration Guide](https://www.enterprisedb.com/docs/repos/working_with_repos/migrating_edb_registries/)
> to avoid deployment failure and downtime when upgrading.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
