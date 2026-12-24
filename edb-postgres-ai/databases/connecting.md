---
title: Connecting to Postgres from a client
description: Install a Postgres client, secure connections with TLS, and troubleshoot connection problems for any EDB Postgres database.
product: EDB Postgres AI
url: https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/
lastModified: 2026-12-22T11:39:55Z
---

# Connecting to Postgres from a client

Connect to any EDB Postgres database from a client such as `psql` or a driver URL, whether the database runs on [EDB Postgres Advanced Server](https://www.enterprisedb.com/docs/epas/latest/), [EDB Postgres Extended Server](https://www.enterprisedb.com/docs/pge/latest/), [PostgreSQL](https://www.enterprisedb.com/docs/supported-open-source/postgresql/), [EDB Postgres® AI Distributed (PGD)](https://www.enterprisedb.com/docs/pgd/latest/), [EDB Postgres® AI for CloudNativePG™ Cluster (PG4K)](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/), [Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/), and [Cloud Service](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/).

- [Install a client](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/installing-a-client/) with one of the `psql` install options, or skip the install entirely.
- [Secure connections on the client side](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-client-side/) with `sslmode`, root certificates, hostname matching, and direct TLS negotiation.
- [Secure connections on the server side](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-server-side/) by following the certificate setup for your product.
- [Troubleshoot connections](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/troubleshooting-connections/) by working through DNS, TCP, TLS, and authentication checks one layer at a time.

For product-specific connection steps, see [Connecting to a Cloud Service cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/connect_from_a_client/) and [Connecting to a Hybrid Manager cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/view_clusters/cluster-connect-tab/).

- [Installing a client](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/installing-a-client/): Install psql on your workstation, or connect without installing a client at all.
- [Securing client-side TLS](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-client-side/): Choose an sslmode, supply a root certificate, match hostnames, and use direct TLS negotiation so your client verifies the server.
- [Securing server-side TLS](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-server-side/): Where to find the TLS certificate setup for PostgreSQL, EDB Postgres® AI for CloudNativePG™ Cluster, and EDB Postgres® AI Distributed, and how Hybrid Manager handles it.
- [Troubleshooting connections](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/troubleshooting-connections/): Find which layer a failed Postgres connection is failing at, with checks for quoting, DNS, TCP, TLS, and authentication.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
