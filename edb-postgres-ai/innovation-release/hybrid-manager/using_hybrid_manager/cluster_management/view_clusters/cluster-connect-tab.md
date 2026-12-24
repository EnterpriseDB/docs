---
title: Cluster connections
description: Learn how to connect to a Hybrid Manager cluster.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/view_clusters/cluster-connect-tab/
lastModified: 2026-12-22T11:39:55Z
---

# Cluster connections

Use the **Connect** tab to get the connection information for the cluster and a user with the edb\_admin role to connect to the `edb_admin` database in the cluster.

If the cluster is a distributed high-availability cluster, the connection information is provided for each data group in the cluster.

For client installation, TLS, and troubleshooting guidance, see [Connecting to Postgres from a client](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/).

## Connection information

You can see the following connection information:

- **Read/Write URI**:
  The connection string for connecting to the cluster with read/write access. This is the same as the psql command line in the **Quick Connect** section.
- **Dbname**:
  The name of the database to connect to. The database name is `edb_admin`, or `bdrdb` for a distributed high availability cluster.
- **Read/write Host**:
  The hostname or IP address of the cluster for read/write access.
- **Port**:
  The port to connect to. For your read-write endpoint, the port is typically `5432`, or `6432` for a distributed high availability cluster.
- **User**:
  The user to connect as. This is always edb\_admin.

You can copy each of these fields to use for starting connection attempts to the database.

## Read-only connection information

If you enabled a read-only connection when creating or editing your cluster, the **Connect** tab also displays a read-only connection string. Use this connection string to route read-only operations to standby replicas (for HA clusters) or to nodes that aren't currently designated as the write leader (for DHA clusters), reducing load on the primary instance.

You can see the following read-only connection information:

- **Read-only URI**:
  The connection string for connecting to the cluster for read-only access.
- **Read-only Host**:
  The hostname or IP address of the read-only endpoint.

For DHA clusters, read-only connection information is provided separately for each data group.

To enable or configure a read-only connection, see [Cluster setup](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/cluster-settings/#connections-read-only) for HA clusters, or [Data groups](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/#connections-read-only) for DHA clusters.

## Getting the CA certificate

Get the CA certificate for a cluster to connect with `sslmode=verify-ca` or `sslmode=verify-full`. Hybrid Manager manages the CA, and this tab doesn't show the certificate. Extract the certificate from the cluster's Kubernetes secret with `kubectl`, which needs read access to secrets in the cluster's namespace. Extract only the `ca.crt` key, as in the following examples.

### Single node and high availability clusters

Each replica of a cluster has an ID, which is the cluster ID followed by `-a`, `-b`, and so on. For example, the cluster `p-bpwqqszyux` has the replica `p-bpwqqszyux-a`. Each replica's CA certificate is in a secret named `<replica-id>-ca`, in the namespace named `<replica-id>`. For the replica `p-bpwqqszyux-a`, run:

```shell
kubectl get secret p-bpwqqszyux-a-ca -n p-bpwqqszyux-a -o jsonpath='{.data.ca\.crt}' | base64 -d > ca.crt
```

### Distributed high availability clusters

All groups in a cluster share the same CA certificate, including clusters with several data groups and witness groups, even when the groups span multiple Hybrid Manager locations. The certificate is in a secret named `server-ca-key-pair`, in each group's namespace. The group ID is the cluster ID followed by `-a`, `-b`, and so on. For example, the cluster `p-nceldp7urn` has the group `p-nceldp7urn-a`. For that group, run:

```shell
kubectl get secret server-ca-key-pair -n p-nceldp7urn-a -o jsonpath='{.data.ca\.crt}' | base64 -d > ca.crt
```

To use the certificate to connect, see [Providing a root certificate](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-client-side/#providing-a-root-certificate).

## `.pgpass` blob

You can copy and paste a `.pgpass` blob into your `.pgpass` file so you can connect to the cluster without entering a password. This is useful for automating connections to the cluster, such as in scripts or applications. Replace the placeholder with the actual password. To prevent unauthorized access, ensure that you have the correct permissions set on the `.pgpass` file. Set the permissions to `0600` (read and write for the user only).

For more information about the `.pgpass` file, see the [PostgreSQL documentation](https://www.postgresql.org/docs/current/libpq-pgpass.html).

## `.pg_service.conf` blob

You can copy and paste a `.pg_service.conf` blob into your `.pg_service.conf` file so you can connect to the cluster by referring to it by a _service name_. Doing so makes it easier to remember connections to the cluster. In combination with the `.pgpass` blob, you can connect by specifying the service name. For more information about the `.pg_service.conf` file, see the [PostgreSQL documentation](https://www.postgresql.org/docs/current/libpq-pgservice.html).

The `pgpass` and `.pg_service.conf` files are supported by any Postgres client application that uses libpq.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
