---
title: Configuring your IdP in the HM console
description: Configure IdPs in the HM console.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/idp_management/config_idp_hm/
lastModified: 2026-12-18T15:37:45-05:00
---

# Configuring your IdP in the HM console

The identity provider (IdP) configuration workflow in the Hybrid Manager (HM) console automates the integration process. When you use this workflow, you don't need to manually modify the Helm chart or restart the workload. The workflow makes deployment consistent and reduces downtime.

> **Important**
>
> You must be an HM organization owner to configure an IdP in HM.

## Configuring a SAML IdP

You can use any IdP that supports SAML 2.0, such as Okta, Microsoft Entra ID, Google Workspace, or Keycloak. For a step-by-step example using Microsoft Entra ID, see [Configuring SAML with Microsoft Entra ID](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/idp_management/saml_microsoft_entra_id/).

> **Important**
>
> When you begin adding a SAML identity provider in HM, the system generates unique **Assertion Consumer Service URL** and **Audience URI** values. These values change each time you start a new configuration. You must complete both the IdP configuration and the HM configuration in a single session without navigating away from the page.

### Before you begin

1. Open your IdP admin console in a separate browser tab.
2. In HM, start the SAML IdP configuration to obtain the **Assertion Consumer Service URL** and **Audience URI**.
3. Copy these values to your IdP configuration immediately.
4. Complete the IdP setup and obtain the Single Sign-On (SSO) URL and certificate.
5. Return to the HM tab (keep it open) and complete the configuration.

### Starting the SAML configuration in HM

1. In the HM console, select **Settings** > **Identity Providers**.

2. Select **Add Identity Provider**.

3. Select the **SAML** tab.

4. Copy the following values (you need these for your IdP):

   - **Assertion Consumer Service URL**
   - **Audience URI (SP Entity ID)**

> **Note**
>
> Don't close or navigate away from this page until you complete the HM configuration.

### Configuring your identity provider

In a separate browser tab, create a new SAML 2.0 application in your IdP with the following settings:

1. Enter a name for the SAML integration.

2. Enter the **Assertion Consumer Service URL** from HM in the **Single Sign-On URL** field.

3. Enter the **Audience URI** from HM in the **Audience URI (SP Entity ID)** field.

4. Set the **NameID Format** based on your requirements. See [NameID formats](#nameid-formats) for details.

5. Configure attribute mappings to include user information in the SAML assertion.

   Where:

   - **Username** is the user's unique identifier.
   - **Email** is the user's email address.

   > **Note**
   >
   > Attribute names vary by IdP. Refer to your IdP's documentation for configuring SAML attribute statements.

6. Save the integration.

7. Copy the **Single Sign-On URL** (also called SSO URL or Login URL) that your IdP provided.

8. Download the **Signing Certificate** that your IdP provided (as a `.pem` or `.cer` file).

### Completing the SAML configuration in HM

Return to the HM browser tab and enter the following:

1. In the **Name** field, enter a unique name for this identity provider.

2. In the **Description** field, enter an optional description for this identity provider.

3. In **Single Sign-On URL**, enter the SSO URL from your IdP.

4. Under **Signature Certificate File**, upload the signing certificate from your IdP.

5. Under **NameID Format**, select the format that matches your IdP configuration.

6. Enter the values for **Username Attribute** and **Email Attribute**.
   Where:
   - **Username Attribute** is the attribute name containing the username (for example, `name`).
   - **Email Attribute** is the attribute name containing the email address (for example, `email`).

7. (Optional) To enable [role mapping](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/managing_users/user_roles_authz/role_mapping/), configure group attribute mapping:
   Where:

   - **Groups Attribute** is the SAML attribute name containing the user's group memberships (for example, `groups` or `memberOf`).
   - **Groups Delimiter** is the delimiter that separates multiple groups in the attribute value. Leave empty if your IdP sends groups as separate attribute values.

   > **Note**
   >
   > Configure your IdP to include group membership in the SAML assertion. The exact configuration varies by IdP. Refer to your IdP's documentation for configuring group attribute statements.

8. Select **Save**.

### NameID formats

Select the NameID format that matches your IdP configuration:

| Format                 | Description                                               | Use case                                                                  |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------- |
| **Email Address**      | User's email address                                      | Most common. Use when your IdP identifies users by email.                 |
| **Persistent**         | A persistent, opaque identifier for the user              | When the IdP assigns stable user identifiers that aren't email addresses. |
| **Transient**          | A temporary identifier valid only for the current session | When you require privacy and can't share a persistent identifier.         |
| **X.509 Subject Name** | The subject name from an X.509 certificate                | When using certificate-based authentication.                              |

> **Tip**
>
> If you're unsure which format to use, start with **Email Address** as it's the most commonly used format.

## Configuring an LDAP IdP

You can configure HM to authenticate users against an LDAP directory server, such as OpenLDAP, Microsoft Active Directory, or other LDAP-compatible directories.

### Requirements

Before configuring LDAP in HM, gather the following information from your LDAP administrator:

- LDAP server hostname and port
- Bind DN and password for a service account with read access
- Base DN for user searches
- User attribute names (username, email, and name)

### Configuring an LDAP IdP in HM

1. In the HM console, select **Settings** > **Identity Providers**.

2. Select **Add Identity Provider**.

3. Select the **LDAP** tab.

4. In the **Name** field, enter a unique name for this identity provider.

5. In the **Description** field, enter an optional description.

6. Enter the LDAP server connection settings:

   Where:

   - **Host** is the LDAP server hostname. For example: `ldap.example.com`.
   - **Port** is the LDAP server port. Use `389` for LDAP or `636` for LDAPS.
   - **Scheme** is the connection protocol. Select `ldap` for unencrypted or `ldaps` for TLS-encrypted connections.
   - **Use Custom Root CA** is a toggle that appears only when **Scheme** is `ldaps`. Enable it when HM must trust an internal or self-signed CA to connect to the LDAP server.
   - **Custom Root CA File** is a text file containing the CA certificate used to verify the LDAP server's TLS certificate. It can contain a single CA certificate or a bundle of certificates — multiple `-----BEGIN CERTIFICATE-----` / `-----END CERTIFICATE-----`  blocks concatenated together, which is useful when the LDAP server presents a chain that includes intermediate CAs. Upload only the CA or CA chain that signed the server certificate. Don't upload the server certificate or any private keys.

7. Enter the bind credentials:
   Where:
   - **Bind DN** is the distinguished name of the service account used to search the directory. For example: `cn=admin,dc=example,dc=com`.
   - **Bind Password** is the password for the bind DN service account.

8. Enter the user search settings:
   Where:
   - **Base DN** is the base distinguished name for user searches. For example: `ou=People,dc=example,dc=com`.
   - **Filter** is the LDAP filter for finding user entries. For example: `(objectClass=inetOrgPerson)`.
   - **Username** is the attribute used for username matching. For example: `uid` or `cn`.
   - **ID Attribute** is the attribute to map to the HM user ID. For example: `uid` or `cn`.
   - **Email Attribute** is the attribute to map to the HM user email. For example: `mail`.
   - **Name Attribute** is the attribute to map to the HM user display name. For example: `cn` or `displayName`.

9. (Optional) To enable [role mapping](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/managing_users/user_roles_authz/role_mapping/), configure group search settings:
   Where:

   - **Base DN** is the base distinguished name for group searches. For example: `ou=Groups,dc=example,dc=com`.
   - **Filter** is the LDAP filter for finding group entries. For example: `(objectClass=groupOfNames)`.
   - **Name Attribute** is the attribute to map to the group name. For example: `cn`.
   - **User Matchers** define how to match users to groups. Each matcher specifies:
     - **User Attribute** is the user attribute to match. For example: `DN` or `uid`.
     - **Group Attribute** is the group attribute that contains user references. For example: `member` or `memberUid`.

   Example configuration for OpenLDAP with `groupOfNames`:

   - Base DN: `ou=Groups,dc=example,dc=com`
   - Filter: `(objectClass=groupOfNames)`
   - Name Attribute: `cn`
   - User Matcher: User Attribute `DN`, Group Attribute `member`

   Example configuration for Active Directory:

   - Base DN: `CN=Users,DC=example,DC=com`
   - Filter: `(objectClass=group)`
   - Name Attribute: `cn`
   - User Matcher: User Attribute `DN`, Group Attribute `member`

10. Select **Save**.

## Configuring an OIDC IdP

You can use any identity provider that supports OpenID Connect (OIDC), such as Okta, Microsoft Entra ID, Google Workspace, or Keycloak.

### Starting the OIDC configuration in HM

1. In the HM console, select **Settings** > **Identity Providers**.

2. Select **Add Identity Provider**.

3. Select the **OIDC** tab.

4. Copy the **Redirect URI** that HM displays on the page (you need this for your IdP).

### Configuring your identity provider

In a separate browser tab, register a new application in your OIDC provider:

1. Create a new OIDC or OAuth 2.0 application.

2. Enter a name for the application.

3. Set the **Redirect URI** (also called Callback URL) to the value you copied from HM.

4. Configure the application to include `name` and `email` claims in the ID token or UserInfo endpoint.

5. Save the application.

6. Record the following values from your IdP:

   - **Issuer URL** (for example, `https://accounts.google.com`)
   - **Client ID**
   - **Client Secret**

7. Assign the users you want to have access to HM to the registered application.

### Completing the OIDC configuration in HM

Return to the HM browser tab and enter the following:

1. In the **Name** field, enter a unique name for this identity provider.

2. In the **Description** field, enter an optional description.

3. Enter the values from your OIDC provider:
   Where:
   - **Issuer URL** is the issuer URL of your OIDC provider.
   - **Client ID** is the client ID that your IdP assigns to your registered application.
   - **Client Secret** is the client secret that your IdP assigns to your registered application.

4. (Optional) To enable [role mapping](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/managing_users/user_roles_authz/role_mapping/), configure group claim settings:
   Where:

   - **Groups Key** is the claim name that contains the user's group memberships in the ID token or UserInfo response. For example: `groups`.
   - **Request Groups Scope** is a toggle that appears only when **Groups Key** is set. It's on by default, and HM then asks the IdP for the `groups` scope at sign-in. Some providers, such as Okta and Keycloak, need this scope to include groups. Turn it off for providers that don't support a `groups` scope and reject sign-in requests that include it, such as GitLab. HM still reads the groups from the **Groups Key** claim.

   > **Note**
   >
   > Configure your OIDC provider to include group membership claims in the ID token or UserInfo response. The exact configuration varies by provider. Refer to your provider's documentation for configuring group claims.

   > **Tip: GitLab**
   >
   > GitLab returns the user's groups in the `groups_direct` claim without a scope. Set **Groups Key** to `groups_direct` and turn off **Request Groups Scope**. If you don't need role mapping, leave **Groups Key** empty. HM requests the `groups` scope only when **Groups Key** is set.
   >
   > If you configured a GitLab provider before upgrading to HM 2026.11, HM doesn't update it automatically. The stored configuration still requests the `groups` scope, and GitLab keeps rejecting sign-in until you reopen the provider, set **Groups Key** as needed, and select **Save** again. You'll need to re-enter the **Client Secret**.

5. Select **Save**.

## Testing the IdP integration

After configuring an identity provider, you can verify whether the integration is working correctly using the built-in test feature. The test performs a sign-in attempt through the configured IdP and validates that the IdP returns user attributes such as `email` and `name` correctly.

1. In the HM console, select **Settings** > **Identity Providers**.

2. Select the IdP you want to test.

3. Select **Test Connection**.

4. Follow the sign-in prompts from your IdP. After authentication is complete, the HM console displays the test result indicating whether the integration works correctly.

## Managing the IdP

In HM, manage IdPs by editing or deleting them, and assign users to restrict access to authorized users only.

### Granting users access through the IdP

HM automatically associates users with an IdP when they first log in through it. To grant users access:

1. In your IdP's admin console, assign the users you want to give access to HM.
2. Share the **Quick Sign-in URL** with your users:
   - In the HM console, select **Settings** > **Identity Providers**.
   - Select the IdP and copy the **Quick Sign-in URL**.
3. When users log in using this URL, HM automatically registers them and associates them with the IdP.

### Removing the IdP from HM

You must first delete all users who logged in through that IdP before you can delete the IdP from HM. HM disables the delete option for an IdP until you delete all associated users.

1. In the HM console, select **User Management**.

2. Identify and delete all users associated with the IdP you want to remove.

3. Select **Settings** > **Identity Providers**.

4. Select the IdP you want to remove and select **Delete**.

5. Confirm the deletion.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
