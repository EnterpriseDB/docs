---
title: Supported platforms
description: What Lasso runs on and collects from, and the data each collector gathers.
product: Lasso
version: "5"
url: https://www.enterprisedb.com/docs/lasso/latest/supported-platforms/
lastModified: 2026-12-17T13:19:36+01:00
---

# Supported platforms

Check that your environment meets these requirements before you install Lasso. Lasso collects
diagnostic data from a wide range of platforms through pluggable collectors. Each collector targets
one service or platform and contributes telemetry metrics and/or introspective scans to the output
payload.

## Operating systems and architectures

Run Lasso on a Linux host that uses systemd, on `amd64` (x86-64) or `arm64` (aarch64). Lasso is
packaged as Debian packages (`.deb`) and RPM packages (`.rpm`). The `edb-lasso5` package supports
the platforms that the EDB package repositories support, except ppc64le. See
[Platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility) for the
distributions, versions, and architectures. The package is a single static binary, so it doesn't
depend on a distribution version. See [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/) to install it.

> **Note**
>
> Most operating-system-level and service-level collectors run on Linux only. When a target
> service isn't installed or not reachable, the corresponding collector degrades gracefully,
> typically reporting the service as down rather than failing the whole collection.

## Postgres and EDB software

Lasso collects from any supported version of PostgreSQL, EDB Postgres Advanced Server, EDB Postgres
Extended, and EDB Postgres Distributed (PGD). See
[Platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility) for the
versions.

When you [run Lasso on a host](https://www.enterprisedb.com/docs/lasso/latest/hosts/), it also collects from the following services if they run on
the same host. See each product's documentation for its supported versions.

- [Barman](https://www.enterprisedb.com/docs/supported-open-source/barman/)
- [PgBouncer](https://www.enterprisedb.com/docs/pgbouncer/latest/)
- [repmgr](https://www.enterprisedb.com/docs/supported-open-source/repmgr/)
- etcd
- [Patroni](https://www.enterprisedb.com/docs/supported-open-source/patroni/)
- [Postgres Enterprise Manager (PEM)](https://www.enterprisedb.com/docs/pem/latest/) agent and server
- [EDB Replication Server (xDB)](https://www.enterprisedb.com/docs/eprs/latest/)
- [EDB Failover Manager (EFM)](https://www.enterprisedb.com/docs/efm/latest/)
- PGD Proxy
- High Availability Routing for Postgres (HARP)

## Kubernetes and operators

Lasso runs in Kubernetes for database clusters managed by CloudNativePG, EDB Postgres AI
for CloudNativePG Cluster (PG4K), or EDB Postgres AI for CloudNativePG Global Cluster (PGD4K),
including on Hybrid Manager (HM). It
supports every Kubernetes version that's still supported. See
[Platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility#pgk8s) and
[PGD4K supported versions](https://www.enterprisedb.com/docs/postgres_distributed_for_kubernetes/latest/supported_versions/)
for the versions, and [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/) to deploy it.

## Collectors

Each collector gathers data from one service or platform.

| Collector      | Platform or service                                  | Runs on              |
| -------------- | ---------------------------------------------------- | -------------------- |
| `node`         | Host operating system                                | Hosts                |
| `postgresql`   | PostgreSQL                                           | Hosts and Kubernetes |
| `pgd`          | EDB Postgres Distributed (PGD)                       | Hosts and Kubernetes |
| `barman`       | Barman backup manager                                | Hosts                |
| `pgbouncer`    | PgBouncer connection pooler                          | Hosts                |
| `repmgr`       | repmgr replication manager                           | Hosts                |
| `etcd`         | etcd distributed key-value store                     | Hosts                |
| `patroni`      | Patroni high-availability orchestrator               | Hosts                |
| `pem_agent`    | Postgres Enterprise Manager (PEM) agent              | Hosts                |
| `pem_server`   | PEM server                                           | Hosts                |
| `xdb`          | EDB Replication Server (xDB)                         | Hosts                |
| `efm`          | EDB Failover Manager                                 | Hosts                |
| `pgd_proxy`    | PGD Proxy                                            | Hosts                |
| `harp`         | High Availability Routing for Postgres (HARP) router | Hosts                |
| `kubernetes`   | Kubernetes cluster                                   | Kubernetes           |
| `namespace`    | Kubernetes namespace                                 | Kubernetes           |
| `pod`          | Kubernetes pod                                       | Kubernetes           |
| `k8s_operator` | Database operator (CloudNativePG, PG4K, PGD4K)       | Kubernetes           |

Service collectors nest beneath the host or database they run on. See the
[service hierarchy](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#service-hierarchy) for the nesting rules and for the
collectors you can use as the top-level environment. The Kubernetes collectors aren't listed by
hand, because Lasso discovers them from the cluster. The databases in the pods are collected as
`postgresql` and `pgd` services beneath their `pod`.

## What each collector gathers

The following sections list what each collector gathers, by depth. `lasso5 --describe` prints the
same catalog straight from the code, with every section's machine name.

### Node (operating system)

Collects host-level metrics and OS diagnostics for Linux environments.

- **Telemetry:** liveness (`node_up`), CPU usage (user/system/nice/iowait/steal/idle), load
  average, per-mount disk usage (total/used/available), and memory usage
  (total/free/used/cached/buffers/shared/reclaimable).
- **Scans (shallow):** host identity, OS release, kernel, and uptime.
- **Scans (deep):** OS release and distribution; locale; hardware (CPU, PCI devices, frequencies);
  installed packages and package repositories; dynamic linker configuration; debug source
  repositories; storage (block devices, partitions, mounts, disk space); shared memory; performance
  samples (`vmstat`, `iostat`, `mpstat`, `ps`, `sar`); kernel messages (`dmesg`) and loaded
  modules; network interfaces and static host entries; OpenSSL ciphers and security settings; and
  systemd units, cron jobs, and tuned profiles.

### PostgreSQL

The core database collector, usable as a base entity or as a service.

- **Telemetry:** liveness (`postgresql_up`) and instance role; transaction-ID and MultiXact age
  and freeze progress; connections by state and connection usage; autovacuum workers and
  long-running autovacuum; parallel workers; long-running queries, transactions, and idle
  transactions; locks, blocked locks, and deadlocks; transaction, write-ahead log (WAL), checkpoint, and temp-file
  rates; cache miss ratio; database and folder sizes; replication lag, replica replay lag, replay
  paused and WAL receiver streaming; replication slot lag and activity; and wait events.
- **Scans (shallow):** instance role, version, uptime, and key memory settings, and the full set of
  server settings (`pg_settings`).
- **Scans (deep):** global and per-database catalog; `pg_controldata`; the configuration files
  (`postgresql.conf`, `pg_hba.conf`, `pg_ident.conf`, `postgresql.auto.conf`, recovery files);
  blocking locks; and the log destination and log directory. `pg_controldata` and the
  configuration files are read as the server's owner, which needs a sudoers line for the packaged
  service (see [Running Lasso on hosts](https://www.enterprisedb.com/docs/lasso/latest/hosts/#running-as-an-agent)).
- **Off by default** (turn on with [`scan_sections`](https://www.enterprisedb.com/docs/lasso/latest/reference/configuration/#including-and-excluding-scan-sections)):
  the data directory layout, and the postmaster process (resource limits, `/proc` status,
  environment, memory mappings, linked libraries).

### EDB Postgres Distributed (PGD)

Collected as a service beneath a PostgreSQL instance.

- **Telemetry:** peer state, RAFT consensus, group versions, local replication slots, conflicts,
  worker errors, and global locks (including long-held ones).
- **Scans:** node identity, group membership, and version (shallow); Bi-Directional Replication (BDR) catalog: nodes, groups,
  subscriptions, and replication sets (deep).

### Barman

Backup manager diagnostics (Linux).

- **Telemetry:** Barman check result (pass/fail).
- **Scans:** version, location, and configuration, and `barman check all` (shallow); full
  `barman diagnose` (deep). Defaults to `/etc/barman.conf`.

### PgBouncer

- **Telemetry:** liveness, connection usage by pool, and client/maximum wait times per
  database/user.
- **Scans:** version and configuration (shallow); `SHOW` output: pools, clients, and statistics
  (deep). Default port `6432`.

### repmgr

- **Telemetry:** daemon running status.
- **Scans:** version and node summary (shallow); `repmgr cluster show`, `cluster crosscheck` and
  `daemon status`, and the repmgr catalog (deep). Default config `/etc/repmgr.conf`.

### etcd

- **Telemetry:** has-leader, cluster health, and process-running status.
- **Scans:** version and configuration (shallow); `etcdctl` endpoint status, health, and member
  list, and systemd service status (deep). Defaults to `/etc/etcd/etcd.conf.yml` and endpoint
  `http://127.0.0.1:2379`.

### Patroni

- **Telemetry:** running, cluster-unlocked, paused, and time since the distributed configuration store (DCS) was last seen.
- **Scans:** version and configuration (shallow); cluster state, members, and switchover history
  from the REST API, and systemd service status (deep). Defaults to `/etc/patroni/patroni.yml` and
  REST API `http://127.0.0.1:8008`.

### PEM agent / PEM server

- **PEM agent telemetry:** agent running status. **Scans:** version and configuration (shallow).
- **PEM server telemetry:** web server reachability. **Scans:** version and configuration
  (shallow); PEM database catalog (deep). Connects to the PEM backend database (default
  `pem@localhost:5432/pem`).

### xDB (EDB Replication Server)

- **Telemetry:** process running, replication sync status, and replication lag.
- **Scans:** version and configuration (shallow); CLI command output, the publication metadata
  per database, and systemd service status (deep). Default config `/etc/edb-repl.conf`.

### EFM (EDB Failover Manager)

- **Telemetry:** process running status.
- **Scans:** version and cluster properties (shallow); `efm cluster-status-json` (deep). Default
  cluster name `efm`.

### PGD Proxy

- **Telemetry:** connection health, is-live, and is-ready.
- **Scans:** version and configuration (shallow); systemd service status (deep). Defaults to
  `/etc/edb/pgd-proxy/pgd-proxy-config.yml`, listening on `127.0.0.1:6432`.

### HARP

- **Telemetry:** connection health, manager-running, and proxy-running.
- **Scans:** version and configuration (shallow); `harpctl` cluster nodes, proxies, and locations,
  and systemd service status (deep). Defaults to `/etc/harp/config.yml`, proxy listening on
  `127.0.0.1:6432`.

### Kubernetes

Runs inside the cluster, with read-only access, for database clusters managed by CloudNativePG,
PG4K, or PGD4K (including on HM). Only the database clusters you name are collected, with their namespaces, pods, nodes,
volumes and operators; see [Scope and credentials](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#scope-and-credentials) for the
scope and how Lasso logs in, and [Running Lasso on Kubernetes](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/) to deploy it. You can
request scans on demand. See [Requesting scans](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#requesting-scans).

- **Cluster (`kubernetes`)**
  - **Telemetry:** liveness, CPU and memory requests commitment (also with one node lost), nodes
    not ready or under pressure, unschedulable pods, and the number of nodes in database pools.
  - **Scans (shallow):** cluster base information, nodes, persistent volumes, and storage classes.
- **Namespace (`namespace`)**
  - **Telemetry:** namespace status, and per database cluster: found, ready, continuous
    archiving, last backup age, backup scheduled, missed backups, and PGD group readiness.
  - **Scans (shallow):** base information, services, volume claims, events, deployments, stateful
    sets, replica sets, CloudNativePG clusters, backups and scheduled backups, PGD groups and their
    cleanups, and jobs. Secrets are never read beyond the credentials Lasso logs in with.
- **Pod (`pod`)**
  - **Telemetry:** pod status, ready and container-ready, restarts (total and recent), pending and
    terminating time, CPU throttling, CPU and memory use against requests and limits, and volume
    usage (bytes used, available, total).
  - **Scans:** metadata, spec, and status.
- **Operator (`k8s_operator`)**
  - **Telemetry:** operator status, recent restarts, reconcile errors, and webhook certificate
    expiry.
  - **Scans:** base information, metadata, spec, status, and role-based access control (RBAC).

Databases in the pods are collected as [PostgreSQL](#postgresql) and
[PGD](#edb-postgres-distributed-pgd) services, using the credentials described in
[Scope and credentials](https://www.enterprisedb.com/docs/lasso/latest/kubernetes/#scope-and-credentials). Without credentials, the
database cluster is collected at the Kubernetes level only.

For how depths map to the scans above, see [Data collection depths](https://www.enterprisedb.com/docs/lasso/latest/data-collection/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
