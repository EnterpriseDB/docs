---
title: Securing client application connections
description: How to configure SSL, authentication, and endpoints for client application access to a PGD cluster.
product: EDB Postgres® AI Distributed
version: 6.5.1
url: https://www.enterprisedb.com/docs/pgd/latest/ensuring-security/access-controls/client-connections/
lastModified: 2026-12-22T11:39:55Z
---

# Securing client application connections

Client application connections to PGD pass through Connection Manager, which provides read-write and read-only routing endpoints. Securing this path requires configuration at two points: on the client-facing side, to control how applications authenticate and connect, and on the backend side, to control how Connection Manager authenticates to Postgres nodes on behalf of clients.

For client installation, `sslmode` settings, and connection troubleshooting, see [Connecting to Postgres from a client](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/).

## Securing client to Connection Manager connections

Enable SSL and configure authentication to encrypt application traffic and control which clients can connect to the cluster.

### Enabling SSL

To use SSL for client connections, the data directory on each node must contain the node's server certificate, `server.crt`, and its private key, `server.key`. See [SSL certificate setup](https://www.postgresql.org/docs/current/ssl-tcp.html) in the PostgreSQL documentation for guidance on generating them.

Enable SSL in `postgresql.conf` on each node:

```ini
ssl = on
ssl_cert_file = 'server.crt'
ssl_key_file = 'server.key'
```

From PGD 6.5.1, Connection Manager offers TLS to clients only when `ssl` is `on`, as Postgres does. In PGD 6.5.0, it offered TLS whenever `ssl_cert_file` and `ssl_key_file` pointed to existing files, whatever `ssl` was set to. With `ssl` on, both `ssl_cert_file` and `ssl_key_file` must be set. The HTTPS status port is the exception. See [Enabling HTTPS on the HTTP endpoint](#enabling-https-on-the-http-endpoint).

> **Warning: Set ssl = on before upgrading**
>
> If clients connect to Connection Manager over TLS, set `ssl = on` in `postgresql.conf` on each node before you upgrade to PGD 6.5.1 or later. Otherwise Connection Manager stops offering TLS after the upgrade, and clients that require TLS can't connect. See [Planning an upgrade](https://www.enterprisedb.com/docs/pgd/latest/upgrades/planning_upgrade/#reviewing-changes-before-you-upgrade).

Restart Postgres on each node to apply the change:

```bash
pg_ctl restart -D "$PGDATA"
```

If `server.key` is encrypted, Connection Manager supports `ssl_passphrase_command` to decrypt it. The key must be in PKCS#8 format with AES encryption.

> **Note**
>
> Connection Manager doesn't support direct SSL negotiation or ALPN, so clients can't use `sslnegotiation=direct`, and TLS passthrough routes and SNI-based routers can't reach it. Expose its ports through a layer 4 load balancer or Service that passes TLS traffic through unchanged. For details, see [Using direct TLS negotiation](https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/securing-connections-client-side/#using-direct-tls-negotiation).

#### Meeting SSL certificate requirements

Connection Manager uses rustls for TLS, which enforces stricter certificate requirements than OpenSSL. At startup, Connection Manager loads the certificate and key named by `ssl_cert_file` and `ssl_key_file`. It doesn't start if the certificate isn't X.509 v3 or the key doesn't match the certificate. EDB packages, except on s390x, are built with FIPS support, so Connection Manager uses only [FIPS 140-3](https://csrc.nist.gov/pubs/fips/140-3/final) approved TLS algorithms.

Stricter rules apply when Connection Manager connects to a node whose connection string sets `sslmode=verify-ca` or `verify-full`. Connection Manager uses the node's `route_dsn` option if set, otherwise the node's `interface_connstr`. It uses only the first host and port in that connection string. The node's certificate:

- Must not be a CA certificate. Set `basicConstraints: CA:FALSE`, or omit `basicConstraints`.
- Must include `serverAuth` in `extKeyUsage`, if the certificate has `extKeyUsage`.
- Must include the host from the connection string in `subjectAltName` when you use `verify-full`. Connection Manager matches a host name only against DNS entries and an IP address only against IP address entries. If the connection string uses an IP address and the certificate lists it as a DNS entry, the check fails. Connection Manager never reads the common name (CN).

With `verify-ca`, Connection Manager runs every check except the name match.

Include in `subjectAltName` every hostname that applications, Connection Manager, and PGD nodes use to reach the node, including the hostnames of load balancers, layer 4 proxies, and virtual IPs. Also copy the common name into `subjectAltName`.

Certificates that Connection Manager verifies must use RSA keys of at least 2048 bits, ECDSA or Ed25519 keys, and SHA-256 or stronger signatures. SHA-1, MD5, and DSA aren't supported. Connection Manager verifies node certificates when you use `verify-ca` or `verify-full` and, from 6.5.1, client certificates.

PGD replication connects through libpq, which is more lenient. A certificate that works for replication can still fail the Connection Manager checks. In that case, Connection Manager starts but fails to connect to the backend nodes.

With `verify-ca` or `verify-full`, set `sslrootcert` in the node's connection string. Connection Manager fails and keeps restarting without a usable root certificate, which affects every client.

### Configuring authentication

Connection Manager supports most of the authentication methods available in Postgres. Configure authentication by adding rules to [`pg_hba.conf`](https://www.postgresql.org/docs/current/auth-pg-hba-conf.html) on each node, then reload Postgres to apply them.

For the supported authentication methods, see [Connection Manager authentication methods](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/authentication/#connection-manager-authentication-methods). We don't recommend using `cert` authentication with Connection Manager. See [Using client certificate authentication](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/authentication/#using-client-certificate-authentication) for details.

Add rules to `pg_hba.conf` on each node to control which clients can connect and how they authenticate. For example, to require password authentication from application servers:

```ini
hostssl   all   all   10.0.0.0/8   scram-sha-256
```

After editing `pg_hba.conf`, reload Postgres to apply the changes:

```bash
pg_ctl reload -D "$PGDATA"
```

> **Note**
>
> Where a `pg_hba.conf` rule is not supported by Connection Manager, it is logged as a warning and ignored. Connection Manager continues to operate using the rules it does support. Review the Postgres server log after any `pg_hba.conf` change to check for unsupported rules.

### Configuring endpoints

Connection Manager exposes three endpoints: a read-write endpoint that routes traffic to the primary node, a read-only endpoint that load balances across replicas, and an HTTP endpoint for the management API. Configure endpoint ports if the defaults conflict with other services in your environment. You can also cap connection counts to protect the database, or enable HTTPS on the HTTP endpoint.

| Option            | Default                              | Purpose                            |
| ----------------- | ------------------------------------ | ---------------------------------- |
| `read_write_port` | Postgres port + 1000 (usually 6432)  | Read-write connections             |
| `read_only_port`  | `read_write_port` + 1 (usually 6433) | Read-only connections              |
| `http_port`       | `read_write_port` + 2 (usually 6434) | HTTP management API (returns JSON) |

Configure these using `pgd group set-option`:

```bash
pgd group set-option --group-name <group_name> read_write_port <port>
```

#### Enabling HTTPS on the HTTP endpoint

By default, the HTTP management endpoint uses plain HTTP. To enable HTTPS:

1. Set `use_https` to `true`:

   ```bash
   pgd group set-option --group-name <group_name> use_https true
   ```

2. Connection Manager uses the same `server.crt` and `server.key` files configured in the [Enabling SSL](#enabling-ssl) section. Make sure these files are present in the data directory on each node.

> **Note**
>
> HTTPS can be enabled even if `ssl = on` is not set globally in Postgres. If either certificate file is missing, Connection Manager falls back to plain HTTP regardless of the `use_https` setting. From PGD 6.5.1, it also logs a `WARNING`, and the HTTPS endpoint doesn't ask clients for a certificate.

#### Setting connection limits

Connection Manager enforces separate limits for client and server connections on each endpoint, defaulting to `max_connections` from `postgresql.conf`. To override a limit:

```bash
pgd group set-option --group-name <group_name> read_write_max_client_connections <value>
```

| Option                              | Default           | Description                                       |
| ----------------------------------- | ----------------- | ------------------------------------------------- |
| `read_write_max_client_connections` | `max_connections` | Maximum client connections on the read-write port |
| `read_write_max_server_connections` | `max_connections` | Maximum server connections for read-write traffic |
| `read_only_max_client_connections`  | `max_connections` | Maximum client connections on the read-only port  |
| `read_only_max_server_connections`  | `max_connections` | Maximum server connections for read-only traffic  |

> **Note**
>
> The server connection limits (`read_write_max_server_connections` and `read_only_max_server_connections`) are currently applied per user. This is a known limitation that is planned to be lifted in a future release.

#### Setting consensus timeout

By default, Connection Manager refuses connections immediately when it loses quorum, which protects against routing traffic to a cluster that can't guarantee consistency. Setting a consensus timeout gives the cluster a grace period to recover before connections are refused, which improves availability during transient failures at the cost of accepting connections while the cluster state is uncertain. Set this value only if your application can tolerate the uncertainty during the grace period.

```bash
pgd group set-option --group-name <group_name> read_write_consensus_timeout <seconds>
```

## Securing Connection Manager to node connections

When Connection Manager accepts a client connection, it connects to the appropriate backend node using the client's credentials. Each backend node must have a `pg_hba.conf` rule that permits this connection from Connection Manager.

SCRAM-SHA-256 is the recommended authentication method for these backend connections. We don't recommend using `cert` authentication for client connections with Connection Manager. Client certificates can't be forwarded, so when clients authenticate with `cert`, the Connection Manager-to-node connection must use a different authentication method, such as `trust`.

1. Add a rule to `pg_hba.conf` on each node to allow Connection Manager to connect as client users:

   ```ini
   hostssl all all <node_address>/32 scram-sha-256
   ```

   Replace `<node_address>` with the address from which Connection Manager connects to Postgres on that node.

2. After editing `pg_hba.conf`, reload Postgres to apply the changes:

   ```bash
   pg_ctl reload -D "$PGDATA"
   ```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
