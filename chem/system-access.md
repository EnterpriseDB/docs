---
title: Managing system access
description: Manage ClickHouse users and roles, CHEM users, host agents, and the audit log in Enterprise Manager for ClickHouse (CHEM).
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/system-access/
lastModified: 2026-12-16T11:16:45Z
---

# Managing system access

Control who reaches your data and who works in Enterprise Manager for ClickHouse® (CHEM). CHEM has two separate sets of users. ClickHouse users and roles control access to your ClickHouse server, and you manage them on the **Access Management** page. CHEM users control who signs in to the web console, and you manage them on the **Management** page.

## Managing ClickHouse access

Control what each ClickHouse user and role is allowed to do with the **Access Management** page on the left sidebar. Each tab has a search box, a **Refresh** button, and a plus button to create a new entry. Hover over the plus button to see what it creates.

> **Note**
>
> CHEM runs these statements on the ClickHouse server in `CLICKHOUSE_URL` only. On a cluster with several nodes, a change reaches the other nodes only if your cluster replicates access entities, for example through a replicated user directory. The ClickHouse user that CHEM connects with needs the privileges to manage access, such as `ACCESS MANAGEMENT`.

### Creating and removing ClickHouse users

Give a person or an application access to ClickHouse with the **Users** tab. Review each user's **Name**, **Auth type**, and **Default database**.

To create a user:

1. Select the plus button.
2. Enter a **Username** and a **Password**, and then confirm. CHEM creates the user with a SHA-256 password that's valid from any host.
3. Give the user privileges through a role membership or a grant.

To remove a user, select the drop icon in its row, and then confirm.

### Defining roles

Group privileges so that you grant them once and reuse them with the **Roles** tab. Review each role's **Name** and **Storage**. To add a role, select the plus button and enter a **Name**. To remove a role, select the drop icon in its row and confirm.

### Assigning roles to users

Give users the privileges of a role with the **Role Memberships** tab:

- Review which role each user has, whether it's a **Default** role, and whether the user has the **Admin option**, which lets the user grant the role to others.
- Select the plus button to give one or more roles to one or more users in a single step. Choose the **Roles** and the **Users**, select **With admin option** if the users pass the role on, and then confirm.
- Select the revoke icon in a row to take a role away from a user.

### Granting privileges

Decide what a user or a role is allowed to do with the **Grants** tab:

- Review each grant's **User**, **Role**, **Access type**, **Database**, and **Table**. A name shown in red refers to a user or a role that doesn't exist anymore, so review it and revoke the grant if you don't need it.
- Select the plus button to open the **Grant Privilege** dialog and add privileges. Choose one or more **Access types**, such as `SELECT`, `INSERT`, `ALTER`, or `DROP`. Enter the **Scope** as `*.*` for everything, `db.*` for a database, or `db.table` for one table, and then choose the **Grantee**, which is a user or a role. Granting to a role instead of a user keeps access easy to review.
- Select the revoke icon in a row to remove a grant.

### Limiting resource use with quotas

Keep one user from consuming the whole server with the **Quotas** tab. Review each quota's **Name**, **Duration**, and **Queries**, which is the number of queries that count against the quota in the current interval. A quota that no user is assigned to shows no value. The list doesn't show the limits themselves, so check them with `SELECT * FROM system.quotas` in the **Query Editor**. To remove a quota, select the drop icon in its row and confirm.

## Managing CHEM users, host agents, and the audit log

Manage who signs in to CHEM, approve host agents, and review administrative actions from the **Management** page on the left sidebar.

> **Important**
>
> Only users with the Admin profile see this page. Destructive actions ask you to confirm before they run.

### Managing CHEM users

Provision the people who sign in to CHEM with the **CHEM Users** tab, and give each one a profile that matches their work:

- Review each user's **Username**, **Profile**, whether the user is **Active**, and the time of the **Last login**. The console has no control to deactivate a user.
- Select the plus button, enter a **Username** and a **Password**, and choose a **Profile**. The default profile is **Viewer**. The user signs in with those credentials.
- Select the edit icon in a row to change the profile of a user.
- Select the reset password icon in a row to set a new password for a user who forgot theirs. If you lose the `admin` password, see [Changing the admin password](https://www.enterprisedb.com/docs/chem/installing/chem/#changing-the-admin-password).
- Select the delete icon in a row to remove a user.

Use the **Profiles** tab to review the three built-in profiles, with their descriptions and the number of users that have each one:

- **Admin** has full control, including the **Management** page.
- **Operator** works with the monitoring, query, and alerting tools.
- **Viewer** has read-only access to alerting. A viewer can't silence alerts, or create, edit, or delete alert rules.

### Managing host agents

Control which hosts send telemetry to CHEM with the **Host Agents** tab. See [Enabling host metrics](https://www.enterprisedb.com/docs/chem/installing/host_metrics/) for the full registration and approval workflow:

- Review each agent's **Hostname**, **Status**, and **Telemetry**, which is the state of the OpenTelemetry collector on the host. Hover over **Telemetry** to read the detail and the time of the last check. **Cluster**, **Shard**, **Replica**, and **Role** show where CHEM matched the host.
- Confirm that you approve the agent that you expect. Compare its **Verification Token** with the join token on the host, which is in `/etc/edb/acp-host-agent/join-token`.
- Approve a pending agent, or revoke an approved one, from the actions menu of its row. For a pending agent, the revoke action is called **Reject**. To act on several agents at once, select them, and then choose **Approve selected**, **Revoke selected**, or **Delete selected** from the **Actions** menu.
- Check **Cert Expires**, **Approved By**, **Approved At**, **Registered At**, and **Last Seen** to audit when each agent was approved and when it last connected. Show these columns with the column selector.

Revoking an agent blocks its new connections and renewals immediately, but doesn't close a connection that's already open. Deleting an agent removes its registration, and an agent that still runs registers again as pending.

> **Important**
>
> Revoke the agent of a host before you power the host off or reuse its disk. A private key that leaves a retired host stays valid for up to 30 days otherwise.

If the certificate of an agent expires, because the host was offline for more than 30 days, revoke the agent, wait for its next registration attempt, and then approve it again.

### Auditing administrative actions

Review who did what in CHEM with the **Audit Log** tab. It lists the 200 most recent entries, with the **Timestamp**, the **User**, the **Action**, the **IP** address, and the **Details**:

- Look for `failed_login` entries to spot repeated sign-in failures, and for `login` and `logout` entries to see who was active during an incident.
- Look for `user_create`, `user_delete`, `role_change`, and `password_change` entries to see who changed CHEM accounts. A `role_change` entry shows the new profile and the user, and a `set_active` entry appears only when someone deactivates a user through the API.
- Look for `password_reset` and `password_reset_failed` entries to see who used a password reset link.
- Look for `execute_query` entries to see who ran SQL from the **Query Editor**. The **Details** show the database, the number of statements, how many succeeded and failed, and whether the run was cancelled. They don't include the SQL text.
- Ignore `otel_provision` entries that the `system` user writes. CHEM records them when it provisions the OpenTelemetry collector of a host agent, at startup and when the agent registers.
- Look for host agent entries to see who approved, revoked, or deleted an agent.

> **Note**
>
> The audit log doesn't record changes to alert rules, silences, or the notification configuration. It also doesn't record changes that you make to ClickHouse users, roles, grants, and quotas on the **Access Management** page. Only statements that run from the **Query Editor** appear, as `execute_query` entries.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
