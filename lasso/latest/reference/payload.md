---
title: Collection payload
description: The structure of the JSON collection payload that every Lasso run produces.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/reference/payload/
lastModified: 2026-12-17T13:19:36+01:00
---

# Collection payload

Every Lasso run, on a host or in Kubernetes, produces a single JSON document, the collection
payload, describing the environment and everything that was collected. The payload is what an
upload sends and what a collection file, `lasso-<collection_id>.json.gz`, holds. This page describes
the payload so you can read a collection yourself.

## Payload structure

The payload is a single JSON object combining run metadata with the collected environment data.
Lasso validates field types before output. See [Validation](#validation).

| Field               | Type      | Description                                                                                                              |
| ------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------ |
| `company_id`        | string    | The configured company ID.                                                                                               |
| `collector_version` | string    | The version of Lasso that produced the payload.                                                                          |
| `depth`             | string    | `deep`, `shallow`, or `telemetry`.                                                                                       |
| `collection_id`     | string    | Unique identifier for this collection run.                                                                               |
| `collected_at`      | timestamp | UTC time the collection was taken.                                                                                       |
| `id`                | object    | Identifier of the base entity (for example `{ "hostname": "db1" }`).                                                     |
| `type`              | string    | Base entity type (`node`, `postgresql`, `kubernetes`).                                                                   |
| `data`              | object    | Collected data for the base entity (see below).                                                                          |
| `services`          | object    | Nested services, keyed by service type; recursive.                                                                       |
| `log`               | array     | Scans only: the collection's own log, at info level and above, so Systems Insights can show what Lasso couldn't collect. |

Each collected component (entity or service instance) carries a `data` object:

- `telemetry` — An array of metric points. Each metric has a `name`, a `value` (numeric, boolean,
  or string), an `id` map of dimension labels, and optional `data`.
- `scan` — A map of scan results, keyed by scan name.
- `tags` — The component's [tags](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#adding-tags), when it has any: key to values.
- `failed_telemetry` — The telemetry tasks that failed this run, so a metric missing from
  `telemetry` isn't taken as gone.

### Example

```json
{
  "company_id": "company_id_goes_here",
  "collector_version": "5.0.3",
  "depth": "shallow",
  "collection_id": "019ef398-a061-77b8-b9a8-a7b46f3473d5",
  "collected_at": "2026-06-25T10:28:00Z",
  "id": { "hostname": "db1" },
  "type": "node",
  "data": {
    "telemetry": [
      { "name": "node_up", "value": true, "id": {} },
      { "name": "load_average", "value": 0.42, "id": {} }
    ],
    "scan": {
      "base": { "hostname": "db1", "platform": "linux" }
    }
  },
  "services": {
    "postgresql": [
      {
        "id": { "port": 5432 },
        "data": {
          "telemetry": [
            { "name": "postgresql_up", "value": true, "id": {} }
          ],
          "scan": {
            "base": { "version": "16.2" }
          }
        }
      }
    ]
  }
}
```

## Validation

Before a payload is written or uploaded, Lasso validates it against a strict schema:

- `company_id` and `depth` must be present.
- The whole structure must serialize to valid JSON.
- ID maps may only contain string or numeric values.
- The service hierarchy must be valid: each child service type must be permitted under its
  parent.
- Type-specific validators check scan results and telemetry metrics. For example, a boolean metric
  must carry a boolean value, and a numeric metric must carry a number and exactly the expected ID
  dimensions.

This validation guarantees that downstream consumers always receive a well-formed, predictable document.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
