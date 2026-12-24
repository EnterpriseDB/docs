---
title: Enabling usage reporting in the HM server
description: Learn how to enable usage reporting in the HM server.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/monitoring_hm_server/
lastModified: 2026-12-18T15:37:45-05:00
---

# Enabling usage reporting in the HM server

The Hybrid Manager (HM) server transmits usage telemetry to EDB to provide compliance and adoption insights. This reporting works for all on-premises servers, even if you're not using HM for active monitoring.

Usage reporting with the HM server is an opt-in service. It's not enabled by default. Data is sent to EDB only when you explicitly enable it. When enabled, the HM server sends a new report every 24 hours by default, starting with the first time the HM server runs.

## Data collection and security

### What type of data is collected?

When configured to send usage data, the HM server generates a small report containing environment metadata and resource usage. This report includes information such as:

- Operating system details
- Memory and CPU usage
- Installed database distribution (for example, PostgreSQL, EDB Postgres Advanced Server (EPAS), EDB Postgres Extended Server (PGE)) and version

> **Important**
>
> Usage reporting doesn't include sensitive or user-identifiable data.

### Where is the data sent to?

When configured, reporting data goes to <https://hm-usage.enterprisedb.com>, an EDB-managed endpoint.

### How is the data secured in transit?

Telemetry data sent by the HM server is transmitted over HTTPS (TLS), which encrypts the data so no third party can intercept or read it. The HM server verifies the EDB usage endpoint's identity using its TLS certificate before sending data, and EDB uses AWS CloudFront to terminate these TLS connections. The HM server doesn't currently use mutual TLS; instead, the application layer handles client authentication and authorization. The endpoint accepts TLS 1.2 and TLS 1.3 and rejects earlier versions.

### How are API requests authenticated?

The HM server sends telemetry data to <https://hm-usage.enterprisedb.com.> The endpoint verifies that the headers sent by the HM server are valid before processing the data.

## Enabling HM server usage reporting

If you have a standalone deployment of a database server (PostgreSQL, EPAS, PGE) and you don't wish to use HM, see [Enabling usage reporting for standalone databases](https://www.enterprisedb.com/docs/tools/agent/stand_alone/).

If you're operating in an air-gapped environment, see [Report usage in an air-gapped environment](#report-usage-in-an-air-gapped-environment).

If you're using HM, you can enable usage reporting for HM through the operator:

### Enable HM server usage reporting through the operator

To enable telemetry and server metrics collection, you must configure the `HybridControlPlane` custom resource with your specific company and installation details.

#### Requirements

- Access to the cluster where the operator is installed.
- Your unique company code. You can find it on the [EDB Support Portal](https://techsupport.enterprisedb.com/).

#### Enable usage reporting (operator)

1. Open the `HybridControlPlane` resource for editing, using `kubectl` to edit your existing control plane configuration:

   ```shell
   $ kubectl edit hybridcontrolplane <resource-name> -n <namespace>
   ```

2. Under the `spec` section, ensure the `globalParameters` block includes your company code from the [EDB Support Portal](https://techsupport.enterprisedb.com/). `company_code` is required when usage reporting is enabled:

   ```yaml
   spec:
     globalParameters:
       company_code: "YOUR_COMPANY_CODE"
   ```

3. Add the following fields to the `beaconServer` section:

   - `enableEDBUsageReporting`: Set to `true` to enable usage reporting. If you set it to `false`, usage data isn't collected or sent to EDB.
   - `hybridManagerInstallation`: The name of your installation. This field is required when usage reporting is enabled.

   ```yaml
   spec:
     beaconServer:
       enableEDBUsageReporting: true
       hybridManagerInstallation: <install-name>
   ```

4. Save your changes. The operator reconciles the updated spec automatically. Once `HybridControlPlane` is in a healthy state, HM server begins initializing the telemetry services.

   If `enableEDBUsageReporting` is `true` and either `company_code` or `hybridManagerInstallation` is missing, the HM custom resource moves to a failure state. It returns an error indicating that these fields are required when usage reporting is enabled.

## Report usage in an air-gapped environment

If you're operating in an air-gapped environment, you can create a usage report as a JSON file within the EDB Postgres AI agent's configuration page. Upload it through the option **PGAI Agent Reporting** under the **Tools** section in the left side pane of the EDB Support Portal.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
