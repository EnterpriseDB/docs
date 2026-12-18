---
title: Managing alerts
description: Define alert rules, silence alerts, and route notifications in Enterprise Manager for ClickHouse (CHEM).
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/alerts/
lastModified: 2026-12-16T11:16:45Z
---

# Managing alerts

Detect problems before they cause downtime with the **Alerts** page on the left sidebar. Enterprise Manager for ClickHouse® (CHEM) evaluates its alert rules against ClickHouse and routes the alerts through the bundled Alertmanager. Because CHEM evaluates the rules itself, no alerts fire or resolve while the CHEM service is stopped.

> **Note**
>
> Viewers have read-only access to this page. Operators and Admins silence alerts, and only Admins can edit the notification configuration. See [Managing CHEM users](https://www.enterprisedb.com/docs/chem/system-access/#managing-chem-users) for the profiles.

## Creating and managing alert rules

Define the conditions that raise an alert with the **Rules** tab. CHEM includes rules for conditions such as replication lag, merge and mutation backlog, and an unreachable cluster, tagged as **System**. Rules that you create are tagged as **User**.

To create or edit a rule:

1. Select the plus button or the edit icon of a rule to open the rule editor. Admins edit every rule, and other users edit only the rules that they created.

2. In the rule editor, set the **Name**, **Group**, and **Severity**. Choose **Critical**, **Warning**, or **Info** as the severity.

3. Enter the **Expression** as a single `SELECT` statement. CHEM treats every row that the statement returns as firing, uses the last column as the alert value, and turns the earlier columns into labels. Put the threshold in the statement, for example in a `WHERE` or `HAVING` clause, as the system rules do.

   Return the alert value as a 64-bit or floating-point number. CHEM ignores rows whose last column is a smaller integer type, such as a literal like `1`, so the rule never fires. Wrap the value in `toFloat64()` or `toUInt64()` when needed, for example `SELECT hostName() AS node, toUInt64(1) AS value`.

4. Set **For** to require the condition to hold for a period, such as `5m` or `1h30m`, before the alert fires. Leave it empty to fire immediately.

5. Add **Labels** to attach to every alert that the rule raises, and a **Summary** and **Description** to say what the alert means.

6. Select **Validate** before you save to check the expression against ClickHouse. CHEM saves a rule with invalid SQL without complaint if you skip this step, and the rule never fires.

7. Select **Create Rule** to create the rule, or **Save** to save your changes.

Manage your rules from the list:

- Switch a rule on or off with its **Enabled** toggle. Filter the list by group or severity.
- Select the delete icon of a user rule to remove it. You can't delete a system rule.

### Setting how CHEM evaluates rules

CHEM evaluates the enabled alert rules against ClickHouse every 15 seconds by default, and pushes firing and resolved alerts to the bundled Alertmanager. To change the interval, set `CHEM_ALERT_EVALUATION_INTERVAL`. To stop CHEM from evaluating rules, set `CHEM_ALERT_EVALUATOR_ENABLED` to `false`. See [Configuration parameters](https://www.enterprisedb.com/docs/chem/reference/#query-editor-and-alerting).

## Configuring notifications

Send alerts to your channels, such as email or Slack, with the **Notifications** tab. As an Admin, edit the Alertmanager configuration file from this tab:

1. Select **Edit Configuration** to open the Alertmanager configuration file, `/var/lib/edb/chem/alertmanager.yml`, in the built-in editor.

2. Add your channels to the receivers. The default file routes critical alerts to the `critical-alerts` receiver, warning alerts to `warning-alerts`, and everything else to `default`, and each receiver has commented examples for email and Slack. For example, to send critical alerts to a Slack channel, set `slack_configs` for the `critical-alerts` receiver:

   ```yaml
   receivers:
     - name: 'critical-alerts'
       slack_configs:
         - api_url: 'https://hooks.slack.com/services/<your-webhook>'
           channel: '#alerts'
           send_resolved: true
   ```

3. Select **Validate** to check your edits for errors without saving them.

4. Select **Save and Reload** to save the file and reload Alertmanager. The button is available only after you change the file. If Alertmanager rejects the new configuration, for example because two receivers have the same name, CHEM restores the previous file and shows the error.

> **Note**
>
> The configuration file often contains secrets, such as SMTP passwords and webhook tokens.

## Responding to alerts

Identify the alerts that are currently firing, and silence the ones that you already handle, with the **Active** tab:

- Review each alert's **Severity**, **Alert** name, **Summary**, **Labels**, **Status**, when it **Started**, and its **Duration**. Address **Critical** alerts first, before **Warning** and **Info** alerts.
- Find an alert by searching for its name, summary, or label, or by filtering by severity.
- Silence an alert while you do planned work, such as maintenance, by selecting **Silence** in its row. Choose a duration from 30 minutes to 7 days, add an optional comment, and then select **Silence Alert**.

## Reviewing silences

Check which alerts are silenced, and end a silence early, with the **Silences** tab. Review each silence's matchers, who created it, its comment, the time remaining, and its status, and search by matcher, creator, or comment. Select **Expire** on a silence to end it before its time runs out. The alert becomes active again if its condition still holds.

## Reviewing alert history

Find recurring problems after an incident with the **History** tab. Review the 500 most recent alerts. For each one, check the **Status** (**Firing** or **Resolved**), **Severity**, **Rule**, **Group**, **Labels**, the **Value** that triggered it, when it **Fired** and **Resolved**, and its **Duration**. Filter by severity, or by **All**, **Firing**, or **Resolved**, and search by rule, group, or label.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
