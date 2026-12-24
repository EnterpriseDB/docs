---
title: Configuring a Hybrid Manager deployment across multiple data centers
description: Learn how to set up multiple data centers (multi-DC) with Hybrid Manager to support the deployment of database clusters across multiple geographical locations.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/
lastModified: 2026-12-18T15:31:19-05:00
---

# Configuring a Hybrid Manager deployment across multiple data centers

To be able to deploy Postgres databases into multiple data centers, you first must deploy HM installations into two or more different geographical locations or regions, up to seven in total, supporting the [Hub & Spoke or Primary & Secondary architecture](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/overview/#architecture-and-roles-hub-and-spoke). You then link these installations to each other, so you can manage them from a single HM console. This guides help you:

- Create all HM installation configuration files, and deploy them.

- Connect two or more HM installations (HM Kubernetes clusters) on the same provider/on-prem family. These can be on different geographical regions. For example, you can have a primary and one secondary, or a primary and two secondaries.

- Align object storage (identical `edb-object-storage` secret), so backups/artifacts are usable in all data centers.

- Wire the HM-internal agent (Beacon, or `upm-beacon-agent`) so the secondary can register to the primary as managed locations and provision there (9445/TCP).

- Prepare a Postgres topology with a primary Postgres cluster in one data center and replica Postgres cluster(s) in the other(s); perform manual failover by promoting replicas.

## Before you start

Before starting the multi-DC procedure, ensure you have made yourself familiar with:

- [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/overview/)

## Prerequisites

### Architecture prerequisites

This multi-DC setup follows a Hub and Spoke model, where a single Primary manages several Secondaries. Data-only secondaries can run a [reduced set of components](#components-for-secondary-locations). A standby secondary, which you might promote to primary, needs the same scenarios as the primary.

- Hub cluster: One Kubernetes cluster to host the Primary HM. This cluster serves as the central management plane and UI.

- Spoke clusters: One or two Kubernetes clusters to host Secondary HMs. These act as execution points for your database workloads.

- Network connectivity:

  - 8444/TCP open between clusters (SPIRE bundle endpoint).

  - 9445/TCP from secondaries → primary (Beacon SPIRE TLS).

  - Same provider/on-prem family. Because every location writes to the same bucket, this method can't span clouds.

- Shared object storage: The standard HM installation requires each individual Kubernetes cluster (HM installation) to have dedicated object storage. In the case of a multi-DC deployment, this object storage is shared between all clusters.

> **Note**
>
> This page describes the shared-object-storage method. If you want each location to keep its own object storage, or you need locations in different clouds, see [Multi-DC with pairing tokens](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/pairing-tokens/) instead. Both methods are supported; a deployment uses one or the other.

### Collect the required information

1. Prepare a copy of your HM installation configuration file for each location, up to seven: one for the primary (for example, `primary.yaml`) and one for each secondary. These files are `HybridControlPlane` CR manifests.

2. Domain names:

   Each HM installation must be configured with a dedicated domain name, set as `portal_domain_name` in the configuration. This parameter is used by the primary and secondaries.

   Create these domain names for the each of the HM installations (one for each location), and record this information.

## Object storage across locations

HM uses an object store for backups, artifacts, WAL, and internal bundles.
**In multi-DC, all HM installations must use the same object store configuration**.

### Key requirement

All HM installations must have an identical Kubernetes secret named `edb-object-storage` in the `edb-system` namespace. Store this secret in the primary and all secondary locations.

## Parameter uniqueness

Because the clusters involved in this multi-data-center deployment are using the same object store, we must ensure that specific parameters are different between all clusters.

| Parameter                    | CR path                                                               | Requirement                                                          | Why it matters                                                                                                                                                                                                                                                                                                |
| ---------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `beacon_location_id`         | `spec.componentsParameters.upm-beacon.beacon_location_id`             | Must be unique per location.                                         | Human-readable location identifier. Identifies the specific location in the HM console and API.                                                                                                                                                                                                               |
| `internal_backup_folder`     | `spec.globalParameters.internal_backup_folder`                        | Must be unique per location AND match the format: `^[0-9a-z]{12}$`.  | Separates database backups so that a restore doesn't pull the wrong data.                                                                                                                                                                                                                                     |
| `cold_object_storage_prefix` | `spec.componentsParameters.upm-clickhouse.cold_object_storage_prefix` | Must be unique per location if a secondary stores telemetry locally. | By default, secondaries forward their telemetry to the primary and only the primary writes it to the object store. If you also store telemetry on a secondary, its ClickHouse writes older telemetry to `edb-telemetry/<cold_object_storage_prefix>/clickhouse-cold/`, so each location needs its own prefix. |

> **Note**
>
> If you're upgrading from a version that used Loki and you enable the one-time copy of old Loki logs into ClickHouse (`spec.componentsParameters.upm-clickhouse-migrator.enabled: true`), keep the existing `spec.componentsParameters.upm-loki.logs_storage_prefix` value. The copy job uses it to find each location's old logs. The copy is off by default, and HM doesn't read `logs_storage_prefix` otherwise.

## Configure the multi-DC topology

In this step, you define the Hub-and-Spoke relationship. The Hub (primary) must know about all its Spokes (secondaries), and each Spoke must know how to reach the Hub.

Add the following stanza to the configuration file for each location. Fill in the `domainName` values using the `portal_domain_name` you previously set for each HM installation.

In `primary.yaml`: Set role: `primary`. This cluster will act as the Hub.

In each secondary's configuration file: Set role: `secondary`. Each of these clusters acts as a Spoke and uses the `primary.domainName` to find its manager.

Add the `clusterGroups` stanza under `spec` in each `HybridControlPlane` CR:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  clusterGroups:
    # Set to 'primary' for your Hub, 'secondary' for your Spokes
    role: (secondary|primary|standalone)
    primary:
      domainName: <primary portal domain>
    secondaries:
    - domainName: <secondary portal domain>
      # Add an additional entry here for additional locations
  # ... your other spec fields
```

> **Note**
>
> With operator 2.1 or later, `clusterGroups.primary` and `clusterGroups.secondaries` are deprecated. Values set here are still honored, so the configuration above remains valid, but the operator can also derive the peer topology on its own. `role` is unaffected and is always required.

## Components for secondary locations

The HM consists of a number of different components, some of which are not necessary on the secondary locations. What a secondary needs depends on whether you might promote it to primary if the primary location is lost:

- **A standby secondary you might promote to primary:** install it with the same `scenarios` as the primary, keep the HM console (UI), and size it like the primary. A promotion changes neither the scenarios nor the components, and HM refuses to promote a location to primary if it doesn't run every scenario the primary ran. You can waive this check with `--allow-missing-scenarios`, and then the scenarios that the standby lacks don't run after the promotion. See [Prepare a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/prepare_standby/).

- **A data-only secondary you won't promote:** we recommend reducing it to the `core` and `dbaas` scenarios and disabling the HM console (UI). You can later turn a data-only secondary into a standby secondary without reinstalling it: add the primary's scenarios and their install secrets, remove `upm-ui` from `disabledComponents`, wait for it to deploy, and give its location the primary's capacity. Each secondary location needs `dbaas`, which contains the components that manage the Postgres clusters at that location. If a secondary location hosts Distributed High Availability (DHA) clusters, add `pgd` to that location's `scenarios` list as well.

For a data-only secondary, add the following parameters to its configuration file:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  scenarios:
    - core
    - dbaas
    # - pgd  # add if this location hosts DHA clusters
  disabledComponents:
    - upm-ui
  # ... your other spec fields
```

1. Validation checklist:

   - The `edb-object-storage` secret must be identical across all locations (compare .data only).

   - All locations can list/write the bucket (quick Pod/Job test).

   - `beacon_location_id` and `internal_backup_folder` must be unique per location. `cold_object_storage_prefix` must also be unique if a secondary stores telemetry locally.

   - Data-only secondary locations have `scenarios` set to `core` and `dbaas`, plus `pgd` for any that hosts DHA clusters, and list `upm-ui` in `disabledComponents`.

   - Standby secondaries have the same `scenarios` as the primary, and don't list `upm-ui` in `disabledComponents`.

## Hybrid Manager installation

Using your configuration files (the `primary.yaml` and whatever secondary configurations you created above), install the Hybrid Manager on each cluster. Follow [Phase 5: Installing Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/install_hm/) for the full installation procedure.

### Validate wiring

Once the installations are complete, verify the Hub and Spoke link.

1. On the primary, list the managed secondary locations:

   ```bash
   kubectl get location -n edb-system
   ```

   Each managed location appears as a row named `managed-<LOCATION_ID>` (for example, `managed-primary` and `managed-secondary`), with the location ID under `LOCATIONID` and a recent `LASTHEARTBEAT`:

   ```text
   NAME                SCOPE     LOCATIONID   LASTHEARTBEAT
   managed-primary     managed   primary      2026-01-15T10:30:00Z
   managed-secondary   managed   secondary    2026-01-15T10:30:00Z
   ```

2. Validate that SPIRE federation is present on all locations:

   ```bash
   kubectl -n spire-system exec svc/spire-server -c spire-server -- \
   /opt/spire/bin/spire-server federation list
   ```

   You should see a `federation list` showing the relationships (the peer trust domain) with `bundle endpoint profile: https_spiffe` and the peer’s `:8444` URL.

   On the primary, you should see one or two entries in the federation list (one for each secondary).

   On each secondary instances, you will only see one entry (the relationship back to the primary).

### Create a Postgres database cluster across different data centers

HM can now provision into the secondary locations, but you must still choose and create the actual database topology. In the HM console, create a database cluster and make sure to select different locations for each database node.

- For single-node and high availability database clusters, during [cluster creation](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/), use the [**Replica Clusters** tab](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/replica-clusters/) to add replica database clusters in other locations.

- For distributed high availability database clusters, during [cluster creation](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/), use the [**Data Groups** tab > **Node Settings** > **Deployment Location**](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/data-groups/#node-settings) option to distribute the cluster data groups across locations.

  > **Note**
  >
  > Witness nodes in distributed high-availability clusters require a minimum of 10GB of disk space.

Ensure backups are writing to the shared object store from both data centers.

#### Operational notes

- DB TLS is separate from SPIRE/Beacon (platform identity). Configure PG TLS per your policy.
- Verify StorageClasses in each DC meet PG IOPS/latency.
- Open replication ports between sites.
- If you plan to enable TDE for clusters that span multiple data centers, see [TDE across data centers](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/tde/) for the topology-specific behavior of replica clusters and distributed high-availability data groups.

## Validation (end-to-end)

On the primary location, perform the following checks to validate the multi-DC setup:

1. Validate primary/secondary cluster relationships:

   ```bash
   kubectl -n spire-system exec svc/spire-server -c spire-server -- \
   /opt/spire/bin/spire-server federation list
   ```

2. Validate that the secondary locations are registered:

   ```bash
   kubectl get location -n edb-system
   ```

3. Validate provisioning to secondary works:

   - From the primary, deploy a small test workload to a secondary location.

     - Telemetry (optional)
       The primary's ClickHouse holds recent telemetry from each secondary. In Grafana on the primary, select **Explore**, select the **ClickHouse** data source and **SQL Editor**, and run:

       ```sql
       SELECT ResourceAttributes['hcp_instance'] AS location, count() AS log_lines
       FROM observability.otel_logs
       WHERE Timestamp >= now() - INTERVAL 15 MINUTE
       GROUP BY location
       ```

       Each location appears as a row named after its portal domain name.
     - Object storage
       Both clusters can read/write the bucket; secrets are identical.

> **Tip**
>
> No manual configuration is required to send telemetry from secondary sites to the primary. The OpenTelemetry Collector on each secondary forwards its logs and metrics to the primary over SPIRE mTLS, and the primary stores them in its own ClickHouse. The HM operator configures this automatically from `clusterGroups`.

## Manual failover

### Manual failover procedure for databases from the primary location to a secondary location

Use this procedure when the primary location is lost or unreachable. For a planned role change between two clusters that can reach each other, see [Switching over to a replica cluster](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/switchover-clusters/).

1. Suspend writes to the primary location (maintenance mode/LB cutover).

2. Promote a replicas in a secondary location to primary (using the HM console or your scripts).

3. Redirect clients (DNS/LB) to the secondary location.

4. Observe: confirm that writes succeed; and the replication role is updated.

5. When original the primary location returns: re-seed it as a replica of the new primary; optionally plan a later cutback.

> **Note**
>
> While you promote the Postgres database in the secondary DC, the HM console itself still runs on the primary. If the primary DC (where HM lives) is completely gone, follow [Disaster recovery for a multi-DC Hybrid Manager deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/) to restore the control plane and reconnect the surviving locations.

#### Operator tips

- Keep DNS TTL low enough for cutovers.
- Track downtime to measure RTO.
- Validate backups post-promotion.

## Upgrading a multi-DC deployment

The Beacon server on the primary and the Beacon agents on the secondaries must run the same Hybrid Manager version to communicate reliably and provide full feature functionality.

> **Important**
>
> Keep all connected locations on the same HM version. Mismatched versions between the primary and a secondary are expected only during the upgrade window. Don't leave a deployment with locations on different versions.

To upgrade a multi-DC deployment:

1. Upgrade the primary location first, following the [Upgrading Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/) guide for your source and target versions.

2. Upgrade each other location, including any standby secondary, to the same version immediately after, one at a time, using the same upgrade guide.

3. After every location is upgraded, verify that all locations are still registered and heartbeating to the primary:

   ```bash
   kubectl get location -n edb-system
   ```

## Troubleshooting

- Problem: **No federation relationships**
  - Re-generate and cross-apply `ClusterFederatedTrustDomain` CRs.
  - Confirm 8444/TCP reachability.

- Problem: **secondary not listed in `kubectl get location -n edb-system`**
  - Recheck Beacon values on both sides; restart Beacon server/agent.
  - Confirm 9445/TCP reachability to primary portal; trust domains correct.

- Problem: **Object store access fails on secondary**
  - Re-sync `edb-object-storage`.
  - For EKS/IRSA: ensure secondary OIDC is in the role’s trust policy.

- Problem: **Telemetry from a secondary missing on the primary**
  - Check that `clusterGroups.role` and the domain names are correct on both locations.
  - Confirm the secondary can reach the primary's Istio ingress gateway and that SPIRE federation is present on both locations.
  - Check the logs of the OpenTelemetry Collector pods in the `edb-observability` namespace on the secondary for export errors.

- Problem: **Replica lag / connectivity**
  - Verify network ACLs/SGs, TLS certs, and storage performance.

## Appendix B — Quick daily checks

- `kubectl get location -n edb-system` on primary shows secondary Ready.
- Telemetry from each secondary appears in the primary's ClickHouse.
- Object store writes succeed from both DCs.
- Replication lag within SLOs.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
