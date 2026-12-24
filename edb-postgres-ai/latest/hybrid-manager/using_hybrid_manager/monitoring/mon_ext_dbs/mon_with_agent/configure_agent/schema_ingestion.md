---
title: Controlling schema ingestion
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/configure_agent/schema_ingestion/
lastModified: 2026-12-18T15:30:03-05:00
---

# Controlling schema ingestion

The [`beacon-agent.yaml` monitoring template](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/mon_with_agent/configure_agent/) allows the agent to ingest all schemas that the agent's database user has permissions to and that contain at least one table.

You can add further configurations to control schema ingestion.

## Defining a subset of schemas for ingestion

If you don't want the agent to ingest all schemas, you can define a subset with the `databases.schema.filter` option.

### Using the schema filter

To control which schemas the agent ingests from your database, add the `filter` parameter within the `databases.schema` configuration block in your `beacon-agent.yaml`. This allows you to specify a set of schemas to either include or exclude.

The filter parameter requires two settings:

- `mode`: Defines the filtering behavior. It must be set to either `include` or `exclude`. When set to `include`, the agent only ingests schemas listed in the names list. When set to `exclude`, the agent ingests all schemas except those listed in the names list.

- `names`: A list of schema names to apply the filter to. Because the names are case-sensitive, ensure you use the same casing for the names as how the schemas are stored in the source database.

> **Note**
>
> The agent has a default [list of system schemas](#excluded-system-schemas) that are automatically excluded from ingestion. When an `exclude` filter is used, this default list is combined with any additional schemas you specify. For the `include` filter, the agent ingests any schemas you explicitly name, including system schemas that would have otherwise been excluded by default.

### Include example

```yaml
[...]
provider:
  onprem:
    clusters:
      - resource_id: "<cluster_resource_id>"
        [...]
        nodes:
          - resource_id: "<node_resource_id>"
            dsn: $DSN
            schema:
              enabled: true
              poll_interval: 15s
              filter:
                mode: "include"
                names:
                  - "<schema_name1>"
                  - "<schema_name2>"
            tags:
              - "<tag_names>"
```

### Exclude example

```yaml
[...]
provider:
  onprem:
    clusters:
      - resource_id: "<cluster_resource_id>"
        [...]
        nodes:
          - resource_id: "<node_resource_id>"
            dsn: $DSN
            schema:
              enabled: true
              poll_interval: 15s
              filter:
                mode: "exclude"
                names:
                  - "<schema_name1>"
                  - "<schema_name2>"
            tags:
              - "<tag_names>"
```

### Excluded system schemas

The agent excludes the following system schemas by default.

**Postgres and EDB Postgres Extended Server**

- information\_schema
- pg\_catalog
- pg\_toast

**EDB Postgres Advanced Server**

- sys

## Performing multiple concurrent schema ingestions

When you configure the EDB Postgres AI agent to ingest schemas from several databases, you can use the `schema_export_max_workers` parameter of the `beacon-agent.yaml` configuration file to control how many schema export jobs the agent runs in parallel.

The `schema_export_max_workers` sets the maximum number of concurrent schema exports the agent runs across all configured databases. Because active workers consume CPU, memory, and some disk space on the machine that runs the agent, you can use this parameter to tune resource consumption, while speeding up or slowing down the bulk schema ingestion.

The `schema_export_max_workers` is in the `provider.onprem` section of the `beacon-agent.yaml`:

```yaml
... # other beacon-agent.yaml configurations
provider:
  onprem:
    runner:
      enabled: true
    schema_export_max_workers: 10
...
```

### Using the max workers parameter

Start with the default `schema_export_max_workers: 10` when configuring initial schema ingestion. Then, monitor the machine running the agent (CPU, memory, disk I/O, network).

If the machine is underutilized and you need faster ingestion for multiple databases, or if you notice that the databases are taking too long to appear in the **Estate** view, increase the value and observe the impact.

If resource usage is consistently high or causing contention (for example, you notice spikes in CPU, memory, and disk usage), decrease the value and confirm that the system stabilizes. This slows down total ingestion time but reduces the peak resource usage on the agent host.

After each change, restart the agent if it isn't running as a service with automatic reload.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
