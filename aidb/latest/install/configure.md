---
title: Configuring AIDB
description: Preload the AIDB library, create the extensions, manage user access, set proxy options, and tune the AIDB configuration parameters.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/install/configure/
lastModified: 2026-12-22T13:23:26+01:00
---

# Configuring AIDB

To use AIDB, add it to `shared_preload_libraries`, create the extensions in the database, and manage user access. Then verify the installation. This page also covers proxy settings and the AIDB configuration parameters (GUCs) you can tune afterward.

## Configuring shared\_preload\_libraries

1. In the `postgresql.conf` file, add `aidb` to the `shared_preload_libraries` parameter:

   ```ini
   shared_preload_libraries = 'aidb'
   ```

   > **Note**
   >
   > If `shared_preload_libraries` already has other extensions listed, append `aidb` using a comma separator. The order doesn't matter.

2. Restart Postgres.

## Creating the extensions

1. Create the AIDB extension in your database:

   ```sql
   CREATE EXTENSION aidb CASCADE;
   ```

   The `CASCADE` option automatically installs the required `vector` extension if it isn't already present.

   > **Note: Registering AIDB with EDB Postgres® AI Distributed**
   >
   > If you're running [PG AI Distributed](https://www.enterprisedb.com/docs/pgd/latest/), run the following after creating the extension to register AIDB catalog tables in the replication set:
   >
   > ```sql
   > SELECT aidb.bdr_setup();
   > ```

2. If you plan to use external data sources such as S3-compatible object stores or local file system volumes, also install the Postgres File System (PGFS) extension:

   ```sql
   CREATE EXTENSION pgfs;
   ```

   For more information, see [PGFS documentation](https://www.enterprisedb.com/docs/pg_extensions/pgfs/).

## Managing user access with the aidb\_users role

When you create the AIDB extension, Postgres automatically creates a role named `aidb_users`. Grant a user membership in this role to give it access to AIDB's SQL functions. This role isn't removed if you later drop the extension.

`aidb_users` is designed to simplify access management for AIDB features:

- Purpose: Granting a user the `aidb_users` role gives it access to all AIDB functions, so it can use the extension's capabilities.
- Security: The `aidb_users` role doesn't grant access to AIDB's internal tables, so only the extension's public API is exposed to users who hold it.
- Background workers: A background worker executes as the role that defined it, or as a different role you specify, provided that role has access to it.

To let a user use AIDB functions, grant them the `aidb_users` role:

```sql
GRANT aidb_users TO your_user;
```

For example, create a role named `alice` with no privileges or role membership to start with:

```sql
CREATE ROLE alice
  LOGIN
  PASSWORD 'change_me';   -- replace with a real password
```

Then add `alice` to the `aidb_users` role:

```sql
GRANT aidb_users TO alice;
```

`alice` now inherits whatever privileges `aidb_users` has — for example, `EXECUTE` on routines in the `aidb` schema.

Membership in `aidb_users` doesn't grant access to your own data. Give `alice` (not `aidb_users`) the privileges it needs on the tables AIDB reads or writes. This example grants access to three arbitrary tables that would ordinarily be source tables used in a pipeline:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.documents,
     public.email_text,
     public.chats
  TO alice;
```

If `alice` also needs to create objects in the `public` schema:

```sql
GRANT CREATE ON SCHEMA public TO alice;
```

## Managing audit access with the aidb\_governance role

When you create the AIDB extension, Postgres also creates a role named `aidb_governance`, separate from `aidb_users`. The role exists to give an auditor or monitoring tool read access to the trace, log, and metric data AIDB records for [observability](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/), without also granting that auditor or tool the ability to use AIDB's functions.

- Purpose: `aidb_governance` can read the `aidb_otel.metrics`, `aidb_otel.logs`, and `aidb_otel.traces` tables, run the manual retention cleanup function, read the [purpose change history](https://www.enterprisedb.com/docs/aidb/latest/reference/purposes/#aidbpurpose_history), and list an agent's [unused permissions](https://www.enterprisedb.com/docs/aidb/latest/governance/decision-records/#finding-unused-permissions). It can also read the `id`, `name`, `purpose`, `created_at`, `input_token_budget`, and `output_token_budget` columns of `aidb.agents`, and it's the only role that can create, change, and delete agent purposes. See [Permissions](https://www.enterprisedb.com/docs/aidb/latest/agents/creating-agents/#permissions).

- Security: By default, `aidb_governance` is the only non-superuser role granted `SELECT` on the `aidb_otel.*` tables. Administrators can grant a separate role read access to selected tables. For EDB Agent Governance, use a [dedicated viewer role](https://www.enterprisedb.com/docs/agent-governance/latest/connecting_aidb/#creating-the-viewer-role) to avoid granting retention cleanup and purpose-management privileges.

- Separation from aidb\_users: `aidb_users` can write into `aidb_otel.*` indirectly (every AIDB function call that's traced ends up in those tables), but has no `SELECT` on the tables themselves. Reading that data requires separate read privileges, through `aidb_governance` membership or explicit grants.

To let a user or service account read AIDB's observability data, grant it the `aidb_governance` role:

```sql
GRANT aidb_governance TO your_auditor_role;
```

Reading doesn't remove or change the data, so you can query the same rows as often as you need. AIDB deletes rows only through [retention cleanup](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#triggering-retention-cleanup). With the `database` client, AIDB pushes nothing to external tools unless you enable the [exporter worker](#exporter-background-worker). To use the data with external tools, a member of `aidb_governance` retrieves the rows, either the JSON or the binary protobuf payload, and forwards them. For example, to read the oldest 100 spans as JSON:

```sql
SELECT payload_json
FROM aidb_otel.traces
WHERE source = 'internal'
ORDER BY recorded_at
LIMIT 100;
```

## Managing telemetry senders with the aidb\_otel\_writer role

To let a role send OpenTelemetry data into AIDB from outside, grant it the `aidb_otel_writer` role:

```sql
GRANT aidb_otel_writer TO your_agent_role;
```

When you create the AIDB extension, Postgres also creates `aidb_otel_writer` as a `NOLOGIN` role. Membership lets a role write into the `aidb_otel` tables through the `aidb_otel.ingest_*` functions or the [OTLP/HTTP receiver](https://www.enterprisedb.com/docs/aidb/latest/otlp-server/). The role can't read the tables. By default, only `aidb_governance` can. See [Receiving telemetry from external agents](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#receiving-telemetry-from-external-agents).

## Managing external agents with the aidb\_external\_agents role

Grant `aidb_external_agents` to the login of each external agent, and to no other role. When you create the AIDB extension, Postgres also creates `aidb_external_agents` as a `NOLOGIN` role. It marks a login as an external agent: a client outside the database, such as an MCP client, whose calls AIDB runs under a purpose role and records as decisions. The role is separate from `aidb_users`, and a member of one isn't a member of the other.

Run this statement for each login:

```sql
GRANT aidb_external_agents TO <agent_login> WITH INHERIT TRUE, SET FALSE, ADMIN FALSE;
```

Granting the role doesn't register the login. Give the login no privileges or objects, and admit it in `pg_hba.conf` only from the MCP server. See [Provisioning the identity login](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/#provisioning-the-identity-login) for what the login must not hold and the `pg_hba.conf` lines, and [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/) for the full setup.

## Managing credential access with the aidb\_admins role

When you create the AIDB extension, Postgres also creates a role named `aidb_admins`. It's a member of `aidb_users`.

Only superusers and members of `aidb_admins` can create credentials and MCP server registrations that read a secret from the Postgres server, using the `credentials_env`, `credentials_k8s_secret`, `headers_env`, or `headers_k8s_secret` arguments.

To let a role manage secrets from the server, grant it the `aidb_admins` role:

```sql
GRANT aidb_admins TO <your_admin_role>;
```

A role that doesn't inherit privileges from `aidb_admins`, because it's `NOINHERIT` or was granted the role `WITH INHERIT FALSE`, isn't treated as an admin.

Members of `aidb_admins` can also disable or delete a pipeline whose owner role doesn't exist. For the steps and the privileges you need, see [Recovering a pipeline with a renamed or dropped owner role](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/troubleshooting/#recovering-a-pipeline-with-a-renamed-or-dropped-owner-role).

For more information about credentials, see [Model credentials](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/credentials/).

## Configuring proxy settings

If your environment routes outbound HTTP traffic through a proxy, set the `HTTP_PROXY` and `HTTPS_PROXY` environment variables in the Postgres environment file. On Ubuntu with community Postgres, this file is at `/etc/postgresql/<version>/main/environment`:

```bash
echo "HTTP_PROXY = 'http://<your-proxy-settings>/'" | sudo tee -a /etc/postgresql/16/main/environment
echo "HTTPS_PROXY = 'http://<your-proxy-settings>/'" | sudo tee -a /etc/postgresql/16/main/environment
```

Then restart Postgres for the changes to take effect:

```bash
sudo systemctl restart postgresql@16-main
```

Replace `<your-proxy-settings>` with your proxy address, and `16` with your Postgres version. See your Postgres distribution's documentation for the exact location of the environment file.

> **Note**
>
> AIDB has limited air-gapped support. The built-in CPU model runtimes (Candle and llama.cpp) run fully offline once their model files are available locally, but any pipeline step or agent tool that calls out to a remote model provider still needs outbound network access to that provider.

## Configuring AIDB parameters (GUCs)

AIDB exposes a set of Postgres configuration parameters, known as GUCs (Grand Unified Configuration, Postgres's term for its runtime settings), in the `aidb.*` namespace. Set them in `postgresql.conf`, per-session with `SET`, or per-connection with `-c`. Parameters that enable background workers are an exception. See [Workers enabled by settings](https://www.enterprisedb.com/docs/aidb/latest/install/default-footprint/#workers-enabled-by-settings). Only `aidb.encode_memo`, `aidb.download_log_level`, and `aidb.download_max_attempts` are `USERSET`, so any role can change them for its own session. All other parameters are `SUSET`, so only superusers, or roles granted `SET` on the parameter, can change them. Each section below describes a group of related parameters.

### Threading limits

| Parameter             | Type    | Default | Range  | Description                                                                                                                                                                                                                                                |
| --------------------- | ------- | ------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.max_threads`    | integer | `0`     | 0–1024 | Maximum number of CPU threads used for local model inference (Candle and llama.cpp). `0` uses the default: half of the available CPUs. `SUSET`.                                                                                                            |
| `aidb.max_io_threads` | integer | `0`     | 0–1024 | Maximum number of threads for AIDB's async I/O runtimes (remote model HTTP calls, and volume/object-store I/O). `0` falls back to the `TOKIO_WORKER_THREADS` environment variable, or Tokio's own default (one per CPU) if that isn't set either. `SUSET`. |

Both apply live: a session-local `SET` takes effect immediately in that backend only. Setting either with `ALTER SYSTEM` or in `postgresql.conf` takes effect after `pg_reload_conf()` (or `SIGHUP`), and propagates to all backends and background workers — no restart required.

#### `aidb.max_threads`

```sql
SET aidb.max_threads = 4;
```

#### `aidb.max_io_threads`

```sql
SET aidb.max_io_threads = 4;
```

See [Threading limits](https://www.enterprisedb.com/docs/aidb/latest/install/threading-limits/) for what these two parameters control, how they interact, and when to lower them.

### Model cache

#### `aidb.max_model_cache_size`

Set the maximum memory, in MB, that each process uses to cache loaded local models. The value accepts unit suffixes, such as `'2GB'`. `0` means no limit. The default is a quarter of the host's RAM, or of the container's memory limit when that is lower, computed when the extension loads. Only a superuser can set this parameter.

The limit applies to each backend and background worker separately, so each process can fill its own cache up to the limit. Only local models (BERT, CLIP, T5, Llama, and llama.cpp) count toward the limit. Remote models hold no weights locally and count as about 0.

When loading a model would push the cache past the limit, AIDB evicts the least recently used models first. If a single model is larger than the limit, AIDB rejects it with an error that names the model, its size, and the limit. AIDB checks the size after it loads and measures the model, so the process briefly holds the oversized model before dropping it. In a pipeline, AIDB logs a pipeline-level error, and the batch that hit it isn't retried.

A superuser's session-level `SET` applies at the next model load in that backend, not to models that are already loaded. To apply a change to all sessions and workers, use `ALTER SYSTEM` and then run `SELECT pg_reload_conf()`.

```sql
SET aidb.max_model_cache_size = '2GB';
```

If the limit is too small, AIDB reloads models on every call, which is slow. If it's too large, the host can run out of memory.

### Encode memo

The following parameter controls whether AIDB reuses the result of an encode function call within a statement.

| Parameter          | Type    | Default | Description                                                                                                                                                |
| ------------------ | ------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.encode_memo` | boolean | `on`    | Reuses the last result of `aidb.encode_text()`, `aidb.encode_text_query()`, or `aidb.encode_image()` at each place the call appears in a query. `USERSET`. |

#### `aidb.encode_memo`

With `aidb.encode_memo` on, the default, each call site of `aidb.encode_text()`, `aidb.encode_text_query()`, or `aidb.encode_image()` keeps its last result for the rest of the statement. A call site is each place the call appears in a query. A query such as `ORDER BY embedding <=> aidb.encode_text_query('my_model', 'my query')` over a sequential scan, or a distance filter in `WHERE`, then calls the model once instead of once per row. The next statement calls the model again.

The memo keys each result by function, model, input, and effective user, so a `SET ROLE` or `SECURITY DEFINER` boundary doesn't reuse another role's result.

The memo is needed because the encode functions are `STABLE`. Postgres evaluates a `STABLE` call with constant arguments once only when the call is an index scan key, and doesn't cache the result otherwise. Without the memo, a sequential scan calls the model for every row.

A call inside a SQL function that Postgres doesn't inline, such as a `SECURITY DEFINER` function, still calls the model for every row. The batch functions `aidb.encode_text_batch()` and `aidb.encode_text_query_batch()` don't use the memo.

In PL/pgSQL, a call site keeps its last result until the transaction ends, across statements and loop iterations. The call site doesn't see a model or credential change made later in the transaction or committed by another session in the meantime. To call the model on every evaluation, turn the memo off:

```sql
SET aidb.encode_memo = off;
```

To compute the query embedding once per execution with nothing reusing it, for example to bound model load or to avoid a stale vector after a model change, use a CTE:

```sql
WITH q AS (SELECT aidb.encode_text_query('my_model', 'my query') AS v)
SELECT id FROM my_docs ORDER BY embedding <=> (SELECT v FROM q) LIMIT 10;
```

```output title="Output"
 id
----
 42
 17
 ...
(10 rows)
```

### Model download

The following parameters control how AIDB downloads local model files from HuggingFace (see [Local models](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/integrated-models/) for applicable providers).

| Parameter                    | Type    | Default  | Range | Description                                                                                                                                                                                                                                                |
| ---------------------------- | ------- | -------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.download_log_level`    | string  | `notice` | —     | Controls the output channel for routine download progress messages (for example, download start/complete, byte-progress heartbeats, and adapter load lines). Valid values: `notice`, `log`, `off`. See below.                                              |
| `aidb.download_max_attempts` | integer | `30`     | 1–500 | Maximum total download attempts per file (initial request plus retries) before AIDB aborts. See [Local model downloads](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/integrated-models/#local-model-downloads) for the retry behavior. |

#### `aidb.download_log_level`

Controls where routine download-progress messages are sent. Warnings and errors are unaffected.

| Value    | Behavior                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `notice` | Send messages to the client at `NOTICE` level. Useful for interactive sessions in `psql`.                                                                                       |
| `log`    | Send messages to the server log only (subject to `log_min_messages`). Use this for batch jobs and tests where the client output needs to be stable across cold and warm caches. |
| `off`    | Suppress routine progress messages entirely.                                                                                                                                    |

Example:

```sql
SET aidb.download_log_level = 'log';
```

#### `aidb.download_max_attempts`

Caps the total number of download attempts per file. The downloader aborts early when consecutive attempts make zero progress, so this parameter is primarily a safety ceiling against excessive retry loops.

Lower it (for example, to `3` or `5`) for fail-fast behavior in CI or scripted batch jobs. Raise it only for very large files on lossy links.

Example:

```sql
SET aidb.download_max_attempts = 5;
```

### llama.cpp native logs

| Parameter                   | Type    | Default | Range | Description                                                                                                                                                                                                   |
| --------------------------- | ------- | ------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.enable_llamacpp_logs` | boolean | `off`   | —     | Controls whether llama.cpp's own diagnostic output (GGUF metadata, tensor shapes, and backend/model initialization) is written to the server log. `SUSET`. Read once at extension initialization — see below. |

#### `aidb.enable_llamacpp_logs`

Off by default: llama.cpp's native logging is verbose — hundreds of lines per model load — so it's suppressed unless you need it. This is separate from `aidb.download_log_level` above, which controls AIDB's own download-progress messages; the two are independent.

`aidb.enable_llamacpp_logs` is read once when the extension initializes. Setting it with `SET`, `ALTER SYSTEM`, or editing `postgresql.conf` and reloading (`pg_reload_conf()`) doesn't take effect until Postgres is restarted:

```ini
aidb.enable_llamacpp_logs = true
```

```bash
sudo systemctl restart postgresql@16-main
```

Applies only to `llamacpp_generate` and `llamacpp_embeddings` models — it has no effect on Candle-based models (`bert_local`, `clip_local`, `t5_local`, `llama_instruct_local`). See [Local models — Troubleshooting](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/integrated-models/#troubleshooting) for when to use this.

### Remote model requests

The following parameters control how AIDB retries and rate-limits requests to remote model providers. They apply to every model that doesn't set its own value. To set a value for one model, see [Retries and rate limits](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/remote-models/#retries-and-rate-limits).

| Parameter                             | Type    | Default | Range     | Description                                                                                                                     |
| ------------------------------------- | ------- | ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.model_max_retries`              | integer | `3`     | 0–20      | Maximum number of retries for one request. `0` turns off retries. `SUSET`.                                                      |
| `aidb.model_retry_initial_backoff_ms` | integer | `500`   | 1–600000  | Wait before the first retry, in milliseconds. The wait doubles on each retry, up to `aidb.model_retry_max_backoff_ms`. `SUSET`. |
| `aidb.model_retry_max_backoff_ms`     | integer | `30000` | 1–3600000 | Longest wait between two retries, in milliseconds. A longer `Retry-After` from the server still applies. `SUSET`.               |
| `aidb.model_max_retry_elapsed_ms`     | integer | `60000` | 0–3600000 | Total time, in milliseconds, after which AIDB starts no further retry. `0` means no limit. `SUSET`.                             |
| `aidb.model_requests_per_second`      | float   | `0`     | 0–100000  | Maximum requests per second to each model host, in each Postgres process. `0` means no limit. `SUSET`.                          |

AIDB retries a request after HTTP `429`, HTTP `503`, or a failed connection. It doesn't retry HTTP `502`, HTTP `504`, or a timeout, because the provider might already have run the request. When the server sends a `Retry-After` header, AIDB waits at least that long, up to one hour. When the retries run out, AIDB returns the last response or error.

The rate limit applies to each host and port separately. Models that call the same host share one limit. Each backend and background worker has its own limit, so the total rate across the server can be higher than the value you set.

A session-level `SET` applies to that backend only. To apply a change to all sessions and workers, use `ALTER SYSTEM` and then run `SELECT pg_reload_conf()`.

```sql
ALTER SYSTEM SET aidb.model_requests_per_second = 10;
SELECT pg_reload_conf();
```

### Network egress

The following parameter restricts outbound HTTP traffic from AIDB — both calls to model provider APIs and model file downloads from HuggingFace. When unset, no restriction is applied and AIDB can reach any host.

| Parameter                    | Type    | Default | Description                                                                                                                                                                                                       |
| ---------------------------- | ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.egress_allowlist`      | string  | unset   | Comma-separated list of hosts and/or CIDR ranges that AIDB is allowed to reach. When set, any outbound request to a destination not on the list is rejected before the connection is made. `SUSET`.               |
| `edb.egress_allowlist`       | string  | unset   | Shared fallback allowlist used by all EDB extensions when the per-extension `aidb.egress_allowlist` is not set. Useful when AIDB and other EDB extensions (such as PGFS) share the same network policy. `SUSET`.  |
| `aidb.allow_insecure_egress` | boolean | `off`   | Allows plaintext `http://` requests to any host. The egress allowlist still applies. AIDB logs a warning for each plaintext request. Don't turn this on in production. `SUSET`.                                   |
| `aidb.allow_insecure_tls`    | boolean | `off`   | Skips TLS certificate checks on every outbound HTTPS connection, including requests that carry model credentials or MCP headers. It doesn't allow plaintext `http://`. Don't turn this on in production. `SUSET`. |

#### Entry format

Each comma-separated entry is one of:

| Form               | Matches                                                                      |
| ------------------ | ---------------------------------------------------------------------------- |
| `host.example.com` | Exact hostname match (case-insensitive).                                     |
| `.example.com`     | Any subdomain of `example.com` (doesn't match `example.com` itself).         |
| `203.0.113.10`     | Exact IPv4 or IPv6 literal in the destination URL.                           |
| `203.0.113.0/24`   | IPv4 CIDR range; matches IP literals in that range. Doesn't match hostnames. |
| `2001:db8::/32`    | IPv6 CIDR range.                                                             |

Whitespace around entries is ignored. CIDR entries are checked only against IP literals — hostnames aren't resolved for matching.

#### Resolution order

For each outbound request, AIDB checks `aidb.egress_allowlist` first. If it isn't set, AIDB falls back to `edb.egress_allowlist`. If neither is set, no check is applied. Redirects (for example, HuggingFace redirecting to a CDN host) are re-checked against the same allowlist; a redirect to a host not on the list is rejected.

Requests to model providers, MCP servers, and the OpenTelemetry exporter follow a redirect only to the same scheme, host, and port, or from `http` on port 80 to `https` on port 443 on the same host. Configure these endpoints with their final URL.

#### Example

Allow only direct calls to OpenAI and HuggingFace plus its CDN:

```ini
aidb.egress_allowlist = 'api.openai.com, huggingface.co, .huggingface.co, cdn-lfs.huggingface.co'
```

When a request is rejected, AIDB raises an error that names the active parameter so the operator can adjust the list.

> **Note**
>
> PGFS implements the same allowlist mechanism under `pgfs.egress_allowlist`, applied to traffic from PGFS to cloud object-store endpoints (S3, Google Cloud Storage, Azure Blob). `edb.egress_allowlist` is the shared fallback for both extensions: set it to apply one list to AIDB and PGFS together, or use the per-extension parameters when each needs a different policy. See [PGFS — Network egress](https://www.enterprisedb.com/docs/pg_extensions/pgfs/configuring/#network-egress).
>
> If your AIDB pipelines read from external storage, both allowlists are relevant: AIDB's controls model-provider and HuggingFace traffic, and PGFS's controls the connection to your object store. See [External storage](https://www.enterprisedb.com/docs/aidb/latest/external-data-sources/) for how AIDB and PGFS work together.

#### Certificates and connection errors

AIDB trusts the certificate authorities installed on the server's operating system, along with its built-in root certificates. To reach an endpoint that uses a private certificate authority, install that authority's certificate on the server. If AIDB can't load the system certificates, it uses only the built-in roots.

When a request fails, the error shows a short reason, such as `HTTP request failed: DNS lookup failed`, `connection failed`, `request timed out`, or `certificate not trusted`. The server log has the full details.

### Credential environment variables

`credentials_env` on `aidb.create_credential()` and `aidb.create_model()`, and `headers_env` on `aidb.import_mcp_tools()`, read a secret from an environment variable of the Postgres server. Only superusers and members of [`aidb_admins`](#managing-credential-access-with-the-aidb_admins-role) can use them. The following parameter restricts which variable names may be read:

| Parameter                     | Type   | Default | Description                                                                                                                                                                          |
| ----------------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `aidb.env_var_allowed_prefix` | string | `AIDB_` | Required prefix for environment variable names read via `credentials_env`/`headers_env`. Set to an empty string to disable the restriction. Only a superuser may change it. `SUSET`. |

To limit the hosts a secret is sent to, set a second variable with the same name plus `_HOST`, for example `AIDB_OPENAI_API_KEY_HOST=api.openai.com`. It holds an [endpoint pattern](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/credentials/#endpoint-patterns). AIDB never reads a variable ending in `_HOST` as a secret. Changes to environment variables take effect after a server restart.

See [Credentials from environment variables](https://www.enterprisedb.com/docs/aidb/latest/reference/models/#credentials-from-environment-variables) for `credentials_env`, and [MCP tools](https://www.enterprisedb.com/docs/aidb/latest/tools/mcp-tools/#authentication) for `headers_env`.

### Kubernetes Secret paths

`credentials_k8s_secret` on `aidb.create_credential()` and `aidb.create_model()`, and `headers_k8s_secret` on `aidb.import_mcp_tools()`, read a secret from a file on the Postgres host at use time, typically a Kubernetes Secret mounted as a volume. Only superusers and members of [`aidb_admins`](#managing-credential-access-with-the-aidb_admins-role) can use them. The following parameter restricts which paths may be read:

| Parameter                             | Type   | Default                 | Description                                                                                                                                                                                                                      |
| ------------------------------------- | ------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.k8s_secret_allowed_path_prefix` | string | `/var/run/secrets/aidb` | Required path prefix for files read via `credentials_k8s_secret`/`headers_k8s_secret`. Symbolic links are resolved before the check. Set to an empty string to disable the restriction. Only a superuser may change it. `SUSET`. |

To limit the hosts a secret is sent to, add a file named `<file>_HOST` next to a secret file, or a file named `host` in a secret directory. It holds an [endpoint pattern](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/credentials/#endpoint-patterns). AIDB never reads a file ending in `_HOST` as a secret. Changes to the files take effect on the next call.

See [Credentials from a Kubernetes Secret](https://www.enterprisedb.com/docs/aidb/latest/reference/models/#credentials-from-a-kubernetes-secret).

### Limiting pipeline memory

Limit the memory that pipelines use with the following parameters. Lower the limits if pipelines that read large documents or files use too much memory. Raise them, or set them to `0`, if batches are too small to make good use of a model. For how the limits work, see [Limiting pipeline memory](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/memory-limits/).

| Parameter                         | Type    | Default                                                 | Description                                                                                                                                                                                                 |
| --------------------------------- | ------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.max_pipeline_record_memory` | integer | 1/8 of the host's RAM or container limit, at most `2GB` | Largest single pipeline input, such as a volume file or a source table value, that AIDB reads into memory. An input over the limit isn't read and is logged as a record error. `0` means no limit. `SUSET`. |
| `aidb.max_pipeline_batch_memory`  | integer | 1/8 of the host's RAM or container limit, at most `2GB` | Largest total size of the source values that one pipeline batch reads, and the size at which a step passes its output to the next step. `0` means no limit. `SUSET`.                                        |

Both values are in MB and accept unit suffixes, such as `'512MB'`. The default is an eighth of the host's RAM, or of the container's memory limit when that is lower, at most 2 GB. AIDB computes it when the extension loads.

#### `aidb.max_pipeline_record_memory`

Set the largest single input, in MB, that AIDB reads into memory. AIDB checks volume files, source table values, images that a local model decodes, and PDF pages before it reads, decodes, or renders them, and refuses an input that's over the limit. See [Limiting the size of a single input](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/memory-limits/#limiting-the-size-of-a-single-input).

#### `aidb.max_pipeline_batch_memory`

Set the maximum total size, in MB, of the source values that one pipeline batch holds in memory, and the size at which a step passes its output to the next step. See [Limiting the memory of a batch](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/memory-limits/#limiting-the-memory-of-a-batch).

To set a limit, see [Setting the limits](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/memory-limits/#setting-the-limits).

### Tool results

AIDB limits the size of a tool result in two places: the `aidb.tool_result_max_bytes` setting for `run_sql_query`, and a fixed cap on every result that the MCP server returns.

| Parameter                    | Type    | Default | Range                 | Description                                                                                                                  |
| ---------------------------- | ------- | ------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `aidb.tool_result_max_bytes` | integer | `8MB`   | 1024–1073741823 bytes | Largest result, in bytes, that the `run_sql_query` tool returns. The value accepts unit suffixes, such as `'16MB'`. `SUSET`. |

#### `aidb.tool_result_max_bytes`

`run_sql_query` measures its result as one JSON array of rows, in text form. When the result is larger than the limit, the call fails and returns no rows. A result exactly at the limit is returned. To stay under the limit, add a `LIMIT` to the query or select fewer columns.

AIDB checks the size after each row, so a single very wide row is read in full before the call fails.

How the failure reaches the caller depends on who calls the tool:

- For a registered external agent, `aidb.run_tool` raises SQLSTATE `54000`. See [Calling run\_sql\_query as an external agent](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/#calling-run_sql_query-as-an-external-agent).
- For other callers, `aidb.run_tool()` reports the failure as a tool error.

```sql
ALTER SYSTEM SET aidb.tool_result_max_bytes = '16MB';
SELECT pg_reload_conf();
```

#### MCP server result cap

The MCP server caps every result it returns at 10 MB (10,485,760 bytes). The cap applies to `execute_sql`, catalog tools, AIDB agents, and the `run_sql_query` calls of registered external agents, and you can't change it. A larger result returns an error.

For a registered external agent, the smaller of the two limits applies, so raising `aidb.tool_result_max_bytes` above 10 MB doesn't raise the limit. A result that passes `aidb.tool_result_max_bytes` but is over the MCP cap returns an error with no `decision_id`, although AIDB records the decision as allowed.

### Configuring external agent settings

| Parameter                            | Type    | Default | Description                                                                              |
| ------------------------------------ | ------- | ------- | ---------------------------------------------------------------------------------------- |
| `aidb.mcp_allow_unregistered_agents` | boolean | `off`   | Whether the MCP server serves logins that aren't registered as external agents. `SUSET`. |

#### `aidb.mcp_allow_unregistered_agents`

The setting has an effect only on PostgreSQL 18, EDB Postgres Advanced Server 18, and EDB Postgres Extended Server 18. On other builds, and in a database whose installed aidb extension doesn't support external agents, the MCP server serves unregistered logins whatever the setting says.

On a build where it has an effect, the setting controls what an unregistered login, meaning a login with no external agent registration, can do through the MCP server:

- `on`: The MCP server serves the login as usual, with `execute_sql`, catalog tools, and AIDB agents.
- `off`: The MCP server refuses the login's `execute_sql` and catalog tool calls, and the login can call only AIDB agents. The refusal reads `login "<role>" is not registered as an external agent and aidb.mcp_allow_unregistered_agents is off`. An AIDB agent runs its tools as the calling login, so an agent whose tools include `run_sql_query` still runs SQL for that login, with the login's own privileges.

A registered external agent is read-only and has the single tool `run_sql_query`. A login that needs more stays unregistered and needs the setting `on`. Prefer registering a login as an external agent where that covers what the login does. See [Understanding the limits of registered external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/#understanding-the-limits-of-registered-external-agents).

The setting takes effect on the next call. Set it for a database to serve unregistered logins, or to refuse them once none needs it:

```sql
ALTER DATABASE <database> SET aidb.mcp_allow_unregistered_agents = on;
ALTER DATABASE <database> SET aidb.mcp_allow_unregistered_agents = off;
```

When you restore a dump made with `pg_dump --create` or `pg_dumpall`, or restore with `pg_restore --create`, the database keeps its value of the setting.

The setting is a serving policy of the MCP server, not a security boundary. A login that connects to Postgres directly isn't affected by it.

See [Registering external agents](https://www.enterprisedb.com/docs/aidb/latest/mcp-endpoint/external-agents/).

### Semantic knowledge base audit log

| Parameter                    | Type     | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------- | -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.semkb_audit_retention` | interval | `30 days` | How long semantic KB audit records are kept. Used by `aidb.semkb_audit_prune()` when it's called without `older_than`. A zero interval makes the prune call delete nothing. A negative or invalid value raises an error before any records are deleted. Changing the parameter doesn't schedule or run pruning, and nothing deletes records automatically. Only a superuser may change it. `SUSET`. |

See [Auditing semantic KB operations](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/auditing/).

### OpenTelemetry tracing

AIDB emits OpenTelemetry (OTel) traces, logs, and metrics for its own function calls and background workers. The following parameters control where that data goes, what it contains, and how long it's kept. See [Observability](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/) for the schema, functions, and attributes these parameters govern.

#### Client selection

| Parameter                         | Type | Default | Description                                                                                                                                                                                                                             |
| --------------------------------- | ---- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.otel_client`                | enum | `noop`  | Selects which exporter backs AIDB's internal OpenTelemetry instrumentation. See below for the available values. `SUSET`, read once per backend at first use.                                                                            |
| `aidb.otel_client_storage_format` | enum | `json`  | Which payload column(s) the `database` client populates: `json`, `binary`, or `both`. See [Observability — Storage format](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#configuring-storage-format). `SUSET`. |

Values for `aidb.otel_client`:

| Value      | Behavior                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `noop`     | Discards every export without serializing it. The default.                                                                                             |
| `database` | Writes into the `aidb_otel.{traces,logs,metrics}` tables. See [Observability](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/). |
| `stdout`   | Prints raw JSON to the backend process's own stdout, bypassing Postgres's logging entirely.                                                            |
| `log`      | Writes through Postgres's own logging system, at `LOG` level, subject to `log_min_messages` and `log_destination`.                                     |
| `grpc`     | Pushes OTLP/gRPC directly to an external collector. Not enabled in all builds — see your distribution's feature notes.                                 |

A change to `aidb.otel_client` takes effect for new backends; a backend that already made its first instrumented call keeps using whichever client it started with.

#### Collector background worker

With `aidb.otel_client = 'database'`, each backend stores its own telemetry inside the transaction of the call, so a rollback removes it. The internal collector is a background worker, one for each database, that stores the telemetry in a transaction of its own instead. The backend hands its telemetry to the collector through shared memory. Spans of rolled-back, failed, and read-only transactions are stored. See [Storing telemetry through the collector](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#storing-telemetry-through-the-collector).

| Parameter                       | Type    | Default | Range           | Description                                                                                                                                                                                                                                                 |
| ------------------------------- | ------- | ------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.otel_collector_enabled`   | boolean | `off`   | —               | Starts a collector for the database, and makes backends with `aidb.otel_client = 'database'` hand their telemetry to it. Set it for one database with `ALTER DATABASE <db> SET`, or for the instance in `postgresql.conf` or with `ALTER SYSTEM`. `SUSET`.  |
| `aidb.otel_collector_slots`     | integer | `0`     | 0–64            | The number of databases that can use the collector at once. Each database takes one slot. `0` reserves no shared memory and turns the collector off. Postmaster setting: needs `aidb` in `shared_preload_libraries` and a restart.                          |
| `aidb.otel_collector_slot_size` | integer | `8MB`   | 64kB–1GB        | The shared memory that each slot reserves, and the largest batch a backend can hand over at once. The server reserves `aidb.otel_collector_slots` times this size at startup. Postmaster setting: needs `aidb` in `shared_preload_libraries` and a restart. |
| `aidb.otel_collector_mode`      | enum    | `sync`  | `sync`, `async` | How long a backend waits after it hands over telemetry. `sync` waits until the collector stores it, so the rows are in `aidb_otel` when the call returns. `async` waits only for space in the queue, which is faster. `SUSET`.                              |

AIDB reads `aidb.otel_client`, `aidb.otel_collector_enabled`, and `aidb.otel_collector_mode` once for each backend, when the backend first records telemetry. A change reaches new sessions only. A role-level or session-level setting of `aidb.otel_collector_enabled` doesn't start a collector, so set it for the database or the instance. A database with the setting turned on starts its collector within about 10 seconds.

## Read-only transactions

The `database` client stores telemetry with an `INSERT`, which a read-only transaction rejects. In a read-only transaction, including one on a hot standby or under `default_transaction_read_only`, AIDB doesn't store the span and doesn't fail your call. Instead it writes one `LOG` line to the server log that names the signal, the number of records, the span names, and the trace and span IDs. The payloads are never logged. A session that is read-only for its whole life therefore has no rows in `aidb_otel`. With the [internal collector](#collector-background-worker) on, AIDB stores the spans of a read-only transaction through the collector instead.

#### SQL query tracing

| Parameter                                | Type    | Default | Description                                                                                                                |
| ---------------------------------------- | ------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| `aidb.otel_capture_query_parameters`     | boolean | `off`   | Also record each captured SQL statement's bound parameter values in the `db.query.text` trace attribute.                   |
| `aidb.otel_capture_own_telemetry_params` | boolean | `off`   | When the above is on, also show AIDB's own writes into `aidb_otel.*` with real parameter values instead of `(suppressed)`. |

Both are off by default: parameter values are live application data, not a query's own hand-written literals.

#### Exporter background worker

Forwards rows from `aidb_otel.{traces,logs,metrics}` to an external OTLP/HTTP collector. One worker runs per database, only when enabled and an endpoint is set.

| Parameter                               | Type    | Default | Range     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------- | ------- | ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.otel_exporter_enabled`            | boolean | `off`   | —         | Enables the exporter worker for a database. `SUSET`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `aidb.otel_exporter_endpoint`           | string  | unset   | —         | Base URL of the OTLP/HTTP collector, for example `http://otel-collector:4318`. `/v1/metrics`, `/v1/logs`, or `/v1/traces` is appended per signal. Empty means the worker never starts. Outbound requests go through AIDB's [egress allowlist](#network-egress). Set the authentication headers with [`AIDB_OTEL_EXPORTER_HEADERS`](#exporter-headers). `SUSET`.                                                                                                                                                                                                                                    |
| `aidb.otel_exporter_langfuse_endpoint`  | string  | unset   | —         | Base URL of a [Langfuse](https://langfuse.com) OTLP/HTTP endpoint, for example `http://langfuse:3000/api/public/otel`. When set, the exporter sends traces there instead of to `aidb.otel_exporter_endpoint`, and logs and metrics, which Langfuse doesn't ingest, keep going to the general endpoint. The exporter worker starts when either endpoint is set. Set the authentication headers with [`AIDB_OTEL_EXPORTER_LANGFUSE_HEADERS`](#exporter-headers). See [Exporting to Langfuse](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#exporting-to-langfuse). `SUSET`. |
| `aidb.otel_langfuse_attributes_enabled` | boolean | `off`   | —         | Adds the attributes Langfuse reads to agent spans. On automatically while `aidb.otel_exporter_langfuse_endpoint` is set. `SUSET`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `aidb.otel_exporter_timeout_ms`         | integer | `5000`  | 1–600000  | Per-attempt HTTP timeout. `SUSET`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `aidb.otel_exporter_max_retries`        | integer | `5`     | 1–100     | Maximum export attempts for a row before it's marked permanently failed. `SUSET`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `aidb.otel_exporter_batch_size`         | integer | `100`   | 1–1000000 | Maximum rows read per table per export tick. `SUSET`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

All of the exporter settings support a per-database override with `ALTER DATABASE <db> SET`. For `aidb.otel_exporter_enabled`, an override that enables the worker applies within two minutes, and enabling it instance-wide with `ALTER SYSTEM` or in `postgresql.conf` needs a Postgres restart. For the other parameters, a per-database override applies only when the worker next starts. `ALTER SYSTEM` followed by `pg_reload_conf()` reaches a running worker on its next cycle, but not for a parameter that also has an `ALTER DATABASE` override for that database. See [Default footprint](https://www.enterprisedb.com/docs/aidb/latest/install/default-footprint/#workers-enabled-by-settings).

#### Exporter headers

Set the exporter's authentication headers in environment variables of the Postgres server process, not in settings. Members of `pg_read_all_settings` can read a setting, and any role can read one set with `ALTER DATABASE ... SET`. Collectors and services such as Langfuse usually need authentication headers.

| Environment variable                  | Applies to                                               |
| ------------------------------------- | -------------------------------------------------------- |
| `AIDB_OTEL_EXPORTER_HEADERS`          | Every request to `aidb.otel_exporter_endpoint`.          |
| `AIDB_OTEL_EXPORTER_LANGFUSE_HEADERS` | Every request to `aidb.otel_exporter_langfuse_endpoint`. |

Each variable holds comma-separated `Name=value` pairs, the same shape as `OTEL_EXPORTER_OTLP_HEADERS`:

```sh
AIDB_OTEL_EXPORTER_HEADERS="Authorization=Bearer <token>"
AIDB_OTEL_EXPORTER_LANGFUSE_HEADERS="Authorization=Basic <base64 of public_key:secret_key>,x-langfuse-ingestion-version=4"
```

- AIDB uses values as written, without percent-decoding, so write a space as a space, not as `%20`.
- Don't set `Content-Type`. The exporter chooses the type for each payload (`application/json` or `application/x-protobuf`), and AIDB rejects a list with a `Content-Type` entry.
- Postgres reads the environment at startup, so restart the server after you change a variable.
- AIDB validates a variable only while the matching endpoint is in use. If an entry is invalid, the exporter holds back the signals for the affected destination and leaves their rows `pending`. An entry is invalid when the entry isn't `Name=value`, has an invalid header name, or has a value with a control character. The other destination keeps delivering. Each pass logs a warning with the variable name and the entry number, never the value.

To learn how Langfuse uses the settings, see [Exporting to Langfuse](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#exporting-to-langfuse).

#### Cleaner background worker

Deletes rows older than a retention window from `aidb_otel.{traces,logs,metrics}`. One worker runs per database.

| Parameter                          | Type    | Default | Range     | Description                                                                                                                        |
| ---------------------------------- | ------- | ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.otel_cleaner_enabled`        | boolean | `off`   | —         | Enables the cleaner worker for a database. `SUSET`.                                                                                |
| `aidb.otel_cleaner_retention_days` | integer | `365`   | 0–3650    | Rows older than this are deleted. `0` disables cleanup entirely. A cleanup ignores any value set in a session with `SET`. `SUSET`. |
| `aidb.otel_cleaner_batch_size`     | integer | `5000`  | 1–1000000 | Maximum rows deleted per table in a single `DELETE`. `SUSET`.                                                                      |

All three support the same per-database `ALTER DATABASE <db> SET` override as the exporter parameters above. For `aidb.otel_cleaner_enabled`, an override that enables the worker applies within two minutes, and enabling it instance-wide with `ALTER SYSTEM` or in `postgresql.conf` needs a Postgres restart. For the other two parameters, a per-database override applies only when the worker next starts. `ALTER SYSTEM` followed by `pg_reload_conf()` reaches a running worker on its next cycle, but not for a parameter that also has an `ALTER DATABASE` override for that database. See [Default footprint](https://www.enterprisedb.com/docs/aidb/latest/install/default-footprint/#workers-enabled-by-settings). You can also trigger a cleanup pass immediately, regardless of `aidb.otel_cleaner_enabled`, with `aidb.run_otel_retention_cleanup()` — see [Observability](https://www.enterprisedb.com/docs/aidb/latest/reference/observability/#triggering-retention-cleanup).

## Validating the installation

Confirm that the extensions are installed by running `\dx` in psql and looking for `aidb`, `vector`, `pgfs` (if installed), in the output:

```
aidb=# \dx
```

```output title="Output"
                                     List of installed extensions
       Name            | Version |   Schema   |                        Description
-----------------------+---------+------------+------------------------------------------------------------
 aidb                  | 7.11.0  | aidb       | aidb: makes it easy to build AI applications with postgres
 pgfs                  | 3.3.0   | pgfs       | pgfs: enables access to filesystem-like storage locations
 vector                | 0.8.0   | public     | vector data type and ivfflat and hnsw access methods
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
