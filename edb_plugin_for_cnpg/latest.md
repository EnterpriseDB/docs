---
title: EDB Postgres AI Plugin for CloudNativePG
description: Add EDB Postgres capabilities, such as Transparent Data Encryption and Oracle compatibility, to the community CloudNativePG operator.
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/
lastModified: 2026-12-16T06:04:44Z
---

# EDB Postgres AI Plugin for CloudNativePG

The EDB Postgres® AI Plugin for CloudNativePG™ (the EDB Plugin) adds EDB's proprietary Postgres capabilities to the community [CloudNativePG](https://cloudnative-pg.io) operator. It uses the [CloudNativePG Interface](https://github.com/cloudnative-pg/cnpg-i), the operator's extension mechanism. You run an unmodified upstream operator and enable EDB features as a layer on top.

## What the plugin provides

The EDB Plugin includes:

- [Transparent Data Encryption (TDE)](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/tde/) for Postgres clusters.
- Enterprise Postgres (Oracle Compatible) and Enterprise Postgres operands, delivered from the EDB private registry, with [Oracle compatibility and auditing](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/epas/) for the Oracle Compatible operand.
- Integration with [external backup adapters and add-ons](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/backup-addons/).

> **Note: Backup and recovery**
>
> CloudNativePG 1.31 is the last release with native Barman Cloud support in the operator core. From version 1.32, use the Barman Cloud Plugin or Klio for backup and recovery. External backup adapters remain available through the EDB Plugin.

## How it works

You install the EDB Plugin [with Helm from the EDB repository](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/), or on Red Hat OpenShift [with OLM](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/openshift/). Then you reference it from the `Cluster` resource. You enable capabilities such as TDE or the EPAS operand for each Postgres cluster that needs them.

Because the operator is community CloudNativePG, you use the upstream releases directly, as long as the EDB Plugin supports their version (CloudNativePG 1.31 or later). EDB also distributes the community operator from EDB repositories, with signed images, software bills of materials, long-term support (LTS) releases, and 24x7 support. We strongly recommend the EDB distribution of the operator with the EDB Plugin.

## Before you begin

You need:

- A Kubernetes cluster. The EDB Plugin has the same platform support level as [EDB Postgres® AI for CloudNativePG™ Cluster](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/).
- CloudNativePG operator version 1.31 or later.
- Helm version 3.8 or later. On OpenShift, OLM installs the plugin instead.
- [cert-manager](https://cert-manager.io) (optional but recommended), or manually provisioned TLS secrets.
- An [EDB subscription](https://www.enterprisedb.com/products/plans-comparison) that grants access to the EDB repository. The EDB Plugin requires EDB Postgres AI Enterprise Postgres. Oracle-compatible workloads and EPAS require EDB Postgres AI Enterprise Postgres Plus.
- Your [EDB Repo token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/).

## Existing EDB Postgres® AI for CloudNativePG™ Cluster (PG4K) deployments

The API group and installation artifacts differ between CNPG and PG4K, so you can run both in the same cluster.

## Reference

- [Examples](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/samples/) of `Cluster` resources for EPAS, TDE, restore and backups.
- [Troubleshooting](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/troubleshooting/), for common problems and known issues.

* [Installation Guide](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/): This guide covers installing the EDB Postgres® AI Plugin for CloudNativePG™ with the Helm chart or with the
* [Backup Add-ons](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/backup-addons/): Backup add-ons provide a pluggable architecture for integrating snapshot-based backup solutions with CloudNativePG clusters. The EDB plugin supports three integration options: Velero (built-in), Kasten K10 (built-in), and a configurable external adapter for custom backup tools.
* [EDB Enterprise Postgres (Oracle Compatible) Support](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/epas/): EDB Enterprise Postgres (Oracle Compatible) (a.k.a. EPAS) is an enhanced version of PostgreSQL that provides
* [Red Hat OpenShift](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/openshift/): This page covers installing the EDB Postgres® AI Plugin for CloudNativePG™ (the EDB Plugin) on Red Hat OpenShift
* [Transparent Data Encryption (TDE)](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/tde/): Transparent Data Encryption (TDE) is an EDB Enterprise Postgres (Oracle Compatible) and
* [Troubleshooting](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/troubleshooting/): In this page, you can find some basic information on how to troubleshoot the
* [Examples](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/samples/): The examples show configuration files for setting up CloudNativePG clusters with EDB plugin.
* [API Reference](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/api-reference/): Packages

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
