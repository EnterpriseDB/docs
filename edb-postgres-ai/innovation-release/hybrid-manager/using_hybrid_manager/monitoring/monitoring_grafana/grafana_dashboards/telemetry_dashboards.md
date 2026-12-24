---
title: Telemetry dashboards
description: Learn how to use Telemetry dashboards in Grafana to monitor the Hybrid Manager platform.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/monitoring/monitoring_grafana/grafana_dashboards/telemetry_dashboards/
lastModified: 2026-12-18T15:37:45-05:00
---

# Telemetry dashboards

These dashboards provide insights into the Hybrid Manager (HM) platform and its underlying components.

## Grafana Overview

**Description:** Provides metrics about the Grafana instance, the platform that collects metrics from different sources and displays them in a single place.

**Metrics:** Firing alerts, requests per second, latency, and more.

**Usage:** Allows you to monitor the health and performance of the Grafana instance that you're using to view these dashboards. Identify if Grafana is overloaded or experiencing issues.

## Memcached

![Telemetry Memcached dashboard](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/images/telemetry_memcached_dashboard.png)

**Description:** Monitors the health and performance of Memcached monitoring services in the HM infrastructure, providing insights into resource utilization, cache efficiency, and eviction rates.

**Metrics:** CPU and memory usage, hit and miss ratios, evicts and reclaims rate, memcached bytes, and more.

**Usage:** Use this dashboard to understand the resource consumption of your Memcached instances, evaluate the effectiveness of the cache (hit rate), and monitor how frequently items are being evicted or reclaimed due to memory pressure.

## Node Exporter \*

![Telemetry Node Exporter dashboards](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/images/telemetry_node_dashboard.png)

These are prebuilt [node mixins](https://github.com/prometheus/node_exporter/blob/master/docs/node-mixin/README.md) from Grafana's official library.

Node Exporter metrics are displayed in multiple dashboards that provide different views: **Nodes**, **USE Method / Cluster**, and **USE Method / Node**.

- **Nodes** provides the aggregated resource utilization for a specific node, broken down into types of CPU usage, loads, type of memory, and more.

- **USE Method / Cluster** displays the aggregated resource utilization for the entire Kubernetes cluster, with per-node colorization.

- **USE Method / Node** displays the total resource utilization per node and some metrics for non-volatile memory devices.

**Description:** Shows hardware metrics for nodes running any of the HM components.

**Metrics:** CPU utilization, load average, memory usage, disk usage, and more.

**Usage:** Provides several views of the hardware resources of the servers hosting HM. Useful for identifying resource bottlenecks at the node level.

## Prometheus Overview

![Telemetry Prometheus dashboard](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/innovation-release/hybrid-manager/images/telemetry_prometheus_dashboard.png)

This is a prebuilt [Prometheus mixin](https://github.com/prometheus/prometheus/tree/main/documentation/prometheus-mixin) from Grafana's official library.

**Description:** Monitors the health and performance of the Prometheus monitoring system, which is used to collect and ship metrics in HM.

**Metrics:** Prometheus stats, discovery and targets, scrape intervals and failures, query rates, and more.

**Usage:** Allows you to monitor the health of the Prometheus metric collection engine. Issues with Prometheus can lead to incomplete or delayed monitoring data.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
