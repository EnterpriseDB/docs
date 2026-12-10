---
title: Alerts
description: Learn about monitoring and alerts with Hybrid Manager.
product: EDB Postgres AI
version: 1.4.6 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/using_hybrid_manager/monitoring/alerts/
lastModified: 2026-12-10T13:21:35+01:00
---

# Alerts

Alerting is integral to the Hybrid Manager (HM) observability ecosystem, which proactively notifies about critical events that impact the performance of the Postgres cluster. It continuously monitors essential performance metrics and triggers alerts whenever predefined thresholds are exceeded. This robust alerting system integrates seamlessly into the HM ecosystem, leveraging real-time data collected from Postgres clusters and their infrastructure across all regions. Alerts are enabled by default for each project created in HM.

The alerting system ensures timely notifications through intuitive notifications, allowing for quick and informed actions. Comprehensive alert configuration options allow specific thresholds and intervals to be configured to customize the alerting experience. This seamless integration of monitoring and alerting offers complete visibility, enabling swift responses to potential issues and maintaining optimal cluster performance.

## Viewing alerts

### Estate-level alerts

To view active alerts across all clusters at a glance:

1. In the HM console, select **Estate**.
2. Select the **Postgres** tab.
3. Locate the **Active Alerts** card to see a summary of alerts across all clusters.

### Cluster-level alerts

You can access the alerts on the **Monitoring** tab of the cluster detail page and view the alert details for a specific cluster.

- For HM clusters:

  1. In the HM console, select **Projects**.
  2. Select any project from the list.
  3. In the left navigation, select **Clusters**.
  4. Select any cluster with a ready state.
  5. On the cluster detail page, select the **Monitoring** tab.

- For external HM clusters:

  1. In the HM console,  select **Estate**.
  2. Go to the table listing all the clusters.
  3. Select a ready cluster with Management as self-managed.
  4. On the cluster detail page, select the **Monitoring** tab.

The **Monitoring** tab displays the Active Alerts list in a table. At the top of this tab, you can view a summary of the active alerts with their severity levels set to High, Medium, and Low.

You can search for specific alerts using the:

- Search box for query-based search
- Date range selector for a specific date range-based search
- Filter for a severity-level-based search
- Sort utility to sort the alerts list based on severity, alert start time, and alert name
- Refresh button to refresh the alerts list
- Column selector to select the columns to display in the table according to your preferences
- Download button to download the alerts list in CSV (comma-separated values) format

Select **Refresh** to manually refresh the alerts. The last refresh interval is displayed at the bottom of the alert table.

Select any nodes in the Node column to view the charts as they were when the alert was triggered. Selecting a node applies the filters in the **Monitoring** tab and displays the relevant charts.

**Download CSV** — You can download the alert details in CSV format using the Download button in the top-right corner. The CSV file includes these columns:

- Alert Description
- Start Time
- Alert Severity
- Metric Triggering the Alert
- Node where the alert occurred
- Alert Threshold
- Cluster ID
- Project ID

## Configuring alerts

You can configure alerts at the project level. The project admins can configure the alerts. Once the alerts are configured and applied, the system requires a few minutes to fully process the alerts.

To configure alerts:

1. At the top of the HM console, select **Projects**.
2. Select any project from the list.
3. In the left navigation, select **Settings**.
4. Select **Alerts** to access/edit the alerts configuration.

For each alert, select the **Edit** button to:

- Enable/Disable — To activate or deactivate a specific alert as required.
- Notify After — To set the time duration before the alert is triggered.
- Threshold — To specify the percentage or values that will trigger an alert when they're exceeded.

The list of the alerts with the default configuration:

![Alerts](https://media.githubusercontent.com/media/EnterpriseDB/docs/94e1d6fca8a15d45815f1bfe995bae8749b0b597/product_docs/docs/edb-postgres-ai/1.4/hybrid-manager/images/default_alerts_hcp.png)

### Database-level alerts

| Alert                             | Default severity | Threshold            |
| --------------------------------- | ---------------- | -------------------- |
| Connections Usage                 | High             | 90%                  |
| Transactions Rollback             | Medium           | 90%                  |
| Total Connections                 | High             | 90 count (0–1000)    |
| Replication Lag in Bytes          | Medium           | 1 MiB                |
| Replicas Lagging Behind           | Medium           | 1 MiB                |
| Total Inactive Replication Slots  | High             | 0 count (0–5)        |
| No Recent WAL Archiving Successes | High             | 600 seconds (60–600) |
| WAL Keeps Growing                 | High             | Fixed                |
| WAL Running Out of Disk Space     | High             | Fixed                |
| Backup Failures                   | High             | Fixed                |
| Backup Time Since Last Success    | Medium           | 172800 seconds       |
| Backup Longer Than Expected       | High             | 43200 seconds        |
| PG Buffer Cache Hit Percentage    | Low              | 90%                  |
| PG Error Restarts                 | Medium           | 10 minutes           |
| PG Long Running Transactions      | Low              | 300 seconds          |
| PG Transaction Age                | High             | 100%                 |
| PG Multi-Transaction Age          | High             | 100%                 |
| PG Log Too Many Errors            | Medium           | 5 count              |
| PG Log Critical Errors            | High             | 30 minutes           |

_Fixed_ means the threshold is a fixed value and can't be modified.

### Host-level alerts

| Alert              | Default severity | Threshold       |
| ------------------ | ---------------- | --------------- |
| CPU Utilization    | High             | 90%             |
| Disk IOPS          | Medium           | 1,000,000 count |
| Disk Usage         | High             | 90%             |
| Memory Usage       | High             | 90%             |
| OOM Killed PG Pod  | High             | 10 minutes      |
| Node Down          | High             | N/A             |
| PG Data Disk Usage | High             | 90%             |
| WAL Disk Usage     | High             | 90%             |

> **Note: Notes**
>
> - Any changes made to the alert configuration are saved automatically.
> - All the alerts aren't available for external HM clusters due to technical limitations.

[comment]: # "SME-CONFIRM: 'Platform alert rules' below is from a partially-verified eng doc, though the table and PromQL examples cite live-cluster kubectl extraction on HM 2026.4. Confirm before merging."

## Platform alert rules

Beyond the console-level alerts configured per project, HM deploys a comprehensive set of Prometheus alert rules that monitor the entire platform stack. These rules are defined as `PrometheusRule` custom resources in the `edb-observability` namespace and are evaluated by Thanos ruler.

HM ships a default set of platform alert rules grouped into the categories below, plus recording rules that precompute frequently used metrics.

| Category       | Rule groups                                                                                                      | Key monitors                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Postgres       | postgres, postgres\_backup                                                                                       | Connections, WAL archiving, XID wraparound, backup failures                                |
| Infrastructure | infra                                                                                                            | Certificates, Velero backups, OOM kills, node pressure, crash loops                        |
| Storage        | pvc, kubernetes-storage                                                                                          | PVC capacity (90/95/99%), PV filling up, inode exhaustion                                  |
| Kubernetes     | kubernetes-apps, kubernetes-resources, kubernetes-system, kubernetes-system-apiserver, kubernetes-system-kubelet | Pod health, deployments, resource quotas, API server availability, kubelet, node readiness |
| Observability  | prometheus, alertmanager.rules, prometheus-operator, loki\_alerts                                                | Prometheus/Alertmanager self-monitoring, Loki health                                       |
| Node           | node-exporter, node-network                                                                                      | Filesystem, CPU, memory, network                                                           |
| Platform       | upm, thanos, stats-collector-db, kube-state-metrics, config-reloaders, general.rules                             | Internal DB, beacon heartbeat, Thanos compactor                                            |

### Alert rule examples

The following examples show actual PromQL expressions from the deployed `PrometheusRule` resources.

**Postgres connection saturation** (`PostgresNinetyPercentConnectionCount`, severity: error, for: 15m) — Fires when a cluster reaches 90% of its configured `max_connections`:

```promql
sum by (hcp_instance, cluster) (cnp_backends_total)
  / avg by (hcp_instance, cluster) (
      cnp_pg_settings_setting{name="max_connections", cluster!=""}
    ) >= 0.9
```

**Pod OOM killed** (`PodOOMKilled`, severity: error, for: 10m) — Detects non-Postgres pods that were OOM killed and restarted within 10 minutes:

```promql
(kube_pod_container_status_restarts_total{
    pod!~"^p-[0-9a-z]{10}(?:-[a-z]{1,2}-[0-9]{1,2})?-[0-9]{1,2}$|p-.+-(rwp|rop|proxy).*"
  } - kube_pod_container_status_restarts_total offset 10m >= 1)
  and ignoring (reason)
    min_over_time(
      kube_pod_container_status_last_terminated_reason{reason="OOMKilled"}[10m]
    ) == 1
```

**Node filesystem running low** (`NodeFilesystemAlmostOutOfSpace`, severity: warning, for: 30m) — Fires when a filesystem drops below 5% available space (warning) or 3% (critical):

```promql
(
  node_filesystem_avail_bytes{job="node-exporter",fstype!="",mountpoint!=""}
    / node_filesystem_size_bytes{job="node-exporter",fstype!="",mountpoint!=""}
    * 100 < 5
  and
    node_filesystem_readonly{job="node-exporter",fstype!="",mountpoint!=""} == 0
)
```

**CloudNativePG cluster not ready** (`CNPClusterNotReady`, severity: warning, for: 1h) — Fires when a database cluster remains in a not-ready state for over 1 hour:

```promql
cnpg_cluster_status_condition{type="Ready"} == 0
```

> **Note**
>
> Alert severity is defined either as a Prometheus label or as an annotation, depending on the rule group. Infrastructure and Postgres rules use annotation-based severity, while Kubernetes and Prometheus self-monitoring rules use label-based severity.

## Custom alert rules

Extend HM's built-in alerting with your own metric and log alert rules:

- **Custom metric alerts** use the `PrometheusRule` custom resource definition (CRD). Create a `PrometheusRule` in the `edb-observability` namespace with the required `app: custom` label, and the Prometheus Operator automatically loads it. Thanos ruler then evaluates the rule.
- **Custom log alerts** use Loki alert rules deployed as a `ConfigMap` with the `loki_rule: "true"` label in the `edb-observability` namespace. Loki's ruler component reads the `ConfigMap` and evaluates the LogQL expressions on the configured interval.

Both alert types feed into the same Alertmanager routing pipeline described in [Alertmanager configuration](#advanced-alertmanager-configuration), so any receiver you configure (PagerDuty, Slack, and email) handles built-in and custom alerts the same way.

Creating custom alert rules requires `kubectl` access to the HM Kubernetes cluster. These tasks are intended for Kubernetes administrators.

> **Warning: Unsupported feature**
>
> Custom alert rules aren't an officially supported feature. EDB Support can help you install custom alert rules and check that they run, but can't help you write the rules or interpret their results.

### Viewing custom alerts in the HM console

Custom alerts appear in the HM console in these places:

- The **Monitoring** tab of the cluster detail page. See [Cluster-level alerts](#cluster-level-alerts).
- The **Active Alerts** card on the **Estate** page. See [Estate-level alerts](#estate-level-alerts).

Custom alerts don't appear in the alert configuration settings, so you can't change their thresholds or severity levels from the HM console. Define these values in the alert rule itself, in the `PrometheusRule` (metric alerts) or `ConfigMap` (log alerts) manifest that you create. See [Creating a custom metric alert rule](#creating-a-custom-metric-alert-rule) and [Creating a custom log alert rule](#creating-a-custom-log-alert-rule).

For HM to display a custom alert, the alert rule must export these values:

| Type       | Name                         | Description                                        |
| ---------- | ---------------------------- | -------------------------------------------------- |
| Annotation | `summary`                    | Description of the alert.                          |
| Label      | `project_id`                 | ID of the project.                                 |
| Label      | `beacon_clusterwrapper_name` | ID of the Postgres cluster.                        |
| Label      | `pod`                        | ID of the Postgres instance.                       |
| Label      | `severity`                   | Severity of the alert: `HIGH`, `MEDIUM`, or `LOW`. |
| Label      | `threshold`                  | Threshold defined for the alert.                   |
| Label      | `alert_id`                   | ID of the alert.                                   |

The values for the `project_id`, `beacon_clusterwrapper_name`, `pod`, and `alert_id` labels depend on your environment, for example, whether the metrics come from bare-metal or CNPG clusters. To find the correct values for your environment, contact EDB Support.

### Creating a custom metric alert rule

1. Create a `PrometheusRule` manifest with the `app: custom` label in the `edb-observability` namespace. This example fires when a Postgres cluster reaches 99% of its configured `max_connections` and includes the annotation and labels that HM requires. The label values in the example are placeholders. Replace them with the values for your environment:

   ```yaml
   apiVersion: monitoring.coreos.com/v1
   kind: PrometheusRule
   metadata:
     name: custom-postgres-rules
     namespace: edb-observability
     labels:
       app: custom
   spec:
     groups:
       - name: custom
         rules:
           - alert: PostgresNinetyNinePercentConnectionCount
             expr: |
               sum by (hcp_instance, cluster) (cnp_backends_total)
                 / avg by (hcp_instance, cluster) (
                     cnp_pg_settings_setting{name="max_connections", cluster!=""}
                   ) >= 0.99
             for: 15m
             annotations:
               summary: "Postgres cluster at 99 percent of max connections"
             labels:
               project_id: <project_id>
               beacon_clusterwrapper_name: <cluster_id>
               pod: <instance_id>
               severity: HIGH
               threshold: "0.99"
               alert_id: <alert_id>
   ```

2. Apply the manifest to the HM Kubernetes cluster:

   ```shell
   kubectl apply -f custom-postgres-rules.yaml
   ```

The Prometheus Operator automatically identifies and loads the new rule, and Thanos ruler evaluates it. You can view the defined rules in the Thanos ruler UI. For information about writing alert expressions, see the [Prometheus alerting rules documentation](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/).

### Creating a custom log alert rule

1. Create a `ConfigMap` with the `loki_rule: "true"` label in the `edb-observability` namespace. The `ConfigMap` contains one or more files of LogQL alert rules. This example fires when a Postgres container writes a `PANIC` message to `stderr` and includes the annotation and labels that HM requires. The label values in the example are placeholders. Replace them with the values for your environment:

   ```yaml
   apiVersion: v1
   kind: ConfigMap
   metadata:
     name: custom-loki-rules
     namespace: edb-observability
     labels:
       loki_rule: "true"
   data:
     custom-rules.yaml: |
       groups:
         - name: PostgresCustomRules
           interval: 1m
           rules:
             - alert: PostgresPanic
               expr: 'sum by (pod, namespace, cnp_cluster_id) (count_over_time({container="postgres", stream="stderr"} |= `PANIC` [10m])) >= 1'
               annotations:
                 summary: "Postgres cluster panic encountered"
               labels:
                 project_id: <project_id>
                 beacon_clusterwrapper_name: <cluster_id>
                 pod: <instance_id>
                 severity: HIGH
                 threshold: "1"
                 alert_id: <alert_id>
   ```

2. Apply the `ConfigMap` to the HM Kubernetes cluster:

   ```shell
   kubectl apply -f custom-loki-rules.yaml
   ```

Loki's ruler component loads the rule files and evaluates them at the configured interval. For information about writing LogQL alert expressions, see the [Loki alerting rules documentation](https://grafana.com/docs/loki/latest/alert/).

[comment]: # "SME-CONFIRM: 'Alertmanager configuration (advanced)' below is from a partially-verified eng doc — confirm before merging."

## Advanced Alertmanager configuration

For advanced alert routing to external services, Alertmanager acts as a proxy for routing alerts generated by Prometheus, Thanos, and Loki to services like PagerDuty, Slack, and email.

By default, Alertmanager has no outbound route. Configure it by adding an `AlertmanagerConfig` custom resource to the `edb-observability` namespace with the label `edb-alertmanager-config: hcp`.

Each example below routes all alerts to a single receiver — adjust `route` and `receivers` to fit your own alerting strategy.

### PagerDuty example

```yaml
apiVersion: monitoring.coreos.com/v1alpha1
kind: AlertmanagerConfig
metadata:
  labels:
    edb-alertmanager-config: hcp
  name: pagerduty
  namespace: edb-observability
spec:
  route:
    receiver: Pagerduty
    groupBy: ["alertname", "cluster", "service"]
    groupWait: 30s
    groupInterval: 5m
    repeatInterval: 15m
    routes:
      - receiver: Pagerduty
  receivers:
    - name: Pagerduty
      pagerduty_configs:
        - service_key:
            name: pagerduty_service_secret
            key: pagerduty_service_key
```

### Slack example

```yaml
apiVersion: monitoring.coreos.com/v1alpha1
kind: AlertmanagerConfig
metadata:
  labels:
    edb-alertmanager-config: hcp
  name: slack
  namespace: edb-observability
spec:
  route:
    receiver: Slack
    groupBy: ["alertname", "cluster", "service"]
    routes:
      - receiver: Slack
  receivers:
    - name: Slack
      slack_configs:
        - channel: '#alerts'
          api_url:
            name: slack_api
            key: slack_url
```

### SMTP example

```yaml
apiVersion: monitoring.coreos.com/v1alpha1
kind: AlertmanagerConfig
metadata:
  labels:
    edb-alertmanager-config: hcp
  name: smtp
  namespace: edb-observability
spec:
  route:
    receiver: SMTP
    groupBy: ["alertname", "cluster", "service"]
    routes:
      - receiver: SMTP
  receivers:
    - name: SMTP
      email_configs:
        - smarthost: 'smtp.example.com:25'
          to: 'operations@example.com'
          from: 'alertmanager@hcp.example.com'
```

Alerts can be routed to different receivers based on labels and annotations. See the [Prometheus Alertmanager documentation](https://prometheus.io/alerting/latest/configuration/) and the [AlertmanagerConfig CRD reference](https://prometheus-operator.dev/api-reference/api/#monitoring.coreos.com/v1alpha1.AlertmanagerConfig) for full configuration options.

## Related topics

- [Grafana monitoring](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/using_hybrid_manager/monitoring/monitoring_grafana/) — Dashboard visualization, log exploration, and custom dashboards.
- [Notifications](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/using_hybrid_manager/monitoring/notifications/) — Notification channels and delivery configuration.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
