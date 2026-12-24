---
title: Connectivity
product: EDB Postgres® AI for CloudNativePG™ Global Cluster
version: 2.2.1
url: https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/connectivity/
lastModified: 2026-12-17T15:36:13Z
---

# Connectivity

Information about secure network communications in an
[EDB Postgres® AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/) (PGD) cluster includes:

- [Services](#services)
- [Domain names resolution](#domain-names-resolution) using fully qualified domain names (FQDN)
- [TLS configuration](#tls-configuration)
- [Connecting from an application](#connecting-from-an-application)

> **Note**
>
> Although these topics might seem unrelated to each other, they all
> participate in the configuration of the PGD resources to make them universally
> identifiable and accessible over a secure network.

## Services

Resources in a PGD cluster are accessible through Kubernetes services. Each PGD group manages
several key services:

- A _node service_ for each node, used for internal communications.
- A _group service_ that allows EDB Postgres® AI for CloudNativePG™ Global Cluster to discover and connect
  to any node within the group.
- A _proxy service_ that enables applications to transparently access the group’s _write leader_ via
  the read-write port of the PGD _Connection Manager_ for write operations.
- A _proxy-r service_ that enables applications to transparently access the group’s _read nodes_ via
  the read-only port of the PGD _Connection Manager_ for read operations.

> **Note**
>
> The term _read nodes_ refers to nodes that are not currently designated as the write leader. In a PGD group,
> all nodes are capable of handling writes, but the write leader is the elected node that processes writes through
> the `proxy service`. The _read nodes_ accessed via the `proxy-r service` are also writable, but the read-only port provided
> by the connection manager restricts those connections to read-only operations, similar to using `SET TRANSACTION READ ONLY`.
> For more details, see [Read-only connections](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/overview/).

For an example that uses these services, see [Connecting an application to a PGD cluster](#connecting-from-an-application).

![Basic architecture of an EDB CloudNativePG Global Cluster PGD group](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/postgres_distributed_for_kubernetes/2/images/pg4k-pgd-basic-architecture-v6.png)

Each service is generated from a customizable template in the `.spec.connectivity`
section of the manifest.

All services must be reachable using their FQDN
from all the PGD nodes in all the Kubernetes clusters. See [Domain names resolution](#domain-names-resolution).

EDB CloudNativePG Global Cluster provides a service templating framework that gives you the
availability to easily customize services at the following levels:

- **Node Service Template**

  Each PGD node is reachable using a service that can be configured in the
  `.spec.connectivity.nodeServiceTemplate` section. You can leverage the variables
  `{node_svc}` and `{node_fqdn}` to substitute for the node service name and the
  node service's FQDN.

  `publishNotReadyAddresses` is managed by the operator on this template: it's
  always set to `true`, overriding any value you supply, because the operator must
  be able to reach a node whose connection manager isn't yet ready.

- **Group Service Template**
  Each PGD group has a group service that's a single entry point for the
  whole group and that can be configured in the
  `.spec.connectivity.groupServiceTemplate` section. You can leverage the variables
  `{group_svc}` and `{group_fqdn}` to substitute for the group service name and the
  group service's FQDN.

- **Proxy Service Template**

  Each PGD group has a proxy service to reach the group write leader through
  the PGD Connection Manager. It can be configured in the `.spec.connectivity.proxyServiceTemplate`
  section. This is the entry-point service for applications. You can leverage the variables
  `{proxy_svc}` and `{proxy_fqdn}` to substitute for the proxy service name and the
  proxy service's FQDN.

  `publishNotReadyAddresses` is managed by the operator on this template: it's
  always set to `false`, overriding any value you supply, because the pod readiness
  probe is what keeps client traffic off a connection manager that isn't serving.

- **Proxy Read Service Template**

  Each PGD group has a proxy service to reach the group read nodes through
  the PGD Connection Manager. It can be configured in the
  `.spec.connectivity.proxyReadServiceTemplate` section. This is the entry-point
  service for applications. You can leverage the variables `{proxy_svc}` and
  `{proxy_fqdn}` to substitute for the proxy service name and the proxy
  service's FQDN.

  `publishNotReadyAddresses` is managed by the operator on this template: it's
  always set to `false`, overriding any value you supply, because the pod readiness
  probe is what keeps client traffic off a connection manager that isn't serving.

On a data node the readiness probe is repointed from Postgres to the connection
manager's `/connection/is-ready` endpoint. This changes the pod definition and so
recreates the pod exactly once:

- On a normal join the operator repoints the node just _before_ it joins or
  creates its PGD group, while the node is still empty and serves no client, so
  live members see no routing blip. The recreation must have completed on every
  node of the group before any node joins a group or creates one, so a restart
  never lands on a node that's mid-join.
- On the physical-join path the repoint is written while the node is still
  hibernated, so its pod starts up already repointed and isn't recreated at all.
- PGD 5 nodes, and nodes whose group has routing disabled both locally and on the
  parent group, aren't repointed: they run no connection manager, or their
  connection manager will never report ready.

You can use templates to create a LoadBalancer service or to add arbitrary
annotations and labels to a service to integrate with other components
available in the Kubernetes system (that is, to create external DNS names or tweak
the generated load balancer).

Here is an example of a proxy service template, which creates a LoadBalancer proxy service. Once the
service is created, `{proxy_svc}` will be replaced with the proxy service name, and `{proxy_fqdn}` will
be replaced with the proxy service's FQDN.

```yaml
spec:
  connectivity:
    ...
    proxyServiceTemplate:
      metadata:
        annotations:
          proxy_service_name: '{proxy_svc}'
          proxy_service_fqdn: '{proxy_fqdn}'
      spec:
        loadBalancerSourceRanges:
        - 0.0.0.0/0
        ports:
        - name: postgres
          port: 5432
          protocol: TCP
          targetPort: 6432
        type: LoadBalancer
      updateStrategy: patch
```

The operator updates an existing service only when the labels, annotations or
spec of its template change. Other changes to `.spec.connectivity`, such as
the TLS configuration or the template of another service, leave the service as
is. The operator also updates the service when the inherited metadata of the
PGD group adds or changes a label or annotation. It does so in place with both
strategies, and never recreates the service for it.

`updateStrategy` controls how the operator updates an existing service:

- `patch` (default) — The service is updated in place. Labels, annotations
  and finalizers that others add to the service, for example a cloud
  controller, are kept. A label or annotation that you remove from the
  template stays on the service: remove it by hand, or use `replace`.
- `replace` — The service is deleted and created again. Use it for
  LoadBalancer services created in AWS. A recreated LoadBalancer service can
  get a new external address.

With both strategies, a label or annotation that you remove from the inherited
metadata of the PGD group stays on the services: remove it by hand.

## Domain names resolution

EDB CloudNativePG Global Cluster ensures that all resources in a PGD group have
a FQDN, and by convention uses the PGD group name as a prefix for all of them.

As a result, it expects you to define the domain name of the PGD group. This
can be done through the `.spec.connectivity.dns` section, which controls how the
FQDNs for the resources are generated with two fields:

- `domain` — Domain name for all the objects in the PGD group to use (mandatory).
- `hostSuffix` — Suffix to add to each service in the PGD group (optional).

You can't change `domain` or `hostSuffix` after the PGD group is created.

You can also define a list of additional `domain` and `hostSuffix` in
`.spec.connectivity.dns.additional`. Make sure that these additional `domain`
and `hostSuffix`  entries match with the rendered nodeServiceTemplate and groupServiceTemplate.
Node Services and Group Services with additional `domain` and `hostSuffix` entries will be included
in the Subject Alternative Name of the service certificate.

The common name of the server certificates can be built on a different domain with
`.spec.connectivity.tls.serverCert.commonNameDomain`. It does not change the names the
nodes connect to, which always come from `.spec.connectivity.dns`. See
[server certificates](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/certificates/#common-name-domain).

## TLS configuration

EDB CloudNativePG Global Cluster requires that resources in a PGD cluster communicate over a secure
connection. It relies on PostgreSQL's native support for [SSL connections](https://www.postgresql.org/docs/current/libpq-ssl.html)
to encrypt client/server communications using TLS protocols for increased
security.

Currently, EDB CloudNativePG Global Cluster requires that [cert-manager](https://cert-manager.io/) is installed.
Cert-manager was chosen as the tool to provision dynamic certificates
given that it's widely recognized as the standard in a Kubernetes
environment.

The `spec.connectivity.tls` section describes how the communication between the
nodes happens. Please refer to the [certificates section](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/certificates/) for
more details on how TLS is configured.

## Connecting from an application

Connecting to a PGD Group from an application running inside the same Kubernetes cluster
or from outside the cluster is a simple procedure. In both cases, you connect to
the proxy service of the PGD Group as the `app` user. The proxy service is a LoadBalancer
service that routes the connection to the write leader or read nodes of the PGD Group,
depending on which proxy service it's connecting to.

### Connecting from inside the cluster

When connecting from inside the cluster, you can use the proxy service name to connect
to the PGD group. The proxy service name is composed of the PGD group name plus `-proxy`, and
the optional host suffix defined in the `.spec.connectivity.dns` section of the `PGDGroup`
custom resource.

For example, if the PGD group name is `my-group`, and the host suffix is `.my-domain.com`,
the proxy service name is `my-group-proxy.my-domain.com`.

Before connecting, you need to get the password for the app user from the app user
secret. The app user name is defined by `spec.pgd.ownerName`, and the app user secret is
defined by `spec.pgd.ownerCredentialsSecret`.

You can get the username and password from the secret using the following commands:

```sh
kubectl get secret <app user secret> -o jsonpath='{.data.username}' | base64 --decode
kubectl get secret <app user secret> -o jsonpath='{.data.password}' | base64 --decode
```

With this, you have all the pieces for a connection string to the PGD group:

```text
postgresql://<app-user>:<app-password>@<proxy-service-name>:5432/<database>
```

Or, for a `psql` invocation:

```sh
psql -U <app-user> -h <proxy-service-name> <database>
```

Where `app-user` and `app-password` are the values you got from the secret,
and `database` is the name of the database you want to connect
to, defined by `spec.pgd.databaseName`. (The default is `app` for the app user.)

### Connecting from outside the Kubernetes cluster

When connecting from outside the Kubernetes cluster, in the general case,
the [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) resource or a [load balancer](https://kubernetes.io/docs/concepts/services-networking/service/#loadbalancer) is necessary.
Check your cloud provider or local installation for more information about their
behavior in your environment.

Ingresses and load balancers require a pod selector to forward connection to
the connection manager running in the data node. When configuring them, we suggest using
the following labels:

- `k8s.pgd.enterprisedb.io/group` — Set the PGD group name.
- `k8s.pgd.enterprisedb.io/workloadType` — Set to `pgd-node-data`.

If using Kind or other solutions for local development, the easiest way to
access the PGD group from outside is to use port forwarding
to the proxy service. You can use the following command to forward port 5432 on your
local machine to the proxy service:

```sh
kubectl port-forward svc/my-group-proxy.my-domain.com 5432:5432
```

Where `my-group-proxy.my-domain.com` is the proxy service name from the previous example.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
