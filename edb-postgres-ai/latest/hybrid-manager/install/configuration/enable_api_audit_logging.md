---
title: API audit logging
description: Manage structured audit logging for authenticated HM API requests.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/enable_api_audit_logging/
lastModified: 2026-12-18T15:31:12-05:00
---

# API audit logging

EDB Postgres® AI Hybrid Manager (HM) can emit structured audit logs for authenticated API requests passing through the ingress gateway. When enabled, every API call that requires authentication produces a JSON log entry providing a detailed record of who accessed what, when, and from where. This functionality is useful for compliance reporting, security incident investigation, and access auditing.

## What gets audited

HM emits an audit log entry for a request when both these conditions are met:

- The request requires authentication. Anonymous or exempt endpoints are not audited.
- The request targets an API path, such as REST APIs (`/api/…`), Iceberg catalog APIs, launchpad application APIs, or gRPC service endpoints.

These request types aren't audited:

- Static resources (for example, JavaScript, CSS, images)
- Exempt paths, including `/api/ui` and `/api-docs`

## Disabling API audit logging

API audit logging is enabled by default. To disable it, set the `enable_api_audit` setting for the `upm-istio-gateway` component to `"false"` during installation.

> **Note**
>
> The accepted values are the strings `"true"` and `"false"` only. Boolean types are not permitted.

Edit your HybridControlPlane custom resource to add or update the `enable_api_audit` setting under `spec.componentsParameters.upm-istio-gateway`:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  componentsParameters:
    upm-istio-gateway:
      enable_api_audit: "false"
```

Apply the updated custom resource:

```shell
kubectl apply -f hybridmanager.yaml
```

## Re-enabling API audit logging

To re-enable API audit logging after disabling it, set `enable_api_audit` to `"true"` and reapply using the same steps.

## Querying audit logs

Audit log entries are written to the ingress gateway's standard log output. You can query them using your cluster's log aggregation tool by filtering for the `EDB-HM-AUDIT` key.

### Viewing audit logs in Grafana

Grafana is included in HM's observability stack and queries logs aggregated by ClickHouse. You can access it as a service from the [Launchpad](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hm_overview/using-portal/#launchpad) in the HM console.

> **Note**
>
> To access Launchpad and Grafana, you must have the Platform Admin role. See [User role permissions](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/managing_users/user_roles_authz/) for details.

> **Note**
>
> If you upgraded from an older version of HM and istio-gateway is installed in `istio-system`, use `istio-system` instead of `edb-system` as namespace.

To view audit logs in Grafana:

1. From your user menu in the HM console, select **Launchpad**.
2. Select **Grafana**.
3. In Grafana, select **Explore** from the left side pane.
4. Select the **ClickHouse** data source.
5. Run a [ClickHouse query](https://clickhouse.com/docs/reference/syntax) to filter audit entries. For example:

   ```sql
   SELECT Timestamp, Body
   FROM observability.otel_logs
   WHERE ResourceAttributes['k8s.namespace.name'] = 'edb-system'
     AND ResourceAttributes['k8s.container.name'] = 'istio-proxy'
     AND Body LIKE '%EDB-HM-AUDIT%'
   ORDER BY Timestamp DESC
   LIMIT 100
   ```

### Using kubectl

If you don't have a log aggregation tool available, use this command to stream logs directly from the ingress gateway pod for quick inspection:

```shell
kubectl logs -n edb-system -l istio=ingressgateway -c istio-proxy | grep EDB-HM-AUDIT
```

## Log format

Each audit log entry is a JSON object nested under the `EDB-HM-AUDIT` key. You can use this key to filter audit entries in your log aggregation system, for example, with ClickHouse.

Example log entry:

```json
{
  "EDB-HM-AUDIT": {
    "method": "GET",
    "uri": "/api/v1/projects?page=1",
    "user_id": "usr_abc123",
    "user_name": "alice",
    "key_id": "ak_def456",
    "session_id": "aksid_a3f8c2e1b9d04f67",
    "request_id": "a1b2c3d4-e5f6-7890",
    "user_agent": "curl/7.68.0",
    "ip": "10.0.0.1",
    "status_code": 200
  }
}
```

## Log fields

Each audit log entry contains these fields. Fields with empty or unavailable values are omitted to reduce noise.

| Field         | Description                                                                                                                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `method`      | HTTP method (`GET`, `POST`, `PUT`, `DELETE`, etcetera).                                                                                                                                                                                                |
| `uri`         | Original request URI, including any query string.                                                                                                                                                                                                      |
| `user_id`     | Authenticated user ID. Empty if authentication failed (for example, 401 response).                                                                                                                                                                     |
| `user_name`   | Authenticated user display name.                                                                                                                                                                                                                       |
| `key_id`      | Access key ID. Present only for access-key-based authentication. Omitted for browser or OIDC sessions.                                                                                                                                                 |
| `session_id`  | Session identifier. For access key requests, this field is a deterministic hash derived from the key and client context, enabling correlation across requests from the same automated client. For browser sessions, this field is the OIDC session ID. |
| `request_id`  | Unique request trace ID (`x-request-id`). Useful for correlating audit entries with upstream service logs.                                                                                                                                             |
| `user_agent`  | Client User-Agent header value.                                                                                                                                                                                                                        |
| `ip`          | Client IP address, extracted from the `x-forwarded-for` header.                                                                                                                                                                                        |
| `status_code` | HTTP response status code (for example, 200, 401, 403, 500).                                                                                                                                                                                           |
| `grpc_status` | gRPC status code. Present only for gRPC requests. The HTTP transport always returns 200. The actual outcome is reflected here (for example, 16 = Unauthenticated).                                                                                     |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
