---
title: Securing connections on the server side
description: Where to find the TLS certificate setup for PostgreSQL, EDB Postgres® AI for CloudNativePG™ Cluster, and EDB Postgres® AI Distributed, and how Hybrid Manager handles it.
product: EDB Postgres AI
url: https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-server-side/
lastModified: 2026-12-22T11:39:55Z
---

# Securing connections on the server side

Set up TLS on the server by following the instructions for your product. Setup differs by product, so use the product pages as the source of truth.

## Setting up TLS on PostgreSQL, EDB Postgres Advanced Server, and EDB Postgres Extended Server

Set `ssl = on`, `ssl_cert_file`, and `ssl_key_file` in `postgresql.conf`. Then add `hostssl` rules to `pg_hba.conf` to require TLS for selected connections. See [Secure TCP/IP connections with SSL](https://www.postgresql.org/docs/current/ssl-tcp.html) in the PostgreSQL documentation.

## Setting up TLS on CloudNativePG Cluster

Let the operator manage a certificate authority (CA) and issue server and client certificates. By default, the operator creates a CA for each cluster, and Postgres terminates TLS with it. You can supply your own certificates instead. See [Client TLS/SSL connections](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/ssl_connections/) and [Certificates](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/certificates/).

## Using TLS on Hybrid Manager

Hybrid Manager (HM) manages the CA and server certificates for its clusters, including distributed high availability clusters, which run EDB Postgres® AI Distributed (PGD). You don't set up server TLS. To get the CA certificate for a cluster, see [Cluster connections](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/view_clusters/cluster-connect-tab/#getting-the-ca-certificate) in the HM documentation.

## Setting up TLS on PGD with Connection Manager

Set up TLS for [Connection Manager](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/) by following [Securing client application connections](https://www.enterprisedb.com/docs/pgd/latest/ensuring-security/access-controls/client-connections/). Connection Manager runs as part of the Postgres server and reads the same TLS and authentication settings.

HM [distributed high availability clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/database_types/#distributed-high-availability) don't need that setup, because HM [manages their TLS](#using-tls-on-hybrid-manager).

Connect applications to the Connection Manager read-write or read-only port instead of the Postgres port, which bypasses Connection Manager. For the default ports, see [Configuring endpoints](https://www.enterprisedb.com/docs/pgd/latest/ensuring-security/access-controls/client-connections/#configuring-endpoints).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
