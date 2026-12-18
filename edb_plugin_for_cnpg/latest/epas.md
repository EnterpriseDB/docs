---
title: EDB Enterprise Postgres (Oracle Compatible) Support
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/epas/
lastModified: 2026-12-16T05:35:39Z
---

# EDB Enterprise Postgres (Oracle Compatible) Support

EDB Enterprise Postgres (Oracle Compatible) (a.k.a. EPAS) is an enhanced version of PostgreSQL that provides
Oracle compatibility features and advanced enterprise capabilities. The EDB plugin enables
you to run EPAS clusters in CloudNativePG by using the `edb-postgres` binary instead of
standard PostgreSQL.

## Configuration

To enable EPAS, set the `epas` parameter to `"true"` and use an EPAS container image.
The EPAS images are in the private EDB registry, see the [Create Cluster](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#create-cluster)
section for more details about how the pull secrets work for new clusters.

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-epas
spec:
  instances: 1

  plugins:
  - name: cnpg.enterprisedb.io
    parameters:
      epas: "true"

  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ClusterImageCatalog
    name: epas-minimal-ubi9
    major: 18

  storage:
    size: 1Gi
```

### Enabling Audit Logging

To enable EDB audit logging capabilities, add the `audit` parameter (requires `epas: "true"`):

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-epas
spec:
  instances: 1

  plugins:
  - name: cnpg.enterprisedb.io
    parameters:
      epas: "true"
      audit: "true"

  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ClusterImageCatalog
    name: epas-minimal-ubi9
    major: 18

  storage:
    size: 1Gi
```

**Note**: Both epas and audit parameters are only applicable when using EDB Enterprise Postgres
(Oracle Compatible) (EPAS).
Community PostgreSQL distributed by EDB or other PostgreSQL distributions will encounter errors if these
parameters are used.

**Note**: The `imageCatalogRef` section specifies the `ClusterImageCatalog` of EDB Enterprise Postgres
(Oracle Compatible) (EPAS) to use for the cluster.
You need to create the `epas-minimal-ubi9` `ClusterImageCatalog` in your Kubernetes cluster before creating the
CloudNativePG cluster.
See [Image Catalogs](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#image-catalogs), which also explains how to use a catalog in a namespace.

```bash
kubectl apply -f https://get.enterprisedb.io/image-catalogs/epas-minimal-ubi9.yaml
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
