---
title: Add custom alert rules
description: Learn how to add custom alert rules to Hybrid Manager by applying a Rule custom resource written in ClickHouse SQL.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/custom_alert_rules/
lastModified: 2026-12-18T15:37:45-05:00
---

# Add custom alert rules

Hybrid Manager (HM) stores the metrics and logs it collects in ClickHouse. Ruler is the HM component that evaluates alert rules against that data on a schedule and sends the resulting alerts to Alertmanager. Where a `PrometheusRule` expresses a rule in PromQL, a Ruler `Rule` expresses it as a **ClickHouse SQL query**: each row the query returns is an alert.

Custom rules are added by applying a `Rule` custom resource to the Kubernetes cluster where HM is installed.

> **Note**
>
> Ruler is available in HM 2026.11 and later. This page describes the `Rule` custom resource (`ruler.enterprisedb.com/v1alpha1`), which is the ClickHouse SQL equivalent of the `PrometheusRule`.

## A sample manifest

This rule fires when Kubernetes reports disk pressure on a node of the Kubernetes cluster where HM is installed, and has held for fifteen minutes. It's a copy of the `NodeDiskPressure` rule that ships with HM, renamed so that it doesn't collide with the original.

```yaml
---
apiVersion: ruler.enterprisedb.com/v1alpha1
kind: Rule
metadata:
  name: custom-node-rules
  namespace: edb-observability
  labels:
    ruler: ruler            # required: this is how Ruler finds the resource
spec:
  groups:
    - name: custom-node-health
      interval: 1m          # how often every rule in this group is evaluated
      rules:
        - alert: CustomNodeDiskPressure
          source: clickhouse
          destination: alertmanager
          expr: |
            SELECT argMax(Value, TimeUnix)             AS value,
                   Attributes['hcp_instance']          AS hcp_instance,
                   ResourceAttributes['k8s.node.name'] AS node
            FROM otel_metrics_gauge
            WHERE MetricName = 'kube_node_status_condition'
              AND Attributes['condition'] = 'DiskPressure'
              AND Attributes['status'] = 'true'
              AND TimeUnix > now() - INTERVAL 5 MINUTE
            GROUP BY hcp_instance, node
            HAVING value = 1
          for: 15m
          annotations:
            summary: "Node disk pressure"
            description: "Disk pressure for node {{ $labels.node }} on {{ $labels.hcp_instance }}"
            severity: warning
```

The first column of the query is the alert value, every other column becomes a label on the alert, and one alert is raised per row returned. Writing the query itself requires knowledge of ClickHouse SQL and of how HM telemetry is stored, which is outside the scope of this page.

## Installing the rule

Save the manifest and apply it to the Kubernetes cluster where HM is installed:

```shell
kubectl apply -f custom-node-rules.yaml
```

Ruler reloads its rules about thirty seconds after a change, and evaluates a new rule at the next tick of its group's `interval`. A server-side dry run checks a manifest against the `Rule` schema before it is applied:

```shell
kubectl apply --dry-run=server -f custom-node-rules.yaml
```

## Anatomy of a rule

| Field                          | Meaning                                                                                                                                                                           |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `metadata.labels.ruler: ruler` | Required. Resources without it are ignored.                                                                                                                                       |
| `metadata.namespace`           | `edb-observability`. Ruler reads `Rule` resources from its own namespace and from any additional namespaces configured for Ruler on your installation.                            |
| `spec.groups[].name`           | Group name. Must be unique across all rules, including the rules shipped with HM.                                                                                                 |
| `spec.groups[].interval`       | Evaluation period for every rule in the group, for example `1m` or `5m`. Required.                                                                                                |
| `alert`                        | Alert name. Must be unique across all rules, including the shipped ones. Use a distinctive prefix, as `Custom` is used above, so that the name can't collide with a shipped rule. |
| `source`                       | Always `clickhouse`.                                                                                                                                                              |
| `destination`                  | Always `alertmanager`.                                                                                                                                                            |
| `expr`                         | The ClickHouse SQL query, described below.                                                                                                                                        |
| `for`                          | How long the query must keep returning the row before the alert fires. Optional. Durations are written in `s`, `m`, or `h`; `1d` isn't valid, write `24h`.                        |
| `labels`                       | Static labels added to every alert from this rule.                                                                                                                                |
| `annotations`                  | Summary, description, and severity text. Templated.                                                                                                                               |

A resource must contain either `alert` or `record` for each rule, never both. Alerting rules are the subject of this page.

## How the SQL becomes alerts

The query result is read **by position**, not by column name:

- **The first column is the alert value.** It must be numeric.
- **Every other column becomes an alert label**, named by its SQL alias.
- **One alert is raised per returned row**, and it resolves when the query stops returning that row. There is no separate threshold: the `WHERE` or `HAVING` clause is the condition, and a query returning no rows means all is well.

A few details cause silent misbehavior, with no error, if missed:

1. **Put the numeric expression first.** `SELECT cluster, count() AS n` makes the cluster name the value, which reads as `0`.
2. **Don't alias the first column `Value`, and don't alias any column `MetricName`.** Doing so changes how the result is read and drops your label columns. The sample uses lowercase `value`, which is safe.
3. **Every selected column becomes a label.** If you need a helper value for the condition, compute it in a common table expression (CTE) using a `WITH` clause and filter on it there, or in a `HAVING` clause, rather than selecting it.
4. **Wrap nullable columns in `coalesce(...)` or `ifNull(...)`**, and cast decimals to `Float64`. Both otherwise arrive as `0`.
5. **Guard every division.** Division by zero in ClickHouse yields infinity rather than an error, and infinity passes a `>=` test. Add an explicit `denominator > 0` test to any ratio.
6. **Keep `severity` under `annotations`, not `labels`.** The default Alertmanager routing reads the severity annotation.

## Checking that a rule loaded

The `status` of a `Rule` resource isn't populated, so `kubectl get rule` doesn't report whether a rule has loaded or been evaluated. To check:

1. Confirm the resource exists and the Ruler workload is healthy:

   ```shell
   kubectl get rules.ruler.enterprisedb.com -n edb-observability
   kubectl get ruler -n edb-observability
   ```

2. Allow about a minute, then look for the alert in Alertmanager once its condition has held for the `for:` duration.

3. To prove a new query works, temporarily relax its condition (for example, lower the threshold) so that it returns rows, and confirm the alert appears.

## Removing a rule

```shell
kubectl delete rules.ruler.enterprisedb.com custom-node-rules -n edb-observability
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
