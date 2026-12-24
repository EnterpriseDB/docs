---
title: Securing access and handling credentials
description: How EDB Agent Governance authenticates users, connects to aidb, Hybrid Manager, and Loki sources, stores upstream credentials, and treats your data.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/
lastModified: 2026-12-24T08:29:31Z
---

# Securing access and handling credentials

Secure access to EDB Agent Governance and protect the credentials and data it holds. The viewer reads AI agent telemetry from Postgres databases running the `aidb` extension (see [Connecting an EDB Postgres AI database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/)) and, on the legacy path, Postgres query logs from Hybrid Manager (HM) or a standalone Loki instance (see [Connecting Hybrid Manager or Loki](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/)). Both can contain sensitive data, and the viewer holds credentials for every upstream source it audits.

Review the two authentication layers. All credentials live server-side, and none are exposed to the browser:

| Layer                   | Question it answers                                          | Mechanism                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| User authentication     | Who can sign in to the viewer?                               | Identity federation through [Dex](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#understanding-the-container-stack) (OIDC)     |
| Upstream authentication | How does the backend reach the source database, HM, or Loki? | A read-only Postgres role for `aidb` databases; a machine user API key for HM and, when the Loki endpoint needs one, an authorization header for Loki |

## Authenticating users

Review how sign-in works. Users sign in through [Dex](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#understanding-the-container-stack), which federates to your upstream identity providers:

1. The backend is an OIDC client of Dex. Dex brokers login to the configured connector — OIDC, SAML, or LDAP — and reports which identity provider authenticated the user.
2. On success, the backend mints a server-side session: a signed cookie, with refresh and ID tokens encrypted at rest. Tokens never reach the browser.

Use the bootstrap admin for first login. A bootstrap admin exists before any identity provider is configured. Add a federated identity provider, and then switch day-to-day login to it. See [Managing identity providers](https://www.enterprisedb.com/docs/agent-governance/latest/administration/#managing-identity-providers).

A user is an administrator if their email is in the admin allowlist, or if their `groups` claim includes `governance-admin`. Admin-only surfaces, such as identity provider management, are gated on this. See `adminEmail` in [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

Control session lifetime with `bff.idleTTL` and `bff.absoluteTTL`, and with `bff.samlIdleTTL` and `bff.samlAbsoluteTTL` for SAML sessions. See [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

## Authenticating upstream sources

Connect the backend to each `aidb` database with a dedicated read-only login role over TLS. Prefer `sslmode=verify-full` to verify both the certificate and the host name. A client certificate is optional. Grant access to the telemetry tables and, for the Agents roster, the required catalog columns. Don't grant write privileges or `aidb` administration rights. See [Creating the viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role), [Registering the database as an instance](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#registering-the-database-as-an-instance), and the TLS requirements in [Prerequisites](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#prerequisites). The connection string and certificates are encrypted at rest and never returned to the browser. Never set `bff.aidbAllowInsecureTLS` in production. It's for development only.

For the legacy [HM](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/#adding-an-hm-instance) and [Loki](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/#adding-a-loki-instance) sources, the backend authenticates using a machine user API key for HM and, when the Loki endpoint needs one, an authorization header for Loki — shared credentials that grant access to an entire HM dataplane or Loki instance. These credentials are:

- Created in the HM admin portal (for HM instances) or configured externally (for Loki).
- Stored in the backend's Postgres database.
- Injected server-side on every proxied request.
- Never included in responses to the browser — the backend clears them before it sends a response.

Review the header the backend adds for each instance type:

| Instance type | Header          | Format                                                  |
| ------------- | --------------- | ------------------------------------------------------- |
| HM            | `x-access-key`  | The raw key value, for example `hmak_abc123...`         |
| Loki          | `Authorization` | The full header value, for example `Bearer token123...` |

## Storing credentials at rest

Review the two credential stores the backend maintains in its Postgres databases:

- The viewer's database holds instance credentials — `aidb` connection strings and certificates, and HM and Loki access keys — and user sessions.
- The Dex database holds identity provider connector secrets, such as OIDC client secrets and LDAP bind passwords, in cleartext.

> **Important**
>
> The Dex connector credentials have no application-layer encryption, so volume-level encryption is the protection that matters.

Keep the underlying storage volume on encrypted-at-rest storage — LUKS or dm-crypt, cloud disk encryption, or an equivalent. See [Protecting the database volume](https://www.enterprisedb.com/docs/agent-governance/latest/administration/#protecting-the-database-volume).

## Protecting the network

Review the network-level protections the viewer enforces.

### Verifying TLS

Supply a CA bundle to trust a self-signed or private-CA issuer. Set `bff.extraTrustedCABundle`. The bundle is added to the system trust pool rather than bypassing verification. OIDC TLS verification — for discovery, JWKS, and token exchange — is always on and can't be disabled. See [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

### Controlling upstream egress

Allow private network ranges only for on-premises deployments whose HM or Loki upstreams legitimately live on private IPs: set `bff.blockPrivateEgress=false`. By default, the backend blocks HM and Loki instance egress to private network ranges so that a registered instance can't be used to probe your internal network. Cloud metadata, loopback, and link-local addresses stay blocked regardless. See [Controlling private network egress](https://www.enterprisedb.com/docs/agent-governance/latest/administration/#controlling-private-network-egress).

To refuse `aidb` connection strings that point at private network ranges, set the chart value `bff.aidbBlockPrivate` to `true`. Source databases running `aidb` usually live on private addresses, so this guard is off for them by default.

### Protecting webhook notifications

The backend encrypts webhook URLs for notifications, and the dashboard shows only the host name. See [Understanding webhook security](https://www.enterprisedb.com/docs/agent-governance/latest/notifications/#understanding-webhook-security) for the egress rules, redirect handling, and logging.

### Restricting cross-origin requests

The viewer and its backend are served from a single origin in normal operation, so cross-origin access to the backend API is restricted to the origins you explicitly allow.

## Handling data

Review what data the viewer reads. For an `aidb` database, the viewer reads the spans and log records `aidb` stored: the SQL text agents executed, tool calls, agent and purpose attributes, governance decisions, and timing. Reads never write to the source database. For HM and Loki sources, the viewer reads Postgres query logs that include the SQL text agents executed, along with execution metadata such as the target database, Postgres role, and duration.

Limit access to the viewer, and choose a [telemetry retention period](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#handling-retention-and-missing-data) appropriate for the data it reads, because SQL text and error messages can contain sensitive values. By default, `aidb` keeps bound parameter placeholders in recorded SQL. Enabling `aidb.otel_capture_query_parameters` includes their values (see [Configuring AIDB — OpenTelemetry tracing](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#opentelemetry-tracing)). Literal values already written in SQL and values included in database error messages can still appear when parameter capture is off.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
