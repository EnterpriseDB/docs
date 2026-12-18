---
title: Creating a ClickHouse® cluster with the Kubernetes operator
description: Create a ClickHouse cluster with the Kubernetes operator and connect to it.
product: EDB Postgres AI for ClickHouse® Kubernetes Operator
url: https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/creating_a_cluster/
lastModified: 2026-12-07T17:08:06Z
---

# Creating a ClickHouse® cluster with the Kubernetes operator

Create a ClickHouse® cluster by applying a `ClickHouseInstallation` resource, then connect to it with `clickhouse-client`. Before you start, [install the operator](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/operator/installing/) in your Kubernetes cluster.

## Creating a ClickHouse® cluster

The operator watches for `ClickHouseInstallation` resources and reconciles them into running ClickHouse pods. Create a file named `clickhouse-installation.yaml`:

```yaml
apiVersion: clickhouse.altinity.com/v1
kind: ClickHouseInstallation
metadata:
  name: my-clickhouse
  namespace: clickhouse
spec:
  configuration:
    clusters:
      - name: my-cluster
        templates:
          podTemplate: edb-clickhouse
        layout:
          shardsCount: 1
          replicasCount: 1
  templates:
    podTemplates:
      - name: edb-clickhouse
        spec:
          imagePullSecrets:
            - name: cs-pull
          containers:
            - name: clickhouse
              image: docker.enterprisedb.com/clickhouse/altinity-clickhouse-server:26.8.11.10003-2edb4
              ports:
                - name: http
                  containerPort: 8123
                - name: client
                  containerPort: 9000
```

Note that `imagePullSecrets` appears inside the pod template — this applies to the ClickHouse pods the operator creates, not the operator pod itself. Both need it.

The operator runs the image you set here. The example pins a version so the deployed ClickHouse version doesn't change unexpectedly. To run a different `altinity-clickhouse-server` version, replace the tag. Check [Release notes](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/release_notes/) for available versions.

Apply the resource and watch the cluster come up:

```bash
kubectl apply -f clickhouse-installation.yaml
kubectl get chi -n clickhouse -w
```

Wait until `STATUS` shows `Completed`, which takes about 60 to 90 seconds.

## Connecting to ClickHouse®

The operator creates a headless Service per cluster. Connect via the Service name using port forwarding:

```bash
kubectl port-forward -n clickhouse svc/clickhouse-my-clickhouse 9000:9000
```

Then, in another terminal, connect as the `default` user, which has no password:

```bash
clickhouse-client --host 127.0.0.1 --port 9000
```

Or run a one-shot query inside the cluster:

```bash
kubectl exec -it -n clickhouse \
  "$(kubectl get pods -n clickhouse -l clickhouse.altinity.com/chi=my-clickhouse -o name | head -1)" \
  -- clickhouse-client --query "SELECT version()"
```

## Setting a password for the default user

By default, the `default` user has no password. To set one, add it under `spec.configuration.users` in your `ClickHouseInstallation`:

```yaml
spec:
  configuration:
    users:
      default/password: <password>
```

Apply the change with `kubectl apply`. The operator stores only a SHA-256 hash of the password in the configuration it generates for the cluster. After the change completes, include the password when you connect:

```bash
clickhouse-client --host 127.0.0.1 --port 9000 --password <password>
```

> **Note**
>
> Setting the `CLICKHOUSE_PASSWORD` environment variable on the container doesn't set a password in a cluster the operator manages. The operator manages the `default` user's configuration, so use `spec.configuration.users` instead.

## Next steps

- [Connect to ClickHouse and run your first queries](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/getting_started/)
- [Read and write WarehousePG data from ClickHouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/connecting_warehousepg/)
- [Query Apache Iceberg® tables from ClickHouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/reading_iceberg/)
- [Let AI agents query ClickHouse with the MCP Server](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/mcp_server/installing/)
- [Send Postgres query telemetry to ClickHouse with pg\_stat\_ch](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_stat_ch/installing/)
- [Query ClickHouse from Postgres with pg\_clickhouse](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/extensions/pg_clickhouse/installing/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
