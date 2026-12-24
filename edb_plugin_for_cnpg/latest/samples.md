---
title: Examples
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/samples/
lastModified: 2026-12-16T05:35:39Z
---

# Examples

The examples show configuration files for setting up CloudNativePG clusters with EDB plugin.

> **Info: Important**
>
> ```
> These examples are for demonstration and experimentation
> purposes. You can execute them on a personal Kubernetes cluster with Minikube
> or Kind, as described in [Quick start](https://cloudnative-pg.io/docs/1.31/quickstart).
> ```

> **Info: Important**
>
> ```
> These examples are using Image Catalogs to specify the Postgres images.
> Please reference [Image Catalogs](/edb_plugin_for_cnpg/latest/installation#image-catalogs) to setup the image
> catalog in your Kubernetes cluster.
> ```

> **Note: Reference**
>
> ```
> For a list of available options, see [API reference](/edb_plugin_for_cnpg/latest/api-reference).
> ```

## Basics

**EPAS cluster**
:  [`cluster-epas.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-epas.yaml)
An EPAS cluster with EPAS and EDB Audit enabled.

**PGE cluster with TDE Passphrase**
:  [`cluster-tde-passphrase.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-tde-passphrase.yaml)
A PGE cluster with TDE enabled, the TDE is using a passphrase, and the cluster is configured accordingly.

**PGE cluster with TDE Passphrase Commands**
:  [`cluster-tde-passphrase-cmd.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-tde-passphrase-cmd.yaml)
A PGE cluster with TDE enabled, the TDE is using a passphrase command, and the cluster is configured accordingly.

**PGE cluster with TDE Wrap/UnWrap Commands**
: [`cluster-tde-wrap-cmd.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-tde-wrap-cmd.yaml)
A PGE cluster with TDE enabled, the TDE is using wrap/unwrap commands, and the cluster is configured accordingly.

## Backups && Restore

**PGE cluster with restore configured**
: [`cluster-restore-pgbasebackup.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-restore-pgbasebackup.yaml)
A PGE cluster configured to restore from target cluster `cluster-tde-passphrase-cmd`. The source cluster must have same TDE configuration as the target cluster.

**PGE cluster backed up with the Barman Cloud Plugin to RustFS**
: [`cluster-backup-with-barman-plugin.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-backup-with-barman-plugin.yaml)
A PGE cluster that archives WAL and takes backups with the Barman Cloud Plugin, to a bucket of RustFS, an S3-compatible object store. The file lists what to create before applying it.

**PGE cluster backed up with Klio to a Klio server**
: [`cluster-backup-with-klio.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-backup-with-klio.yaml)
A PGE cluster that streams its WAL and takes backups, on demand and every day, with Klio to a Klio server.

**PGE cluster backed up with Klio to a Klio server and an object store**
: [`cluster-backup-with-klio-tier2.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-backup-with-klio-tier2.yaml)
A PGE cluster backed up with Klio to a Klio server, which keeps recent backups on its volume (Tier 1) and copies them to an object store (Tier 2).

## Backup add-ons

The [backup add-ons](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/backup-addons/) prepare a cluster for the snapshot backups of Velero, Kasten K10 or an external
tool, and are enabled with the `k8s.enterprisedb.io/addons` annotation of the cluster.

**Cluster with the Velero add-on**
: [`cluster_with_velero.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_velero.yaml)
A PGE cluster with three instances prepared for Velero, and a Velero `Backup` of the cluster.

**Cluster with the Kasten K10 add-on**
: [`cluster_with_kasten.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_kasten.yaml)
A PGE cluster with three instances prepared for Kasten K10, which a K10 policy backs up.

**Cluster with the external backup adapter**
: [`cluster_with_addons.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_addons.yaml)
A cluster with the `external-backup-adapter` add-on, which needs the configuration of
[`configmap_with_addons_patch.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/configmap_with_addons_patch.yaml) in the ConfigMap of the plugin.

**Cluster backed up from the primary**
: [`cluster_with_velero_primary.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/addons/cluster_with_velero_primary.yaml)
A single instance cluster with the Velero add-on, which allows the cold backup of the primary.

## Others

**TLS Certificate used for plugin and CloudNativePG Operator**
: [`tls_certificate.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/tls_certificate.yaml)
A self-signed TLS certificate used for the plugin and CloudNativePG Operator, if you do not use Helm Chart to install the certificate.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
