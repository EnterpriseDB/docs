---
title: Exporting and verifying audit reports
description: Export the activity recorded for an aidb database as a CSV audit report, and verify later that a report is the one the application produced, in EDB Agent Governance.
product: EDB Agent Governance
version: "1"
url: https://www.enterprisedb.com/docs/agent-governance/latest/exporting_audit_reports/
lastModified: 2026-12-24T08:29:31Z
---

# Exporting and verifying audit reports

Use audit reports to hand the activity recorded for an `aidb` database to an auditor, or to keep a copy outside Agent Governance. An audit report is a CSV file. When Agent Governance produces one, it keeps a record of the export with the SHA-256 hash of the finished file, so you can verify the file later.

Work through the report lifecycle in this order:

1. [Export the report](#exporting-an-audit-report) from the Activity page, or from a single session.
2. [Read the file](#understanding-the-audit-report-file) by column name, including the columns that explain empty cells.
3. [Verify the report](#verifying-an-audit-report) later to confirm that the file is unaltered.

> **Note**
>
> Export audit reports from `aidb` databases only. Hybrid Manager and Loki sources don't offer them.

## Exporting an audit report

Sign in as an Administrator. Other users don't see the **Export Audit Report** button.

1. Open the cluster and go to the [Activity](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/) page. Set the [filters](https://www.enterprisedb.com/docs/agent-governance/latest/sessions_list/#filtering) to the activity you want in the report: date range, agents, identifier, grouping, and decision status.

   To export a single session, connection, conversation, or trace, open it instead and use the button on the [session page](https://www.enterprisedb.com/docs/agent-governance/latest/session_detail/).

2. Select **Export Audit Report**. Review the selection summary in the dialog. To change the selection, close the dialog and adjust the filters. The summary shows:

   - Instance and Date, always.
   - Agents, which reads All Agents when none are selected.
   - Identifier, Grouping, and Status, when those filters are set.
   - Activity, when you export a single activity from its page.

3. Leave **Include Sensitive Content** off unless the auditor needs the recorded content itself:

   - SQL text
   - User inputs and model outputs
   - Tool call inputs and outputs
   - Log record bodies
   - Free-text denial reasons

   When **Include Sensitive Content** is off, the columns for those values stay in the file but their cells are empty. The `excluded_fields` column in each row names the values that were left out on purpose. See [Understanding empty cells](#understanding-empty-cells). The `decision_reason` column keeps recognized reason codes, such as `registration_revoked`, with sensitive content off.

4. Select **Export Audit Report** in the dialog. The button reads **Exporting Audit Report...** while the file is being built.

   The browser then downloads the file, and a notice confirms Audit report exported successfully with a **Verify this report** link.

> **Important**
>
> Keep the file as downloaded. Opening it in a spreadsheet and saving it again changes the bytes, and verification then fails.

### Understanding what the selection covers

Expect whole sessions in the report, not individual rows. When a filter matches a session, the report includes every step of that session, including steps by agents the filter didn't name, so the auditor sees the whole conversation.

The `trace_scope` column says which kind each row is: `matching_trace` for rows the filters selected and `session_context` for rows included as context of a matching session.

### Understanding export limits

Keep each export within these limits:

- 100,000 records.
- 50 MiB of CSV.
- 45 seconds to build the file.

One export runs at a time per instance, and two at a time across all instances.

An export that exceeds a limit stops with an error: This export is too large or The export took too long. Both end with Choose fewer activities or a shorter date range. To export a long period, split it into several exports.

## Understanding the audit report file

Read columns by name, not by position. The file is UTF-8 CSV with a byte order mark. The set and order of columns can change between versions. When the chart value `bff.governanceDecisionsEnabled` is `false` (see [Configuration values](https://www.enterprisedb.com/docs/agent-governance/latest/installing/#configuration-values)), the report leaves out the records that carry decisions, not only the decision columns.

The first row holds the column names. Every following row has a `record_type`:

| `record_type` | Position            | Contents                                                                                                                                                              |
| ------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `metadata`    | Second row          | The export record. It identifies the export and holds the fields listed below.                                                                                        |
| `span`        | Step rows           | One recorded agent action. One session produces many rows.                                                                                                            |
| `log`         | Step rows           | One recorded log record.                                                                                                                                              |
| `warning`     | After the step rows | Records the export couldn't read or had to leave out.                                                                                                                 |
| `summary`     | Last row            | `export_record_count`, `report_content_status`, `omitted_decision_records`, the sections and fields that have any data, the producer versions seen, and the checksum. |

The `metadata` row holds:

- `export_id`, `exported_at`, `instance_id`, and `instance_name`.
- Who exported the report: `exported_by`, `exported_by_name`, and `exported_by_email`.
- The selection: `selection_from`, `selection_to_exclusive`, `selection_agents`, `selection_identifier`, `selection_types`, `selection_statuses`, and `selection_activity`.
- `sensitive_content_included`.
- The retention settings of the source database at export time, and the range of recorded activity the database held.
- The telemetry source scope, with a `provenance_note`. See [Choosing an aidb version](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#choosing-an-aidb-version).
- `verification_url` and `verification_instructions` for the recipient.

In the summary row:

- `export_record_count` counts only the `span` and `log` rows. It doesn't count the column names, the export record, warnings, or the summary itself.
- `report_content_status` is `records_present`, `no_matching_records`, or `coverage_incomplete`. The last one means some records couldn't be read or the log table wasn't available. See [Resolving a Coverage Incomplete result](#resolving-a-coverage-incomplete-result).
- `checksum_sha256`, the last column, is the SHA-256 of the file computed with that cell filled with zeros (`checksum_scope` is `sha256_csv_zeroed_checksum_v1`).

### Reading step rows

In the step rows, the `activity_type` column holds the grouping, for example `session`. The `principal` column holds the database login that made the call. For an [external agent](https://www.enterprisedb.com/docs/agent-governance/latest/agents/#auditing-external-agents), that's the agent's own login. It doesn't identify an end user.

### Understanding empty cells

An empty cell in a step row can mean four different things. Four columns explain which:

- `excluded_fields` lists values left out because sensitive content was off.
- `not_recorded_fields` lists values the source never recorded.
- `unresolved_fields` lists values that couldn't be determined.
- `not_applicable_fields` lists values that have no meaning for that kind of row.

Read the four columns before you treat an empty cell as evidence that nothing happened.

## Understanding how verification works

The `checksum_sha256` value lets you check that a file is internally consistent, but not that it's the export Agent Governance produced: whoever edits the file can recompute it. Only the application's own record proves that, because it stores the hash of the finished file, with the checksum already written in. The two hashes differ by design.

The application stores two records for every export, one when it starts and one when the file is ready or the export fails. Each holds the export identifier, the instance, who exported it and when, the selection filters, the outcome, and, for completed exports, the record count, file size, and hash. It doesn't keep a copy of the report.

## Verifying an audit report

Sign in with any role. Any signed-in user can verify a report.

1. Select the cluster name at the top of the sidebar, then **Verify Audit Report**, or follow the **Verify this report** link after an export. See [Moving around a cluster](https://www.enterprisedb.com/docs/agent-governance/latest/dashboard/#moving-around-a-cluster). The page is also at `/verify`.

2. Drop the CSV file on the page or select it. The file must be a CSV of at most 50 MB. A larger file is rejected in the browser with Choose a CSV file no larger than 50 MB.

3. Review the result on the page. The result is one of:

   - **File Verified** — The file matches the hash recorded at export, so it hasn't changed since.
   - **File Verified, Coverage Incomplete** — The file hasn't changed, but the export couldn't include every record. The Coverage section lists what was missing or unreadable. The download step shows the same warning when it applies. See [Resolving a Coverage Incomplete result](#resolving-a-coverage-incomplete-result).
   - **Verification Failed** — The file doesn't match the recorded hash.

> **Important**
>
> Use the `verification_url` in a report only if it matches the address of your own Agent Governance installation, because a tampered file can carry a tampered address.

### Reading a File Verified result

File Verified means the hash of the uploaded file matches the application's record of that export. The page shows:

- Timestamp and Record Count, from the application's record. Record Count counts the step rows only, as in the file's summary row.
- Exported By, Scope & Filters, and Sensitive Content, read from the uploaded file, which you can trust because verification confirmed that the file is unaltered. Exported By shows the name, email, and sign-in identity that the file holds and skips any of them the file doesn't have.

Compare the details with what you expected the report to cover.

Then check the summary row for anything the report left out. A matching hash proves only that the file is exactly what the application produced, not that the report is complete:

- `report_content_status` other than `records_present`
- Any `warning` rows
- A non-zero `omitted_decision_records`

Verification compares the whole file, so it can't tell which rows changed, only that the file differs.

### Resolving a Coverage Incomplete result

Review the Coverage section on the page to see which records the export couldn't read or had to leave out. The file's `warning` rows and the `omitted_decision_records` value in the summary row record the same gaps. Export again with a shorter date range or fewer activities if you need the missing records. Then verify the new file.

### Resolving a Verification Failed result

Match the reason the page shows with Verification Failed to its cause and fix:

| Reason                                                                                                                         | Cause                                                                                          | Fix                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| The file's hash doesn't match the original record                                                                              | The file was altered, re-saved, truncated, or is a different export than the record describes. | Obtain the file as originally downloaded and verify it again.                                               |
| No trusted audit record was found for this export                                                                              | The application has no record of this `export_id`.                                             | Use the Agent Governance installation that created the report. Records aren't shared between installations. |
| Choose an original Governance CSV audit report                                                                                 | The file isn't an audit report from this application, or its export record is incomplete.      | Upload the CSV exactly as downloaded from the export.                                                       |
| The file exceeds the upload size limit, The upload couldn't be completed, Verification is busy, or Verification is unavailable | The upload or the verification service failed.                                                 | Try again, with a smaller export or later.                                                                  |

## Next steps

- Review how retention affects what a report can contain in [Handling retention and missing data](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#handling-retention-and-missing-data).
- Review how Agent Governance handles credentials and recorded data in [Securing access and handling credentials](https://www.enterprisedb.com/docs/agent-governance/latest/security_and_data/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
