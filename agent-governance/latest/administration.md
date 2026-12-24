---
title: Configuring
description: For administrators configuring EDB Agent Governance — managing identity providers and securing your deployment.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/administration/
lastModified: 2026-12-24T08:29:31Z
---

# Configuring

Configure EDB Agent Governance in this order:

1. Deploy the stack by following [Installing](https://www.enterprisedb.com/docs/agent-governance/latest/installing/).
2. Add your [identity providers](#managing-identity-providers).
3. [Secure the deployment](#securing-your-deployment). For the authentication model and credential handling behind these settings, see [Securing access and handling credentials](https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/).
4. Check the deployment's [health](#monitoring-your-deployment).
5. Connect your data sources: an [EDB Postgres AI database](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/), or [Hybrid Manager or Loki](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_data_sources/) for the legacy sources.

## Managing identity providers

To manage the identity providers your users sign in through, sign in at `publicBaseURL`, select the cluster name at the top of the sidebar, and then select **Identity Providers**. Only administrators see **Identity Providers**.

1. Select **Add Identity Provider** and add an OIDC, SAML, or LDAP connector for your organization's identity provider. The setup panel shows the values to register with your identity provider:

   - For OIDC, the Redirect URI.
   - For SAML, the Assertion Consumer Service URL and the Audience URI.

   > **Note**
   >
   > **Test Connection** saves the connector first, then starts a test sign-in. Use it only when you're ready to keep the values you entered.

2. Switch day-to-day login to the federated provider, and keep the bootstrap admin as a break-glass account. See [Authenticating users](https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/#authenticating-users).

3. Restrict the admin allowlist to the people who hold administrator access. See `adminEmail` in [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

## Securing your deployment

Review [Securing access and handling credentials](https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/) for credential storage, network protection, and TLS verification requirements. Then apply these two settings.

### Protecting the database volume

Keep the database volume encrypted at rest, and back it up. It holds instance access keys, cached sessions, and the identity provider connector secrets. Encrypt the underlying volume the same way described in [Storing credentials at rest](https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/#storing-credentials-at-rest). For how the volume itself is provisioned and sized, see [Configuring the Postgres database](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuring-the-postgres-database).

If the volume is lost, the databases come back empty. Register every instance and connector again, or restore them from a backup you took yourself.

### Controlling private network egress

Allow private network access for Hybrid Manager (HM) and Loki sources only when you need it. By default, the backend blocks egress to [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918), carrier-grade NAT, and IPv6 unique-local addresses, so a registered HM or Loki source can't be used to probe your internal network.

Set `bff.blockPrivateEgress=false` (a Helm value; see [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values)) only for on-premises deployments whose HM or Loki upstreams live on private addresses. Cloud metadata, loopback, and link-local addresses stay blocked regardless.

`aidb` database connections use the separate `bff.aidbBlockPrivate` setting, which defaults to `false` to allow databases on private networks. See [Prerequisites](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#prerequisites).

## Monitoring your deployment

Check that all four containers are running. See [Understanding the container stack](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#understanding-the-container-stack).

```bash
kubectl -n governance get pods
```

Watch nginx's logs for upstream errors, for example a `502` or `504` from `bff`. These usually mean the backend hasn't finished starting or is failing its OIDC discovery check:

```bash
kubectl -n governance logs -l governance.io/component=nginx
```

### Avoiding a startup crash loop

Set `bff.waitForDex=true` to avoid a short crash loop right after install. Nothing in the chart holds the stack back until Dex, the identity broker, is ready, so the backend may restart a few times until OIDC discovery against `<publicBaseURL>/sso` succeeds. The setting adds an init container that probes the issuer first, turning that crash loop into a clean wait. See [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
