---
title: Planning your architecture
description: Plan and document your Hybrid Manager platform architecture.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/planning_arch/
lastModified: 2026-12-18T15:31:20-05:00
---

# Planning your architecture

## Overview

> **Role:** CTO / Architect / Lead Engineer

### Prerequisites

- _A list of the business goals that your architecture plan should enable (examples: bugdet constraints, desired uptime, and desired latency)_

### Outcomes

- _An Architectural Decision Record (ADR) defining the topology, locality, and redundancy model of your Hybrid Manager (HM) architecture. (at minimum: architecture diagrams with notes)_

- _Initial inputs for the HM configuration — a `HybridControlPlane` Custom Resource manifest._

> **Note**
>
> You, as the customer, ultimately own your deployment architecture.
> While EDB's Sales Engineering, Professional Services, Support Team, or documentation can be consulted, the final architectural decisions rest with your team.

**Next phase:** Phase 2: [Gathering your system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/)

## Architectural discovery

The goal of architectural discovery is to navigate and then document the necessary decisions to successfully deploy Hybrid Manager (HM).
These decisions form the blueprint for **[Gathering your system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/)** (Phase 2) and **[Preparing your environment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/)** (Phase 3).

The accompanying questions cover a broad set of considerations extending beyond just the database layer.
This guide should be viewed from two perspectives:

- **Current state:** Where are your existing database and application workloads today?

- **Target state:** Where do you intend to deploy HM immediately, and where do you plan to expand over the next 1-2 years?

> **Recommendation:** Acquiring and reviewing diagrams of your current and target state is the most efficient way to complete this phase.

### Locality: Where will HM live?

Understanding the physical or logical locations of your database and dependent applications is crucial for determining the necessary architecture.

- **Questions to answer:**

  - Where is the current database solution located in terms of **cloud regions (CSP)** or **physical data centers (on-premises)**?

  - Where are the dependent application workloads for these databases located?

  - Are there **upstream layers of dependency**, and where are those located?

- **Analysis:**
  - Locality determines the initial scope of the deployment (for example, single cloud region vs. multi-region).
  - If you plan to span multiple regions, clouds, or hybrid cloud environments, **EDB Postgres® AI Distributed** (PGD) is likely the appropriate database service recommendation.
  - The locality of upstream applications is key to minimizing network latency.

### Disaster recovery (hot/cold)

Disaster recovery (DR) ensures business continuity across different locations.

- **Questions to answer:**
  - How is disaster recovery—as a subset of business continuity—accomplished across these locations, or is there an **additional location assigned specifically as disaster recovery**?
  - Is there an **additional location assigned specifically as DR**?
  - How is DR capability **validated**, and how often?

- **Analysis:**
  - Having a dedicated secondary location indicates a strong architectural requirement.
  - If no formal DR practice exists, the HM DBaaS far-away replica solution may provide new capabilities.

### Activeness (Active/Passive vs. Active/Active)

Activeness describes how your distributed locations are utilized for critical workloads.

- **Questions to answer:**
  - If you have multiple locations, how does the critical dependent workload utilize these systems?
  - Is one location active and the other passive for transaction processing (OLTP)?
  - Is one location active for OLTP, and the other active for analytical processing (OLAP/BI)?

- **Analysis:**
  - If your target state requires simultaneous writes to multiple database instances (that is, true **active/active** across locations), **PG AI Distributed** is the required solution due to its multi-writer capability..
  - Understanding whether a location is passively waiting (cold standby) or actively running (hot standby) helps define resource requirements and recovery time objectives (RTO).
  - **Business continuity:** The architectural choices around active/passive, active/active, and standby models must balance the organization's tolerance for downtime/data loss against the cost of maintaining redundant systems.

These topics naturally follow the discussion of Activeness and help complete the picture of your application ecosystem.

- Ingress traffic routing in terms of the consuming application.
- Replication at various application layers.
- Caching layers (and their location relative to the database).
- Session demands (for example, is session replication handled at the application layer?).

### Lifecycle operations

Understanding your operations practices helps determine the complexity of the Kubernetes environment required to manage the database service.

- **Questions to answer:**
  - Do you utilize life cycle operations patterns such as **Blue/Green** or **Canary**?
  - How do you handle **DML/DDL updates** (data and schema) vs. **engine upgrades** (major versions)?
  - What **pre-production environments** (staging, development, testing) are required?

- **Analysis:**
  - Practices like Blue/Green deployment align well with the zero-downtime features offered by EDB's database solutions.
  - The number of pre-production environments directly influences the total cluster count and resource sizing defined in **[Gathering your system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/)**.

## Supported platforms

HM and Kubernetes have a 1:1 relationship: you can't run more than one HM deployment on the same Kubernetes cluster.

A dedicated Kubernetes cluster isn't required, but it's recommended, especially while you're gaining initial experience with HM. HM can coexist with other Kubernetes workloads. Istio is the most common point of conflict, and while conflicts are manageable, they require more integration effort.

- **Amazon EKS** (Elastic Kubernetes Service)
- **Microsoft Azure AKS** (Azure Kubernetes Service)
- **Google GKE** (Google Kubernetes Engine)
- **ROSA** (Red Hat OpenShift Service on AWS)
- **Red Hat OpenShift** (RHOS)
- **SUSE Rancher RKE2** (Rancher Kubernetes Engine)

For a more detailed overview of HM compatibility per LTS/IR version, see [Hybrid Manager platform compatibility](https://www.enterprisedb.com/resources/platform-compatibility#hybrid%20management%20).

> **Note**
>
> The customer is responsible for the full life cycle management of the Kubernetes cluster: provisioning, deploying, upgrading, and scaling.

## HM distributed reference architecture

The HM distributed reference architecture represents the ultimate goal for achieving the highest levels of scale and fastest SLAs.
It typically spans multiple data centers.

![HM reference architecture](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/1.5/hybrid-manager/images/HCP_reference_architectures-reference.svg)

### Diagram legend reference

The legend defines the colors and logical groupings used in the architecture diagram:

- **Locality:** The highest-level physical or logical grouping, such as a physical data center or a geographical region (for example, "City 1" and "Data Center 1").
- **Kubernetes Cluster:** The complete Kubernetes environment—including all CP and worker nodes—hosting the entire platform.
- **EDB HM:** The logical boundary for the core HM components. This is typically implemented as a dedicated Kubernetes namespace (for example, control-plane).
- **Compute Machine:** The virtual machines (for example, vm01, vm02, vm03) that serve as the Kubernetes worker nodes, providing the CPU, memory, and storage for the cluster.
- **Infrastructure Abstraction:** This critical layer represents Kubernetes-native resources that abstract underlying physical or virtual infrastructure. These resources must be provided by the Kubernetes cluster's environment.
  - **Example 1: type: LoadBalancer**: This is a Kubernetes Service type that requests an external load balancer. In public cloud environments (like AWS, GCP, Azure), this is automatically provisioned as a managed service. In on-premises or bare-metal deployments, you must provide a solution (like MetalLB) to fulfill these LoadBalancer requests.
  - **Example 2: StorageClass**: This resource abstracts the "Block Storage" and "Object Storage" requirements. It maps Kubernetes storage requests (Persistent Volume Claims) to actual, provisioned storage hardware or software (like local-pv, Ceph, vSphere, or cloud-based disks).

## HM Control Plane vs. Data Plane

| Attribute                             | Control Plane (CP)                                                                                                                      | Data Plane (DP)                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Role**                              | Orchestration, configuration, and observability                                                                                         | Postgres cluster hosting and replication                                                                     |
| **Protocol**                          | HTTP (REST / gRPC) via Istio service mesh                                                                                               | Postgres wire protocol (TCP) per PG cluster                                                                  |
| **Multi-location topology & traffic** | Star — Primary is mandatory hub across locations; Primary pushes Control outbound to each Secondary, Secondaries return Logs to Primary | Optional mesh — locations may be fully isolated or directly peered for Postgres replication; no hub required |
| **Lifecycle isolation**               | All CPs share management context; CP upgrades affect the full estate                                                                    | Each DP is an independent failure, security, and upgrade domain                                              |
| **DR role**                           | A standby secondary can take over as primary after the primary is lost (cold failover)                                                  | DPs are the replication targets; hot/cold standby model determined per deployment                            |
| **Scenarios**                         | core, ai, marketplace                                                                                                                   | dbaas, pgd, analytics, ai                                                                                    |

---

### Protocol and ingress

The simplest way to distinguish the two planes is by protocol.

The **Control Plane is entirely EDB product**, and every component in it speaks HTTP. That HTTP traffic is served and secured by the **Istio service mesh**, which provides a single, centralized ingress surface across all CP services. Authentication, TLS, and traffic policy are all enforced at the Istio layer before a request reaches any CP component.

The **Data Plane is customer-provisioned Postgres**, and every cluster in it speaks the **Postgres wire protocol (PSQL)**. There's no middleware in the path. Each Postgres cluster listens on its own dedicated TCP connection — there's no shared proxy or mesh aggregating these connections. This is a deliberate design choice: dedicated ingress per cluster maximizes both availability and the security isolation boundary between customer workloads.

In short: **HTTP CP ingress is centralized via Istio; PSQL DP ingress is dedicated per Postgres cluster.**

---

### Lifecycle isolation

Lifecycle isolation is the most operationally significant distinction between the two planes.

The CP and every DP it manages are on **independent upgrade lifecycles**. We publish patches on a monthly cadence for the Long Term Support (LTS) release. Customers are strongly encouraged to apply these promptly, and the architecture makes this practical: **by design, upgrading the CP doesn't restart customer Postgres on the DP.** When Postgres isn't restarted, applications continue serving connections through the upgrade, and you don't need a maintenance window for Postgres availability. This separation holds because the embedded CloudNativePG (CNPG) operator that manages Postgres on the DP is configured for **in-place instance-manager updates**. When the operator is upgraded, the instance manager binary inside each Postgres pod is swapped while the running postmaster continues serving traffic. No pod restart, no switchover, no application-visible event. Some releases are exceptions. Before you upgrade, check the [service availability notes](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/#service-availability-during-upgrades) for your target release.

These monthly CP patches carry two categories of content:

1. **CP component security patches** — hardening the orchestration layer itself.
2. **New Postgres container images** — updated images for Postgres engine versions, extensions, and the container host OS, all with current security patches applied.

Once new images are available in the CP, it's **the customer's decision** when to use the CP's orchestration capabilities to roll those images out to their DP Postgres deployments. This preserves full customer control over Postgres upgrade timing while ensuring that hardened images are always available on demand.

**Exceptions to the rule**

**CNPG Pod specification changes.** Some CNPG operator releases change the Postgres **Pod specification itself**, for example modifications to anti-affinity rules, container probes, or init containers. In these releases, Kubernetes must recreate the pods to match the new spec, and a rolling restart of HA Postgres clusters is unavoidable as part of the CP upgrade, even with in-place instance-manager updates enabled. Check the upgrade guide for your target release for a restart warning, and plan a maintenance window if one is needed.

**Barman Cloud Plugin updates.** Upgrading to HM 2026.10.1 updates the Barman Cloud Plugin, which restarts every Postgres cluster in your estate as part of the HM upgrade. See [Upgrading from 2026.9 to 2026.10.1](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/contributing_ir_upgrades/2026.9_to_2026.10.1/).

---

### Availability and disaster recovery

CP availability and DP availability are independent concerns, and the two planes warrant different recovery strategies.

_Control Plane_

The CP doesn't sit in the data path of customer Postgres traffic. A CP outage doesn't interrupt connections to provisioned Postgres clusters — running workloads continue unaffected. To recover the CP from its backups, follow the [backup and disaster recovery procedures](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/). To set recovery objectives, measure your recovery time in a DR drill.

_Data Plane_

Because the DP carries live Postgres traffic, higher availability targets require active replication across **failure domains** — optimally across regions. Postgres replication across DP locations (where network peering is provisioned) means the DP doesn't depend on any single region to keep operating: if a region fails, another location remains available to accept application connections. Existing connections and in-flight transactions can still be interrupted during a regional failure, and the application is responsible for retrying them. How long that interruption lasts depends on your replication configuration, from a failover delay with physical streaming replication to continued availability without a full failover in an active/active configuration such as PGD.

_Availability zones_

Both planes can take full advantage of **availability zones within a location**. Every HM deployment location may contain CP elements, DP elements, or both. Any location can be recovered from disaster using backups. The difference is ceiling: the CP's recovery is a restore operation measured in minutes to an hour, while the DP's Postgres clusters have the architectural capacity to keep a replica serving through a disaster, by maintaining live replicas in other failure domains, rather than needing a restore.

## Deployment architectures

> **Note**
>
> This legend above also applies to deployment architectures below.

### Minimum Control Plane

The minimum install colocates the HM Control Plane (CP) on the Kubernetes control nodes.

This is fully functional for:

- Centralizing a view of your Postgres estate.
- GenAI (limited capabilities due to lack of managed Postgres instances).

![HM minimum](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/1.5/hybrid-manager/images/HCP_reference_architectures-minimum.svg)

#### Internal architecture: HM Control Plane

HM is composed of several core microservices running within the Kubernetes cluster. Understanding these components is helpful for planning resource allocation and security boundaries.

- **GenAI:** Provides the AI/ML capabilities. If enabled, this component dictates the need for GPU-enabled worker nodes in your **[system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/)**.
  - _See:_ [GenAI in HM](https://www.enterprisedb.com/docs/edb-postgres-ai/1.3/hybrid-manager/ai-factory/gen-ai/)
- **Postgres life cycle operations:** The orchestration engine that manages deployment, scaling, and updates of the databases.
  - _See:_ [Cluster Management](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/)
- **Telemetry:** Collects metrics and logs. This service requires outbound network access to report health status.
  - _See:_ [Monitoring with HM](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/)
- **Estate:** Manages the inventory of resources creating using the HM DBAAS internal system as well as external databases.
  - _See:_ [Enable monitoring>On external database clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/monitoring/mon_ext_dbs/#on-external-database-clusters)
- **Federation:** Manages secure communication and authorization across multiple HM instances in a Multi-Location topology.
  - _See:_ [Configuring multiple data centers for HM](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/)

#### Architectural dependencies

The architecture diagrams above reference several external components. While you verify the specific hardware/software requirements for these in **[Phase 2: Gathering your system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/)**, you must account for their connectivity in your architectural design.

- **Identity provider (IdP):** Required for user authentication. The architecture relies on OIDC (LDAP/SAML) for all human access.
- **Key Management Service (KMS):** (Optional) Required only if your security policy demands Transparent Data Encryption (TDE).
- **Object Storage:** Required for system resilience. It hosts backups, logs, and facilitates data replication for Multi-Location topologies.
- **Block Storage:** Required for database performance. Your storage architecture must provide persistent volumes (PVCs) for the Postgres data layer.
- **Local network:** The fabric connecting the CP to Data Plane. Latency here drives your Locality decisions.
- **Container Registry:** The source of truth for application images. For air-gapped designs, this represents your local synchronized registry.

### HM Control Plane + Data Plane

Sitting alongside the HM CP is the HM Data Plane (DP). This is where your actual database workloads reside.

- Postgres clusters: The actual database instances (Primary and Standbys).

- Extensions: PostGIS, PGVector, and other database extensions.

- Backup agents: Local tools (like Barman) managing WAL archiving to your Object Storage.

![HM Data Plane](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/1.5/hybrid-manager/images/HCP_reference_architectures-dbaas.svg)

### HM fully featured deployment

This view shows a fully capable HM deployment, including resources like GPU acceleration for AI workloads.

![HM fully featured](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/1.5/hybrid-manager/images/HCP_reference_architectures-full-featured.svg)

---

## Multi-location topologies in EDB Hybrid Manager

EDB Hybrid Manager supports multi-location deployments through two distinct but complementary network topologies — one for the Control Plane and one for the Data Plane. Each topology reflects the role and protocol of its plane.

The multi-location capability is a DBaaS offering following a hub and spoke model.

1. As a DBaaS offering, a data-only secondary has a reduced capability set compared to the primary. A standby secondary runs the same scenarios as the primary, so that you can promote it.
2. The primary HM controls the Secondary.
3. Connectivity is established using load-balanced endpoints; not a network mesh service like Submariner.

![HM multi-location](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/1.5/hybrid-manager/images/HCP_reference_architectures-multi-location.svg)

---

### Control Plane: star topology

![CP star topology](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/1.5/hybrid-manager/images/HCP_control-planes.svg)

The Control Plane is arranged in a **star topology**: one designated Primary CP sits at the center and up to six Secondary CPs radiate outward from it, for a maximum of seven locations including the Primary. In the HM console, Distributed High Availability (DHA) clusters can have up to two data groups and one witness group, so they span at most three locations.

Traffic follows a strict directional pattern. **Control flows outward** from the Primary to each Secondary — configuration, orchestration commands, and lifecycle operations all originate at the hub. **Logs flow inward**, returning from each Secondary back to the Primary. Secondaries have no lateral visibility: they can't control one another, and they can't self-govern. All authority is centralized in the Primary.

This hub-and-spoke authority model has an important consequence. Because each Secondary CP is managed by the Primary but is otherwise autonomous in terms of what workloads it hosts, any Secondary can serve an entirely different engagement. Common examples include:

- **Dev/test vs. production** — separate Secondaries enforce environment isolation at the infrastructure level
- **One customer vs. another** — multi-tenant or MSP deployments where workload separation is a contractual or security requirement
- **On-premises vs. cloud** — a single Primary can govern CPs deployed in a private data center alongside CPs deployed in one or more CSPs
- **Geo-distributed regions** — each Secondary can reside in a different geographic region, managed from a single operational center of gravity
  The star is connected exclusively over **private network paths** — internal LoadBalancer endpoints accessed via VPC/VNet peering, Transit Gateway, VPN, or equivalent. No Secondary is reachable over a public endpoint.

---

### Data Plane: optional mesh topology

![DP optional mesh topology](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb-postgres-ai/1.5/hybrid-manager/images/HCP_data-planes.svg)

The Data Plane topology is **optional mesh**: any two Data Plane locations may be left entirely isolated, or they may be directly interconnected via VPC/VNet peering for Postgres-level replication. There's no hub, no mandatory center, and no required connectivity between locations.

When two Data Planes are peered, the network path enables **direct Postgres replication** between clusters hosted in each location. This is the foundation for two distributed Postgres topologies supported by EDB:

- **PG AI Distributed** — active/active multi-writer replication across locations, suitable for applications requiring zero RPO and near-zero RTO across regions. See the [PGD documentation](https://www.enterprisedb.com/docs/pgd/latest/).
- **CloudNativePG distributed** — streaming replication across Kubernetes clusters and failure domains using CloudNativePG's distributed topology. See the [CloudNativePG distributed documentation](https://cloudnative-pg.io/docs/1.30/replica_cluster).
  Data Planes that aren't peered remain fully independent — separate security domains, separate failure domains, separate upgrade timelines. Peering is additive: it introduces a replication path without changing the isolation characteristics of either plane for any other purpose.

The optional nature of the mesh means the Data Plane topology is shaped entirely by the customer's **replication and availability requirements**, not by any architectural mandate from HM itself.

---

### Relationship between the two topologies

The CP star and DP mesh are independent overlays on the same set of physical or cloud locations. A location can host a Secondary CP, a Data Plane, or both. The CP star governs what is deployed and how it is managed; the DP mesh governs how Postgres data moves between locations. Neither topology constrains the other.

|                         | Control Plane                                        | Data Plane                                            |
| ----------------------- | ---------------------------------------------------- | ----------------------------------------------------- |
| **Shape**               | Star — mandatory hub                                 | Optional mesh — peer-to-peer                          |
| **Hub required**        | Yes — Primary CP                                     | No                                                    |
| **Cross-node traffic**  | Control out, Logs in                                 | Postgres replication (when peered)                    |
| **Isolation model**     | Secondaries are independent engagement boundaries    | Each DP is an independent failure and security domain |
| **Network requirement** | Private path to Primary required for all Secondaries | Private path only between peered DPs                  |

---

## Choosing an installation scenario

HM provides a comprehensive suite of capabilities by default. To meet strict security standards and organizational governance, HM supports a modular installation through "scenarios". This allows you to deploy a curated subset of features, effectively reducing the software footprint for security audits and streamlining the UI by removing unauthorized or unlicensed components.

> **Note**
>
> Scenarios are intended for advanced production deployment planning. For pilots, proof of concepts (PoCs), and initial evaluations, we recommend a full installation to maintain maximum optionality and ensure all integrated capabilities are available for testing. Omitting the `scenarios` configuration parameter applies the operator's default set instead, and that set depends on your operator version: operator 2.1 installs the full set, while operator 2.2 or later installs only `core`. Rather than relying on it, list the scenarios you want explicitly so your configuration retains the same capabilities in later releases.

### Available scenarios

The available scenarios are:

| Module        | Description                                                 | Included capabilities                                                                                                                                                                                                                                         |
| ------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core`        | **Required**. The foundational layer for all deployments.   | Estate management, Observability, and system services (Cert-manager, Istio, etc.).                                                                                                                                                                            |
| `analytics`   | Large-scale data processing and cataloging.                 | Data Catalog.                                                                                                                                                                                                                                                 |
| `ai`          | Tools for building and serving generative AI.               | Sovereign AI and model serving (kserve).                                                                                                                                                                                                                      |
| `chatbot`     | Chat Agent, with models you supply.                         | Chat Agent in the HM console, connected to the model endpoints you configure.                                                                                                                                                                                 |
| `dbaas`       | Database clusters management.                               | Postgres cluster management, including provisioning, scaling, and updates.                                                                                                                                                                                    |
| `pgd`         | Distributed High Availability Database clusters management. | Distributed High Availability Postgres cluster management, including provisioning, scaling, and updates.                                                                                                                                                      |
| `marketplace` | The app marketplace and the apps it deploys.                | kapp-controller and the [OSS Library](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hm_overview/oss_library_apps/) apps, such as Apache Superset, Apache Airflow, Metabase, pgAdmin 4, pgBadger, and HammerDB. |

> **Warning: Agent Studio and Pipeline Designer aren't available**
>
> Agent Studio (Langflow) and Pipeline Designer were permanently removed and aren't part of 1.5. The `ai` scenario includes model serving, which covers KServe, vLLM, Inference Services, and external LLM endpoints.

> **Note**
>
> From 2026.11 onwards, Chat Agent is controlled by a dedicated `chatbot` scenario, separate from the `ai` scenario. Chat Agent connects to model endpoints that you supply, so it doesn't need the `ai` scenario or HM-hosted models. Create the `chatbot-model-creds` secret with `edbctl` before you install. See [Customizing Chat Agent model secrets](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/customizing_secrets/chatbot_secrets/). Use an operator release that recognizes the `chatbot` scenario. See the [operator compatibility matrix](https://www.enterprisedb.com/docs/hm-operator/latest/compatibility_matrix/).

> **Warning**
>
> From 2026.8 onwards, the app marketplace capabilities are controlled by a dedicated `marketplace` scenario, separated from the `core` scenario. If your scenarios list includes `ai`, `marketplace` is added for you as a dependency. Otherwise, existing installations upgrading from an earlier release _must_ explicitly add `marketplace` to their scenarios list to retain the app marketplace. Add it once the operator is on 2.1 or later, and before you bump `spec.version` — earlier operator versions don't recognize `marketplace` and reject the change.
>
> If you don't add `marketplace` to your scenario list, kapp-controller and any OSS Library apps you deployed are removed from your environment, along with the data those apps hold. For details, see [Scenario changes on upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/scenario_changes/).

> **Warning**
>
> From 2026.9 onwards, Distributed High Availability (DHA) cluster management is controlled by a dedicated `pgd` scenario, separated from the `dbaas` scenario. No other scenario adds `pgd` automatically, so existing installations upgrading from an earlier release must explicitly add `pgd` to their scenarios list to retain their DHA clusters. Add it once the operator is on 2.2 or later, and before you bump `spec.version`. Earlier operator versions don't recognize `pgd` and reject the change. The exception is the upgrade from HM 1.4.x to 1.5.0, which adds `pgd` for you when `dbaas` is installed.
>
> If you need to add `pgd` and don't, Distributed High Availability clusters you deployed are removed from your environment, along with the data those clusters hold. For details, see [Scenario changes on upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/scenario_changes/).

> **Important**
>
> Add `pgd` to every location that hosts, or will host, DHA clusters — including secondary locations — unless an upgrade adds it for you, as the upgrade from HM 1.4.x to 1.5.0 does when `dbaas` is installed. If `pgd` is missing from a location's scenario list, its existing DHA clusters will be deleted (and new ones will not be allowed to be created).

### Planning your selection

When choosing which scenarios to install, consider the following architectural and operational factors:

**Functional footprint:** While the baseline resource usage is similar across scenarios, each scenario introduces specific services and endpoints. Limiting your installation to required scenarios simplifies security audits and reduces the "attack surface" of your production environment.

**UI and feature governance:** The HM console dynamically hides navigation links and tools (such as Data Catalog) for disabled scenarios. This behavior ensures users only interact with authorized and licensed capabilities.

**Default behavior:** If the `scenarios` parameter is omitted, the operator applies a default set, and that set depends on your operator version. Operator 2.1 installs `core`, `dbaas`, `ai`, `analytics`, `migration`, and `marketplace`. Operator 2.2 or later — which 2026.9 requires — installs only `core`, so the set of scenarios is always an explicit choice. List the scenarios you want explicitly.

**Scenario dependencies:**

- The `pgd` scenario depends on `dbaas`. If you select `pgd`, `dbaas` is installed with it, whether or not you list it explicitly.

Decide whether your environment requires a full installation or a targeted subset.

> **Important**
>
> Plan your scenarios before you install. You can add or remove scenarios after installation (see [Changing scenarios after installation](#changing-scenarios-after-installation)), but removing a scenario deletes the data its components hold. Leaving a scenario out of `spec.scenarios` during an upgrade, including one that an upgrade tells you to add, has the same effect. Before every upgrade, read [Scenario changes on upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/#scenario-changes-on-upgrade) and the upgrade guide for your target version.

### Keeping your scenario selection consistent

The scenarios you choose in this phase must be applied consistently everywhere you stage installation inputs. A mismatch can leave required secrets or images missing, or cause you to stage components you don't use.

| Where                        | What to do                                                                                                                                                                                                    | Reference                                                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HybridControlPlane manifest  | List the scenarios in `spec.scenarios`.                                                                                                                                                                       | [Installing HM](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/install_hm/)                                           |
| Component secrets (`edbctl`) | Pass the same scenarios with `--scenario` to `create-install-secrets` and `list-install-secrets`, and always include `core`.                                                                                  | [Create component secrets](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/#create-component-secrets) |
| Preflight validation         | The operator validates only the secrets required by the scenarios in `spec.scenarios`.                                                                                                                        | [Preflight checks](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/troubleshooting/preflight_checks/#how-scenarios-affect-preflight) |
| Container images             | In a mirrored or air-gapped registry, sync the images for your HM version before you install. Otherwise, the installation stalls. `edbctl image sync-to-local-registry` copies the images for every scenario. | [Syncing images](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/sync_images/)                                         |

### Changing scenarios after installation

You can add or remove scenarios after installation by editing `spec.scenarios` in the `HybridControlPlane` manifest and reapplying it.

#### Adding a scenario

Adding a scenario doesn't remove anything, so it needs no confirmation:

1. Create the new scenario's secrets. See [Create component secrets](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/#create-component-secrets), with the new scenario added to `--scenario`.
2. Add the scenario to `spec.scenarios` in the manifest. See [Installing HM](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/install_hm/) for the manifest format.
3. Apply the manifest, the same way you did during installation.

If you're using a mirrored or air-gapped registry, there's nothing extra to sync: `edbctl image sync-to-local-registry` copies the images for every scenario, not just the ones you installed with, so the new scenario's images are already there.

#### Removing a scenario

Removing a scenario from `spec.scenarios` uninstalls that scenario's components and deletes the data they held. Adding the scenario back afterward doesn't restore that data. What gets deleted depends on the scenario. For example, removing `pgd` deletes your Distributed High Availability (DHA) clusters, and removing `marketplace` deletes the OSS Library apps it deployed.

Two exceptions apply, where the operator protects you automatically and removes nothing:

- You can't remove `core`. HM always requires it, so if you remove it from `spec.scenarios`, the operator adds it back.
- You can't remove a scenario that another scenario you're keeping depends on — for example, removing `dbaas` while `pgd` is still listed. The operator adds the dependency back to `spec.scenarios` before it uninstalls anything. See [Scenario dependencies](#planning-your-selection); `pgd` depending on `dbaas` is currently the only scenario dependency.

To remove a scenario:

1. Edit the manifest and remove the scenario from `spec.scenarios`.

2. Apply the manifest: `kubectl apply -f hybridmanager.yaml`. Since the removal isn't confirmed yet, the operator rejects the change with a message like:

   ```
   this removes the installed scenarios <scenario1>,<scenario2> from .spec.scenarios, which uninstalls them and may lose data.
   To confirm, run this command, then repeat your change:

     kubectl annotate hybridcontrolplanes.edbpgai.edb.com edbpgai edbpgai.edb.com/confirm-scenario-removal=<scenario1>,<scenario2> --overwrite
   ```

3. Run the `kubectl annotate` command from the previous output to confirm the removal.

4. Apply the manifest again: `kubectl apply -f hybridmanager.yaml`. The operator now uninstalls the scenario's components and deletes its data.

> **Warning**
>
> Confirming a scenario removal can't be undone. Make sure you want to lose that scenario's data before you continue.

The operator clears the annotation once the change applies, so it can't confirm a later removal by mistake.

A scenario that an upgrade removes from the product itself, such as `migration` (which HM 1.5 no longer includes), works differently. The operator drops it from `spec.scenarios` for you — logging a `ScenariosDropped` event — and no annotation is needed. If you keep your manifest in version control, you can delete the already-removed scenario from it afterward; the annotation isn't needed for that either. See [Scenario changes on upgrade](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/upgrading_hm/#scenario-changes-on-upgrade).

## Impact on configuration

The decisions made during this discovery process directly determine the some of the root parameters of your installation configuration.

While you do not need to create the file yet, your **Architecture Decision Record** should specify the values for these keys.
The **SRE/Admin** builds on these inputs, by either recording them or beginning/continuing the configuration file in [Phase 2: Gathering your system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/) and/or uses these values to build the configuration file in **[Phase 4: Preparing your environment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/environment_prep/)**.

### Values needed for the configuration

The information and field values you gather in Phases 1–2 are recorded in a `HybridControlPlane` Custom Resource manifest, used with the `edb-hcp-operator` helm chart.

### Configuration details

| Architecture decision      | HybridControlPlane CR field                               | Example value                                            |
| :------------------------- | :-------------------------------------------------------- | :------------------------------------------------------- |
| **Kubernetes Platform**    | `spec.flavour`                                            | `aks`, `eks`, `gke`, `rhos`                              |
| **Target location**        | `spec.componentsParameters.upm-beacon.beacon_location_id` | `aws-us-east-1`                                          |
| **Provisioning mode**      | `spec.beaconAgent.provisioning.provider`                  | `azure`, `aws`, or `gcp`                                 |
| **Installation scenarios** | `spec.scenarios` (YAML list)                              | `core`, `ai`, `analytics`, `dbaas`, `pgd`, `marketplace` |

### Impact on configuration file

The following YAML snippet shows how your architectural decisions above map to the final `HybridControlPlane` CR structure.

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  flavour: <Kubernetes_Flavor> # for example, rhos, rke2, aks, eks, gke
  version: <Version>
  registry:
    url: <Container_Registry_Domain>/pgai-platform
  scenarios: # list scenarios explicitly rather than relying on the operator default
    - core
    - ai          # remove if not needed
    - analytics   # remove if not needed
    - dbaas       # remove if not needed
    - pgd         # required for Distributed High Availability (DHA) clusters
    - marketplace # remove if not needed
  componentsParameters:
    upm-beacon:
      beacon_location_id: <Deployment_Location_Name>
  beaconAgent:
    provisioning:
      provider: <Provider_Name> # Azure, AWS, GCP
      openshift: <Boolean_Value> # Defaults to false, set to true if deploying on RHOS
```

## Next phase

Your architecture is defined and ideally recorded in an ADR for reference.

**Proceed to [Phase 2: Gathering your system requirements →](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/) to verify that your infrastructure can match your design in your ADR.**

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
