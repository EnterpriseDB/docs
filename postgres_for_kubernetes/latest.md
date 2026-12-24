---
title: EDB Postgres® AI for CloudNativePG™ Cluster
description: The EDB Postgres® AI for CloudNativePG™ Cluster operator is a fork based on CloudNativePG™ which provides additional value such as compatibility with Oracle databases and additional supported platforms such as IBM Power and OpenShift.
product: EDB Postgres® AI for CloudNativePG™ Cluster
version: 1.31.0
url: https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/
lastModified: 2026-12-10T16:32:34Z
---

# EDB Postgres® AI for CloudNativePG™ Cluster

The EDB Postgres® AI for CloudNativePG™ Cluster operator is a fork based on [CloudNativePG™](https://cloudnative-pg.io).
It provides additional value such as compatibility with Oracle using EDB
Postgres Advanced Server and additional supported platforms such as IBM Power
and OpenShift. It is designed, developed, and supported by EDB and covers the
full lifecycle of a highly available Postgres database clusters with a
primary/standby architecture, using native streaming replication.

EDB Postgres® AI for CloudNativePG™ Cluster was made generally available on February 4, 2021. Earlier versions were made available to selected customers prior to the GA release.

> **Note**
>
> The operator has been renamed from Cloud Native PostgreSQL. Existing users
> of Cloud Native PostgreSQL will not experience any change, as the underlying
> components and resources have not changed.

## Key features in common with CloudNativePG™

- Kubernetes API integration for high availability
  - CloudNativePG™ uses the `postgresql.cnpg.io/v1` API version
  - EDB Postgres® AI for CloudNativePG™ Cluster uses the `postgresql.k8s.enterprisedb.io/v1` API version
- Self-healing through failover and automated recreation of replicas
- Capacity management with scale up/down capabilities
- Planned switchovers for scheduled maintenance
- Read-only and read-write Kubernetes services definitions
- Rolling updates for Postgres minor versions and operator upgrades
- Continuous backup and point-in-time recovery
- Connection Pooling with PgBouncer
- Integrated metrics exporter out of the box
- PostgreSQL replication across multiple Kubernetes clusters
- Separate volume for WAL files

## Features unique to EDB Postgres of Kubernetes

- [Long Term Support](#long-term-support)
- Support on IBM Power and z/Linux through partnership with IBM
- [Oracle compatibility](https://www.enterprisedb.com/docs/epas/latest/fundamentals/epas_fundamentals/epas_compat_ora_dev_guide/) through EDB Postgres Advanced Sever
- [Transparent Data Encryption (TDE)](https://www.enterprisedb.com/docs/edb-postgres-ai/platforms-and-tools/security/tde/) through EDB Postgres Advanced Server
- Cold backup support with Kasten and Velero/OADP
- Generic adapter for third-party Kubernetes backup tools

You can [evaluate EDB Postgres® AI for CloudNativePG™ Cluster for free](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/evaluation/) as part of a trial subscription.
You need a valid EDB subscription to use EDB Postgres® AI for CloudNativePG™ Cluster in production.

> **Note**
>
> Based on the [Operator Capability Levels model](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/operator_capability_levels/),
> users can expect a **"Level V - Auto Pilot"** set of capabilities from the
> EDB Postgres® AI for CloudNativePG™ Cluster Operator.

### Long Term Support

EDB is committed to declaring a Long Term Support (LTS) version of EDB Postgres® AI for CloudNativePG™ Cluster annually. 1.31 is the current LTS version. 1.18 was the
first. Each LTS version will
receive maintenance releases and be supported for an additional 12 months beyond
the last community release of CloudNativePG for the same version.

For example, v1.28 of EDB Postgres® AI for CloudNativePG™ Cluster was released in December, 2025.
Because it was declared an LTS version, it will be supported for a total of 18 months, until June, 2027.

In addition, customers will always have at least 6 months to move between LTS versions.
For example, the 1.31 LTS version was released on December 10 2026, giving ample
time to users to migrate from the 1.28 LTS ahead of the End-of-life on June 2027.

For a list of currently supported versions and their statuses, see: [Platform Compatibility](https://www.enterprisedb.com/resources/platform-compatibility#edb%20postgres%C2%AE%20ai%20for%20cloudnativepg%E2%84%A2%20cluster).

While we encourage customers to regularly upgrade to the latest version of the operator to take
advantage of new features, having LTS versions allows customers desiring additional stability to stay on the same
version for 12-18 months before upgrading.

## Licensing

EDB Postgres® AI for CloudNativePG™ Cluster works with both PostgreSQL, EDB Postgres Extended and EDB Postgres
Advanced server, and is available under the
[EDB End User License Agreement](https://www.enterprisedb.com/legal/EDB-Eula).

You can [evaluate EDB Postgres® AI for CloudNativePG™ Cluster for free](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/evaluation/) as part of a trial subscription.
You need a valid EDB subscription to use EDB Postgres® AI for CloudNativePG™ Cluster in production.

## Supported releases and Kubernetes distributions

For a list of the minor releases of EDB Postgres® AI for CloudNativePG™ Cluster that are
supported by EDB, please refer to the
["Platform Compatibility"](https://www.enterprisedb.com/resources/platform-compatibility#pgk8s)
page. Here you can also find which Kubernetes distributions and versions are
supported for each of them and the EOL dates.

### Multiple architectures

The EDB Postgres® AI for CloudNativePG™ Cluster Operator container images support the multi-arch
format for the following platforms: `linux/amd64`, `linux/arm64`, `linux/ppc64le`, `linux/s390x`.

> **Warning**
>
> EDB Postgres® AI for CloudNativePG™ Cluster requires that all nodes in a Kubernetes cluster have the
> same CPU architecture, thus a hybrid CPU architecture Kubernetes cluster is not
> supported. Additionally, EDB supports `linux/ppc64le` and `linux/s390x` architectures
> on OpenShift only.

## Supported Postgres versions

The following versions of Postgres are currently supported by version 1.31:

- PostgreSQL: 15 - 19
- EDB Postgres Advanced: 15 - 19
- EDB Postgres Extended: 15 - 19

PostgreSQL and EDB Postgres Advanced are available on the following platforms:
`linux/amd64`, `linux/ppc64le`, `linux/s390x`.\
In addition, PostgreSQL is also supported on `linux/arm64`.\
EDB Postgres Extended is supported only on `linux/amd64`.\
EDB supports operand images for `linux/ppc64le` and `linux/s390x` architectures
on OpenShift only.

## About this guide

Follow the instructions in the ["Quickstart"](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/quickstart/) to test EDB Postgres® AI for CloudNativePG™ Cluster
on a local Kubernetes cluster using Kind, or Minikube.

In case you are not familiar with some basic terminology on Kubernetes and PostgreSQL,
please consult the ["Before you start" section](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/before_you_start/).

> **Note**
>
> Although the guide primarily addresses Kubernetes, all concepts can
> be extended to OpenShift as well.

_[Postgres, PostgreSQL and the Slonik Logo](https://www.postgresql.org/about/policies/trademarks/)
are trademarks or registered trademarks of the PostgreSQL Community Association
of Canada, and used with their permission._

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
