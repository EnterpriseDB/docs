---
title: Using your own Prometheus Operator
description: Configure Hybrid Manager to use a Prometheus Operator you manage to reconcile the HM observability stack.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customer_provided_components/prometheus_operator/
lastModified: 2026-12-18T15:30:23-05:00
---

# Using your own Prometheus Operator

Run **Hybrid Manager (HM)** with a Prometheus Operator you manage in place of the bundled `upm-prometheus-operator` Deployment.

**Scope:** Only the Prometheus Operator _control plane_ (the Deployment that reconciles `monitoring.coreos.com` CRDs) is replaced. HM's `PrometheusAgent` (a `Prometheus` on OpenShift), `Alertmanager`, `ServiceMonitor`, `PodMonitor`, and `PrometheusRule` resources, together with HM's Grafana, dashboards, and alert rules, all remain HM-managed. Your operator reconciles HM's existing CRs instead of the bundled operator Deployment.

For the bundled stack, see [Use the EDB observability stack](https://www.enterprisedb.com/docs/portal/kubernetes/learn/how-to/hybrid-manager/use-edb-observability-stack/).
For architectural guidance, see [Monitoring Kubernetes best practices](https://www.enterprisedb.com/docs/portal/kubernetes/learn/explained/hybrid-manager/monitor-kubernetes-best-practices/).

## Requirements

- Version `0.86` or later.
- The full upstream CRD set, from the same Prometheus Operator release as your operator or a newer one. Helm doesn't upgrade CRDs, so if you installed with `kube-prometheus-stack`, apply the CRDs for your release whenever you upgrade the operator. With older CRDs, fields HM sets are silently dropped, and without the `PrometheusAgent` CRD, HM's Prometheus isn't deployed outside OpenShift.
- An operator watching for the following resource types in the `edb-observability` namespace, where HM creates all of its monitoring resources:
  - `PrometheusAgent` (`Prometheus` on OpenShift)
  - `Alertmanager`
  - `ServiceMonitor`
  - `PodMonitor`
  - `PrometheusRule`

## The OpenShift built-in Prometheus Operator isn't supported

**The Prometheus Operator that ships with OpenShift (RHOS) as part of the [cluster monitoring stack](https://docs.redhat.com/en/documentation/openshift_container_platform/4.16/html-single/monitoring/index#understanding-the-monitoring-stack_monitoring-overview) can't be used in place of HM's.** It's scoped to the `openshift-monitoring` namespace and can't reconcile CRs created in `edb-observability`.

On OpenShift, HM deploys its own Prometheus Operator instance alongside the cluster monitoring stack and uses the RHOS-supplied CRDs only. If you want a single operator on OpenShift, deploy a separate `kube-prometheus-stack` (or equivalent) operator scoped to `edb-observability`. Don't point HM at the default `openshift-monitoring` operator Deployment, and don't run your operator cluster-scoped. A cluster-scoped operator also watches `openshift-monitoring` and conflicts with the built-in operator over its CRs, so scope it to `edb-observability` only (`--namespaces=edb-observability`, or the equivalent `prometheusOperator.namespaces` values in [step 2](#2-confirm-reconcile-scope-covers-the-hm-namespace)).

## 1. Disable the bundled operator only

Add `upm-prometheus-operator` to `disabledComponents` on the `HybridControlPlane` (HCP) custom resource, so HM doesn't install the bundled Prometheus Operator Deployment while the rest of HM's observability stack continues to reconcile.

The CR name is install-specific (often `edbpgai`). Find it with `kubectl get hybridcontrolplane`:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  disabledComponents:
    - upm-prometheus-operator
```

## 2. Confirm reconcile scope covers the HM namespace

HM creates its monitoring instances, monitors, and rules in the `edb-observability` namespace. Your operator must be allowed to reconcile there.

For `kube-prometheus-stack`:

```yaml
prometheusOperator:
  namespaces:
    releaseNamespace: true
    additional:
      - edb-observability
```

For a vanilla Prometheus Operator install, check the Deployment args for `--namespaces` / `--deny-namespaces`. On non-OpenShift clusters, cluster-scoped (no `--namespaces` flag) is the simplest configuration. On OpenShift, don't run cluster-scoped, because it conflicts with the built-in `openshift-monitoring` operator. Scope explicitly to `edb-observability`.

Verify the operator sees HM's CRs:

```bash
# Find your operator deployment (the name varies by install/release; a
# kube-prometheus-stack release is named <release>-kube-pro-operator), then
# confirm its reconcile loop mentions the HM namespace
kubectl -n <your-operator-ns> get deploy
kubectl -n <your-operator-ns> logs deploy/<your-operator-deployment> | grep edb-observability

# HM's CRs should be visible to whatever operator is running.
# On OpenShift, use prometheus in place of prometheusagent.
kubectl -n edb-observability get prometheusagent,alertmanager
```

## 3. Validate

After you disable the bundled operator and scope your operator:

```bash
# HM CRs are present, and your operator has reconciled each one.
# Reconciled and Available should both be True.
# On OpenShift, use prometheus in place of prometheusagent.
kubectl -n edb-observability get prometheusagent,alertmanager \
  -o custom-columns='KIND:.kind,NAME:.metadata.name,RECONCILED:.status.conditions[?(@.type=="Reconciled")].status,AVAILABLE:.status.conditions[?(@.type=="Available")].status'

# Operator-managed StatefulSets exist (created by your operator from HM CRs)
kubectl -n edb-observability get statefulset

# Alertmanager is healthy
kubectl -n edb-observability get pods -l app.kubernetes.io/name=alertmanager
```

Spot-check HM Grafana. Dashboards should still render with data.

If a CR shows `status.conditions[].type=Reconciled` as `False`, or has no status at all, the most common causes are:

- Your operator's version, or its CRDs, are older than the CR's schema fields require.
- Your operator's reconcile scope excludes the `edb-observability` namespace.

## Related topics

- [Use the EDB observability stack](https://www.enterprisedb.com/docs/portal/kubernetes/learn/how-to/hybrid-manager/use-edb-observability-stack/)
- [Monitor Hybrid Manager cluster state](https://www.enterprisedb.com/docs/portal/kubernetes/learn/how-to/hybrid-manager/monitor-hybrid-manager-cluster-state/)
- [Monitoring Kubernetes best practices](https://www.enterprisedb.com/docs/portal/kubernetes/learn/explained/hybrid-manager/monitor-kubernetes-best-practices/)
- [Troubleshoot Hybrid Manager components](https://www.enterprisedb.com/docs/portal/kubernetes/learn/how-to/hybrid-manager/troubleshoot-hybrid-manager-components/)
- [Kubernetes in Hybrid Manager](https://www.enterprisedb.com/docs/portal/kubernetes/learn/explained/k8s-in-hybrid-manager/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
