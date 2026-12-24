---
title: Troubleshooting connections
description: Find which layer a failed Postgres connection is failing at, with checks for quoting, DNS, TCP, TLS, and authentication.
product: EDB Postgres AI
url: https://www.enterprisedb.com/docs/edb-postgres-ai/databases/connecting/troubleshooting-connections/
lastModified: 2026-12-22T11:39:55Z
---

# Troubleshooting connections

Find where a failed connection breaks by testing one layer at a time, from the shell up to authentication. Stop at the first check that fails and fix that layer before you move on.

## Checking quoting and the shell

Quote the whole connection URL, or use the keyword form, which has no special characters. The `&` character in a URL query string has a meaning in most shells. An unquoted URL runs the command in the background and drops every parameter after the first `&`, including `sslmode`. If the output shows a job number such as `[1] 5722`, the shell backgrounded the command at an unquoted `&`.

```shell
psql "host=db.example.com port=5432 dbname=app user=app sslmode=verify-full sslrootcert=/path/to/ca.pem"
```

## Checking the Domain Name System (DNS)

Confirm that the hostname resolves to an address from the machine where you run the client.

```shell
getent hosts <host>
nslookup <host>
```

On Windows, use `Resolve-DnsName <host>` in PowerShell. A name that resolves in Windows but not in Windows Subsystem for Linux (WSL) points to a WSL or virtual private network (VPN) resolver problem, not a Postgres problem. For an application pod on the same Kubernetes cluster, a service name resolves within its namespace, and `service.namespace` resolves across namespaces.

## Checking the Transmission Control Protocol (TCP) path

Confirm that the machine can reach the database host on the port you connect to.

```shell
nc -vz <host> <port>
```

On Windows, use `Test-NetConnection <host> -Port <port>`. A timeout points to a firewall, route, or VPN. A refusal means nothing is listening on that port. For EDB Postgres® AI Distributed (PGD), check the Connection Manager port, usually 6432 for read-write or 6433 for read-only, instead of the Postgres port.

## Checking the Transport Layer Security (TLS) handshake

Confirm that the server completes a TLS handshake and presents the certificate you expect. Use the command that matches how you connect.

For standard negotiation, use:

```shell
openssl s_client -starttls postgres -connect <host>:<port>
```

For direct negotiation, use:

```shell
openssl s_client -connect <host>:<port> -servername <host> -alpn postgresql
```

Check the certificate chain, the subject alternative names, and the verify result.

## Checking authentication

Confirm that the server accepts your credentials once the earlier layers pass. From this point, `psql` errors are specific to authentication. Use the `\conninfo` meta-command to see the protocol and cipher in use.

For PGD, authentication through Connection Manager can fail for a role whose password was set while disconnected from a PGD-enabled database, or with `bdr.role_replication` set to `off`. Set or change role passwords while connected to a PGD-enabled database with `bdr.role_replication` set to `on`. See [Connection Manager authentication](https://www.enterprisedb.com/docs/pgd/latest/connection-manager/authentication/).

## Mapping common errors to layers

Match the error message you see to the layer that's failing, then repeat the check for that layer.

| Message                                                                                                     | Layer                | Usual cause                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `could not translate host name ... Name or service not known`                                               | DNS                  | Wrong name, or the resolver can't see the corporate zone.                                                                                 |
| `weak sslmode "prefer" may not be used with sslnegotiation=direct`                                          | Client configuration | An unquoted `&` dropped `sslmode`, or the URL omitted it.                                                                                 |
| `server closed the connection unexpectedly`                                                                 | TCP or TLS           | Wrong port, a route or proxy mismatch, or a negotiation mismatch.                                                                         |
| A TLS handshake error right after an attempt with `sslnegotiation=direct` against a Connection Manager port | TLS negotiation      | Connection Manager doesn't support direct negotiation. Remove `sslnegotiation=direct`, and don't connect through a TLS passthrough route. |
| Certificate verify failed or hostname mismatch                                                              | TLS trust            | The client doesn't trust the CA, or the hostname isn't in the certificate's SANs.                                                         |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
