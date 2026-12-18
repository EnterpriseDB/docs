---
title: Use cases
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 1.2.3
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/1/use_cases/
lastModified: 2026-12-10T22:26:47Z
---

# Use cases

EDB Postgres® AI for CloudNativePG™ Global Cluster (CNPG-GC) was designed to work with applications
that reside in the same Kubernetes cluster for a full cloud native
experience.

However, it might happen that, while the database can be hosted
inside a Kubernetes cluster, applications can't be containerized
at the same time and need to run in a traditional environment such
as a VM.

The following is a summary of the basic considerations. See the
[EDB Postgres for Kubernetes documentation](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/use_cases/)
for more detail.

## Case 1: Applications inside Kubernetes

In a typical situation, the application and the database run in the same
namespace inside a Kubernetes cluster.

![Application and Database inside Kubernetes](https://media.githubusercontent.com/media/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/postgres_distributed_for_kubernetes/1/images/apps-in-k8s.png)

The application, normally stateless, is managed as a standard deployment,
with multiple replicas spread over different Kubernetes nodes and internally
exposed through a ClusterIP service.

The service is exposed externally to the end user through an Ingress and the
provider's load balancer facility by way of HTTPS.

## Case 2: Applications outside Kubernetes

Another possible use case is to manage your [EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD) database inside
Kubernetes while having your applications outside of it, for example, in a
virtualized environment. In this case, PGD is represented by an IP
address or host name and a TCP port, corresponding to the defined Ingress
resource in Kubernetes.

The application can still benefit from a TLS connection to PGD.

![Application outside Kubernetes](https://media.githubusercontent.com/media/EnterpriseDB/docs/a0d5a1436b1ad6b411d758b6b4a043468c11dc1e/product_docs/docs/postgres_distributed_for_kubernetes/1/images/apps-outside-k8s.png)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
