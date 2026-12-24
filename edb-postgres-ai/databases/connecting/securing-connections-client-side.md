---
title: Securing connections on the client side
description: Choose an sslmode, supply a root certificate, match hostnames, and use direct TLS negotiation so your client verifies the server.
product: EDB Postgres AI
url: https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-client-side/
lastModified: 2026-12-22T11:39:55Z
---

# Securing connections on the client side

Encrypt your connection to Postgres with Transport Layer Security (TLS) and verify that you're talking to the right server. For most connections, connect with `sslmode=verify-full`, give the client the root certificate that signed the server's certificate, and use a hostname that the certificate lists.

## Choosing an sslmode

Set the [`sslmode`](https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-CONNECT-SSLMODE) parameter to control whether the client encrypts the connection and whether it verifies the server. Modes run from weakest to strongest.

| Mode          | Behavior                                                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `disable`     | No TLS.                                                                                                                           |
| `allow`       | Tries without TLS first, then with TLS.                                                                                           |
| `prefer`      | Tries TLS first, then falls back to no TLS. The libpq default.                                                                    |
| `require`     | Requires TLS but doesn't verify the server certificate.                                                                           |
| `verify-ca`   | Requires TLS and verifies that a trusted CA signed the certificate.                                                               |
| `verify-full` | Also verifies that the certificate matches the hostname you connected to. Use it for public connections and in most environments. |

## Providing a root certificate

Give the client the certificate authority (CA) certificate that signed the server's certificate, so the client can verify the server. The `verify-ca` and `verify-full` modes need it.

1. Get the CA certificate in PEM format. Where you get it depends on who runs the server:

   - **Cloud Service.** A public CA, Let's Encrypt, signs the certificates. Your system might already trust it. If not, download the [Let's Encrypt CA certificate](https://letsencrypt.org/certificates/). See [Recommended settings for SSL mode](https://www.enterprisedb.com/docs/edb-postgres-ai/cloud-service/using_cluster/connect_from_a_client/#recommended-settings-for-ssl-mode).
   - **EDB Postgres® AI for CloudNativePG™ Cluster.** By default, the operator generates a self-signed CA for each cluster. To get it, see [Certificates](https://www.enterprisedb.com/docs/postgres_for_kubernetes/latest/certificates/).
   - **Hybrid Manager.** Hybrid Manager manages the CA. To get it, see [Cluster connections](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/view_clusters/cluster-connect-tab/#getting-the-ca-certificate) in the Hybrid Manager documentation.
   - **Self-managed EDB Postgres® AI Distributed (PGD) and other servers.** Ask the administrator who maintains the CA for its certificate.

2. Save the CA certificate on the machine where you run the client, for example as `~/.postgresql/root.crt`. If the server's certificates come from more than one CA, put every CA certificate in the same file, one after another, and update the file when CAs change. The client reads `~/.postgresql/root.crt` by default, so you don't need to set `sslrootcert` if you save the file there.

3. Set `sslmode=verify-full`, and point the client at the file with `sslrootcert` unless you saved it as `~/.postgresql/root.crt`. Quote the whole connection string or URL so the shell doesn't treat characters such as `&` as commands and drop parameters:

   ```shell
   psql "host=db.example.com port=5432 dbname=app user=app sslmode=verify-full sslrootcert=/path/to/ca.pem"
   ```

   For PGD, use the Connection Manager port instead of 5432. See [Securing connections on the server side](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-server-side/#setting-up-tls-on-pgd-with-connection-manager).

   If a public CA that your operating system already trusts signed the server certificate, set `sslrootcert=system` instead of a file path. This option requires `psql` or another libpq-based client from Postgres 16 or later. It also makes `verify-full` the default `sslmode`, and any weaker mode produces an error.

4. Confirm that the connection is encrypted. In `psql`, run the `\conninfo` meta-command. The output includes an `SSL connection` line with the protocol and cipher.

## Connecting with a listed hostname

Connect with a hostname that appears in the server certificate's subject alternative names (SANs) when you use `verify-full`. If the hostname isn't listed, the connection fails with a hostname mismatch error, even when the CA is trusted.

Set `host` in your connection string to the hostname from your connection details. Don't use an IP address or an alias unless the certificate lists it. For example, if the certificate lists `db.example.com`, connect with the following command:

```shell
psql "host=db.example.com port=5432 dbname=app user=app sslmode=verify-full sslrootcert=/path/to/ca.pem"
```

Replacing `db.example.com` with the server's IP address, such as `192.0.2.10`, fails verification because the certificate doesn't list the address.

If the connection fails with a hostname mismatch, check which names the certificate lists. See [Checking the Transport Layer Security (TLS) handshake](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/troubleshooting-connections/#checking-the-transport-layer-security-tls-handshake). If your hostname isn't listed, connect with a name that is. On a server you manage, you can also reissue the server certificate with your hostname added to the SANs. When you connect through a route, load balancer, or proxy, the external hostname must be in the SANs. For Hybrid Manager clusters, if `verify-full` fails with a hostname mismatch, see the [known issues](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/known_issues/).

## Using direct TLS negotiation

Use direct TLS negotiation when your connection passes through a router or proxy that routes traffic by Server Name Indication (SNI) or Application-Layer Protocol Negotiation (ALPN) without decrypting it, such as a TLS passthrough route.

PGD Connection Manager doesn't support `sslnegotiation=direct` or ALPN in any PGD release, so a TLS passthrough route or an SNI-based router in front of it can't work. Connect applications to its read-write or read-only port, usually 6432 and 6433, with the default `sslnegotiation=postgres`. The same limitation applies to Hybrid Manager [distributed high availability clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/overview/database_types/#distributed-high-availability). See [Using TLS on Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-server-side/#using-tls-on-hybrid-manager).

To reach Connection Manager from outside the cluster, use a layer 4 path that passes TLS traffic through unchanged, such as a LoadBalancer or NodePort Service or an external TCP load balancer. OpenShift routes can't expose it, because edge and re-encrypt routes can't terminate Postgres TLS. With `verify-full`, add the load balancer's hostname to the certificate's SANs.

Direct negotiation works only against a node's Postgres port, which bypasses Connection Manager routing.

By default, the client first asks the server whether it supports TLS, and the TLS handshake starts only after the server replies. A router or proxy that doesn't understand the Postgres protocol can't handle that exchange. Set `sslnegotiation=direct` so the client starts the TLS handshake as soon as the TCP connection opens. Both the client (libpq) and the server must be version 17 or later.

Add `sslnegotiation=direct` to your connection string, alongside the other TLS parameters. Use the hostname and port that your router or proxy exposes. For example:

```shell
psql "host=db.example.com port=443 dbname=app user=app sslmode=verify-full sslrootcert=/path/to/ca.pem sslnegotiation=direct"
```

Set `sslmode=require` or stronger when you use direct negotiation. If `sslmode` is missing or weaker, libpq stops with an error like the following:

```text
weak sslmode "prefer" may not be used with sslnegotiation=direct (use "require", "verify-ca", or "verify-full")
```

After you connect, check the SSL line in the `psql` banner. It shows `ALPN: postgresql` when direct negotiation was used.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
