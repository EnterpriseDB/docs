import IconNames from "../components/icon/iconNames";

export const updates = [
  {
    title: "Hybrid Manager 1.5",
    icon: IconNames.MODULE,
    description:
      "Hybrid Manager 1.5.0 is the new Long Term Support release and consolidates Innovation Releases 2026.7 through 2026.11. It adds project resource quotas, operator-driven disaster recovery, and an embedded ClickHouse backend for Query Diagnostics, metrics and alerting, and it removes the migration scenario, Langflow and the Pipeline Designer. Every Postgres cluster that Hybrid Manager manages restarts during the upgrade.",
    url: "/edb-postgres-ai/latest/hybrid-manager/",
    moreUrl:
      "/edb-postgres-ai/1.5/hybrid-manager/release_notes/hm_1.5.0_rel_notes/",
  },
  {
    title: "WarehousePG 7.7",
    icon: IconNames.WHPG,
    description:
      "WarehousePG 7.7.0 adds staged scan, runtime filters and window top-N query optimizations, which are on by default and change query plans, plus TLS encryption for interconnect proxy traffic. It also includes the fix for CVE-2026-6460 and other security fixes.",
    url: "/warehousepg/latest/",
    moreUrl: "/warehousepg/latest/release_notes/7.7.0_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.46",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.46.0 adds a direct upgrade path from PGD 4 to PGD 6, support for Postgres 19 in tpaexec configure, and a command journal that records tpaexec invocations. Deploying to existing PGD 6 clusters can raise Postgres settings to the PGD 6 minimums and restart Postgres, and Debian 11 is now a legacy distribution.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/tpa_23.46.0_rel_notes/",
  },
  {
    title: "Lasso 5",
    icon: IconNames.TOOLS,
    description:
      "Lasso 5.0.3 is a major release that rewrites Lasso in Go as a single binary and lets it run inside Kubernetes clusters, including CloudNativePG and Hybrid Manager. It adds scheduled collection, file output for hosts that can't reach Systems Insights, and parallel collection. You can't upgrade from Lasso 4, so a new install is needed.",
    url: "/lasso/latest/",
    moreUrl: "/lasso/latest/release-notes/",
  },
  {
    title: "EDB Postgres® AI for CloudNativePG™ Global Cluster 2.2.1 and 1.2.3",
    icon: IconNames.MODULE,
    description:
      "The 2.2.1 release improves Raft consensus health reporting and the reliability of rolling updates and physical node joins. It also updates the default PGD image to PostgreSQL 18.7 and PGD 6.5.1. Both 2.2.1 and 1.2.3 add support for Kubernetes 1.37 and include security fixes.",
    url: "/postgres_distributed_for_kubernetes/latest/",
    moreUrl:
      "/postgres_distributed_for_kubernetes/latest/rel_notes/2_2_1_rel_notes/",
  },
  {
    title: "EDB Postgres® AI for CloudNativePG™ Cluster 1.31.0, 1.30.3, and 1.28.7",
    icon: IconNames.KUBERNETES_MONO,
    description:
      "EDB Postgres® AI for CloudNativePG™ Cluster 1.31.0 brings safer failover and switchover, native OpenTelemetry log export, improved declarative management of databases and roles, and in-place Pod resizing. 1.31.0, 1.30.3, and 1.28.7 include PostgreSQL 19 support.",
    url: "/postgres_for_kubernetes/latest/",
    moreUrl: "/postgres_for_kubernetes/latest/rel_notes/1_31_0_rel_notes/",
  },
  {
    title: "EDB .NET Connector 11.0.0.1",
    icon: IconNames.CONNECT,
    description:
      "EDB .NET Connector 11.0.0.1 merges with the community Npgsql 11.0 driver. It drops the net8.0 and net9.0 targets in favor of netstandard builds, removes the separate dependency injection package, and makes the Multiplexing keyword obsolete.",
    url: "/net_connector/latest/",
    moreUrl: "/net_connector/latest/release_notes/11.0.0.1_rel_notes/",
  },
  {
    title: "Analytics Accelerator 1.12",
    icon: IconNames.BIG_DATA,
    description:
      "Analytics Accelerator 1.12 adds native replication of Postgres tables to Delta Lake or Iceberg without PGD, INSERT support on PGAA tables, AWS Glue Data Catalog compatibility, and broader query pushdown, including over partitioned tables.",
    url: "/pgaa/latest/",
    moreUrl: "/pgaa/latest/release_notes/",
  },
  {
    title: "EDB Postgres® AI for CloudNativePG™ Cluster 1.30.2",
    icon: IconNames.KUBERNETES_MONO,
    description:
      "EDB Postgres® AI for CloudNativePG™ Cluster 1.30.2 makes PostgreSQL 18.7 the default image and ends support for PostgreSQL 14. The 1.30 line adds a primary Lease for safe primary election and a DatabaseRole resource for declarative role management.",
    url: "/postgres_for_kubernetes/latest/",
    moreUrl: "/postgres_for_kubernetes/latest/rel_notes/1_30_2_rel_notes/",
  },
  {
    title: "Hybrid Manager 2026.11",
    icon: IconNames.MODULE,
    description:
      "This Innovation Release of EDB Postgres® AI Hybrid Manager adds project-level resource quotas, control plane recovery, backup-failure alerts that cover AWS RDS, and a ClickHouse-backed metrics and alerting backend.",
    url: "/edb-postgres-ai/latest/hybrid-manager/",
    moreUrl:
      "/edb-postgres-ai/latest/hybrid-manager/release_notes/hm_2026.11.0_rel_notes/",
  },
  {
    title:
      "EDB Postgres Advanced Server 18.7 and EDB Postgres Extended Server 18.7",
    icon: IconNames.EDB_EPAS,
    description:
      "EDB Postgres Advanced Server and EDB Postgres Extended Server 18.7.0 merge community PostgreSQL 18.7 with its security fixes and fix incomplete initialization of the Transparent Data Encryption key used for temporary files. Matching minor releases are available for EPAS 14 to 17 and PGE 15 to 17.",
    url: "/epas/latest/",
    moreUrl: "/epas/latest/epas_rel_notes/epas18_7_rel_notes/",
  },
  {
    title: "LiveCompare 4.0",
    icon: IconNames.INTEGRATION,
    description:
      "LiveCompare 4.0.0 compares tables whose columns are in a different order on each connection, adds an Oracle thick mode for Oracle 11g and national character set columns, improves comparison performance, and fixes several issues that could hide or invent differences.",
    url: "/livecompare/latest/",
    moreUrl: "/livecompare/latest/rel_notes/livecompare_4.0.0_rel_notes/",
  },
  {
    title: "Hybrid Manager 1.4.5",
    icon: IconNames.MODULE,
    description:
      "Hybrid Manager 1.4.5 is a maintenance release of the 1.4 LTS with fixes for the platform, console and observability, plus migration support for Postgres large objects and for optionally carrying over roles, ownership, and privileges. The upcoming 1.5.0 LTS is expected to restart every Postgres cluster during the upgrade.",
    url: "/edb-postgres-ai/latest/hybrid-manager/",
    moreUrl:
      "/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.5_rel_notes/",
  },
  {
    title: "EDB Postgres® AI for ClickHouse® 26.8",
    icon: IconNames.IMPROVE,
    description:
      "EDB Postgres® AI for ClickHouse® 26.8 is the new LTS release. It updates the ClickHouse server from 26.3, adds Debian 13 packages, and updates the Kubernetes operator, MCP server, and pg_stat_ch.",
    url: "/supported-open-source/clickhouse/",
    moreUrl: "/supported-open-source/clickhouse/clickhouse/release_notes/",
  },
  {
    title: "AIDB 7.9",
    icon: IconNames.BRAIN_CIRCUIT,
    description:
      "AIDB 7.9 adds WarehousePG 7 support, external telemetry ingest through an OTLP/HTTP receiver, OAuth for the MCP server and OTLP receiver, reusable agent plugins, and new semantic knowledge base context, plugin, and query history features.",
    url: "/aidb/latest/",
    moreUrl: "/aidb/latest/release-notes/7/aidb_7.9.0_rel_notes/",
  },
  {
    title: "Hybrid Manager 1.4",
    icon: IconNames.MODULE,
    description:
      "The latest release of EDB Postgres® AI Hybrid Manager expands deployment flexibility with Microsoft AKS support, simplifies day-to-day operations with a new automations engine, and deepens AI capabilities across pipelines, migration, and the built-in chatbot.",
    url: "/edb-postgres-ai/latest/hybrid-manager/",
    moreUrl:
      "/edb-postgres-ai/latest/hybrid-manager/release_notes/hm_1.4_rel_notes/",
  },
  {
    title: "EDB Postgres® AI for ClickHouse® 26.3",
    icon: IconNames.IMPROVE,
    description:
      "EDB Postgres® AI for ClickHouse® is the open-source ClickHouse software binary, identical to the upstream release, repackaged as RPMs, container images, and a Kubernetes operator for enterprise Linux distributions, and supported by EDB.",
    url: "/supported-open-source/clickhouse/",
    moreUrl: "/supported-open-source/clickhouse/clickhouse/release_notes/",
  },
  {
    title: "Postgres Enterprise Manager 10.5.0",
    icon: IconNames.EDB_PEM,
    description:
      "PEM 10.5.0 includes an improved UX for assigning and creating profiles, enhancements to the new reporting capabilities, and improved alert evaluation performance.",
    url: "/pem/latest/",
    moreUrl: "/pem/latest/pem_rel_notes/pem_10.5.0_rel_notes/",
  },
  {
    title: "EDB Postgres® AI for CloudNativePG™ Cluster 1.29.0",
    icon: IconNames.MODULE,
    description:
      "EDB Postgres® AI for CloudNativePG™ Cluster 1.29.0 introduces PostgreSQL extensions in image catalogs, dynamic network access control via pod selectors, and shared ServiceAccount support.",
    url: "/postgres_for_kubernetes/latest/",
    moreUrl: "/postgres_for_kubernetes/latest/rel_notes/1_29_0_rel_notes/",
  },
  {
    title: "EDB Postgres® AI for CloudNativePG™ 2.0.0",
    icon: IconNames.KUBERNETES_MONO,
    description:
      "This release introduces support for EDB Postgres Distributed (PGD) 6 in Kubernetes, leveraging its integrated connection management and predefined commit scopes. Also adds support for upgrading from PGD 5 to PGD 6, default monitoring support and more.",
    url: "/postgres_distributed_for_kubernetes/latest/",
    moreUrl: "/postgres_distributed_for_kubernetes/latest/release_notes/",
  },
  {
    title: "Postgres Enterprise Manager 10.4.0",
    icon: IconNames.EDB_PEM,
    description:
      "PEM 10.4 brings new user-defined reports which can run on any monitored server or the PEM server, new options that enable more flexible installations, fully revised documentation for HA PEM deployments using new configuration options, support for SLES 15 SP7, a new REST API for profile management, and more.",
    url: "/pem/latest/",
    moreUrl: "/pem/latest/pem_rel_notes/pem_10.4.0_rel_notes/",
  },
  {
    title: "Analytics Accelerator 1.6 & 1.7",
    icon: IconNames.EDB_POSTGRES_AI_LOOP_BLACK,
    description:
      "1.6 added support for Spark RAPIDs plugins, native Azure support and more, then 1.7 built on this with support for Iceberg compaction maintenance, introduces granular memory management, PGD replication performance and enhanced storage authentication.",
    url: "/pgaa/latest/",
    moreUrl: "/pgaa/latest/release_notes/",
  },
  {
    title: "EDB Postgres® AI for CloudNativePG™ Global Cluster 1.2.0",
    icon: IconNames.MODULE,
    description:
      "PG4K-PGD 1.2.0 brings physical remote join discovery, PGD group cleanup phases, and support for EDB Postgres® AI for CloudNativePG™ Cluster operator 1.28.0.",
    url: "/postgres_distributed_for_kubernetes/latest/",
    moreUrl:
      "/postgres_distributed_for_kubernetes/latest/rel_notes/1_2_0_rel_notes/",
  },
  {
    title: "EDB Postgres® AI for CloudNativePG™ Cluster 1.28.0",
    icon: IconNames.MODULE,
    description:
      "EDB Postgres® AI for CloudNativePG™ Cluster 1.28.0 introduces comprehensive declarative management for Foreign Data Wrappers, promotes the quorum-based failover feature to stable status, and consolidates EDB container registries along with many fixes and enhancements.",
    url: "/postgres_for_kubernetes/latest/",
    moreUrl: "/postgres_for_kubernetes/latest/rel_notes/1_28_0_rel_notes/",
  },
  {
    title: "EDB Postgres Advanced Server 18.1.0",
    icon: IconNames.EDB_EPAS,
    description:
      "EDB Postgres Advanced Server 18.1.0 is now available, bringing all of the changes from PostgreSQL 18.1 along with enhanced security features and expanded Oracle database compatibility.",
    url: "/epas/latest/",
    moreUrl: "/epas/latest/epas_rel_notes/epas18_1_rel_notes/",
  },
  {
    title: "Hybrid Manager 1.3",
    icon: IconNames.MODULE,
    description:
      "The latest release of EDB Postgres® AI Hybrid Manager brings enhanced DR & resiliency, unified observability, platform stability & flexibility, data-sovereign AI for migration, expanded AI Factory performance, and secure AI model access.",
    url: "/edb-postgres-ai/latest/hybrid-manager/",
    moreUrl:
      "/edb-postgres-ai/latest/hybrid-manager/release_notes/hm_1.3_rel_notes/",
  },
  {
    title: "CloudNativePG Cluster 1.27.1",
    icon: IconNames.KUBERNETES,
    description:
      "EDB CloudNativePG Cluster 1.27.1 adopts the new format of container images and image catalog artifacts, updates the default PostgreSQL version to 18, and adds a CHECKPOINT step before PostgreSQL shutdowns.",
    url: "/postgres_for_kubernetes/latest/",
    moreUrl: "/postgres_for_kubernetes/latest/rel_notes/1_27_1_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.41",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.41 introduces security hardening for Patroni, enhances component upgrade flexibility, and adds support for minor version upgrades of EDB Postgres Distributed (PGD) v6 clusters (PGD-X and PGD-S), along with fixes and security enhancements.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/",
  },
  {
    title: "CloudNativePG Cluster 1.27.0",
    icon: IconNames.KUBERNETES,
    description:
      "EDB CloudNativePG Cluster 1.27.0 is now available, with dynamic loading of PostgreSQL extensions, logical decoding slot synchronization in HA clusters, and more.",
    url: "/postgres_for_kubernetes/latest/",
    moreUrl: "/postgres_for_kubernetes/latest/rel_notes/1.27.0_rel_notes/",
  },
  {
    title: "Postgres Enterprise Manager 10.2.0",
    icon: IconNames.EDB_PEM,
    description:
      "EDB Postgres Enterprise Manager 10.2.0 includes new alerts for failover events, support for FIPS-enabled environments, monitoring for PGD 6, and more.",
    url: "/pem/latest/",
    moreUrl: "/pem/latest/pem_rel_notes/pem_10.2.0_rel_notes/",
  },
  {
    title: "Hybrid Manager 1.2",
    icon: IconNames.MODULE,
    description:
      "Core to EDB Postgres® AI is Hybrid Manager, which orchestrates the Postgres databases, powerful Sovereign AI capabilities, and extensive analytics that make up EDB Postgres AI's future of data management, adding model deployment, monitoring, and observability. Hybrid Manager 1.2 is now available.",
    url: "/edb-postgres-ai/hybrid-manager/",
    moreUrl: "/edb-postgres-ai/hybrid-manager/release_notes/hm_1.2_rel_notes/",
  },
  {
    title: "EDB Postgres Distributed 6",
    icon: IconNames.HIGH_AVAILABILITY,
    description:
      "PGD 6 includes an embedded connection manager, an enhanced CLI that now handles node setup, and predefined commit scopes for easier configuration.",
    url: "/pgd/latest/",
    moreUrl: "/pgd/latest/rel_notes/pgd_6.0.1_rel_notes/",
  },
  {
    title: "EDB Postgres Enterprise Manager 10",
    icon: IconNames.EDB_PEM,
    description:
      "PEM 10 is a major release that includes a modernized user interface, support for HA cluster grouping and server tagging, redesigned dashboards for real-time metrics, the latest pgAdmin enhancements,  and advanced query analysis tools.",
    url: "/pem/latest/",
    moreUrl: "/pem/latest/pem_rel_notes/pem_10.0.0_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.38",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.38 adds PGD 6 and PEM 10.1 support, along with improvements around PgBouncer implementation.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/tpa_23.38.0_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.37",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.37 adds minor-version upgrades of Postgres in Patroni and EFM clusters and improved repmgr cluster upgrades.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/tpa_23.37.0_rel_notes/",
  },
  {
    title: "EDB Postgres Advanced Server updates",
    icon: IconNames.EDB_EPAS,
    description:
      "EDB Postgres Advanced Server 17.4 is now available, tracking the Postgres open source community's recent security fixes. EDB Postgres Extended 17.4 is also available",
    url: "/epas/latest/",
    moreUrl: "/epas/latest/epas_rel_notes/epas17_4_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.36",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.36 includes support Ubuntu 24.04 and SLES 15 SP6, enhanced support for EFM and simplifies repository setup to a single command.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/tpa_23.36.0_rel_notes/",
  },
  {
    title: "EDB Postgres AI Q4 Release News",
    icon: IconNames.SMALL_DASHBOARD,
    description:
      "EDB Postgres AI's Q4 announcements include AI Accelerator and previews of EDB's Software Deployment and Analytics Accelerator.",
    url: "/edb-postgres-ai/overview/latest-release-news/",
    moreUrl: "/edb-postgres-ai/overview/latest-release-news/",
  },
  {
    title: "EDB Postgres Advanced Server 17.2",
    icon: IconNames.EDB_EPAS,
    description:
      "EDB Postgres Advanced Server 17.2 is built on open-source PostgreSQL 17.2, which introduces myriad enhancements that enable databases to scale up and scale out in more efficient ways.",
    url: "/epas/latest/",
    moreUrl: "/epas/latest/epas_rel_notes/epas17_2_rel_notes/",
  },
  {
    title: "EDB CloudNativePG Global Cluster 1.0.1",
    icon: IconNames.KUBERNETES,
    description:
      "EDB CloudNativePG Global Cluster brings LDAP authentication configuration, tablespace configuration and more in this patch release.",
    url: "/postgres_distributed_for_kubernetes/latest/",
    moreUrl:
      "/postgres_distributed_for_kubernetes/latest/rel_notes/1_0_1_rel_notes/",
  },
  {
    title: "EDB Postgres Distributed 5.6",
    icon: IconNames.HIGH_AVAILABILITY,
    description:
      "PGD 5.6 brings improvements for observability, commit scopes, Postgres compliance, and a preview of a new optimized topology for Subscriber-only groups.",
    url: "/pgd/latest/",
    moreUrl: "/pgd/latest/rel_notes/pgd_5.6.0_rel_notes/",
  },
  {
    title: "LiveCompare 3.0",
    icon: IconNames.INTEGRATION,
    description:
      "LiveCompare 3.0 is now available with improved performance, easier to configure Oracle support, and enhanced documentation. ",
    url: "/livecompare/latest/",
    moreUrl: "/livecompare/latest/rel_notes/3.0.1_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.34",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.34 includes enhanced support for EFM, PEM and pgBouncer, and a new output plugin which improves readability of TPA progress.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/tpa_23.34_rel_notes/",
  },
  {
    title: "EDB Postgres Enterprise Manager 9.7",
    icon: IconNames.EDB_PEM,
    description:
      "PEM 9.7.0 includes the v12 REST API as well as other fixes and enhancements. We've added new documentation for upgrading EFM-based HA installations, and expanded the details on creating custom monitoring probes.",
    url: "/pem/latest/",
    moreUrl: "/pem/latest/pem_rel_notes/970_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.33",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.33 includes platform support for Debian 12, enables PGD 5.5 read-only proxies and adds the ability to deploy beacon agent for EDB Postgres AI into your deployed clusters.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/tpa_23.33_rel_notes/",
  },
  {
    title: "EDB Postgres Distributed 5.5",
    icon: IconNames.HIGH_AVAILABILITY,
    description:
      "PGD 5.5 brings improvements for connectivity and read scalability, along with MacOS support for the CLI and more.",
    url: "/pgd/latest/",
    moreUrl: "/pgd/latest/rel_notes/pgd_5.5.0_rel_notes/",
  },
  {
    title: "Trusted Postgres Architect 23.32",
    icon: IconNames.INSTANCES,
    description:
      "TPA 23.32 includes new supported platforms and extensions; docs expand the Tower/AAP topic to cover building a TPA execution environment.",
    url: "/tpa/latest/",
    moreUrl: "/tpa/latest/rel_notes/tpa_23.32_rel_notes/",
  },
  {
    title: "EDB Postgres Distributed for Kubernetes 1.0",
    icon: IconNames.KUBERNETES,
    description:
      "EDB Postgres Distributed for Kubernetes is an operator designed to manage PGD workloads on Kubernetes, with traffic routed by PGD Proxy.",
    url: "/postgres_distributed_for_kubernetes/latest/",
  },
  {
    title: "Advanced Server AWS AMI deployment",
    icon: IconNames.DATABASE,
    description:
      "EDB Postgres Advanced Server Amazon Machine Image (AMI) is a preconfigured template with EDB Postgres Advanced Server 15 installed on RHEL 8.",
    url: "/epas/15/planning/deployment_options/aws_epas/",
  },
  {
    title: "",
    icon: IconNames.DOTTED_BOX,
    description: "",
    url: "",
    moreUrl: "",
  },
];
