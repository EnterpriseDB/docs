---
title: Concepts and architecture
description: Key architecture concepts and components that make up the Sovereign Data and Agent Factory system.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/system/concepts/
lastModified: 2026-12-18T15:37:45-05:00
---

# Concepts and architecture

Sovereign Data and Agent Factory combines physical infrastructure, orchestration software, and lifecycle automation into a single system, preassembled and installed in your data center.

Understanding the system architecture and core roles helps clarify how Postgres workloads and AI pipelines are deployed, managed, and scaled.

As a prerequisite, see configuration details in [System specifications](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/system/specs/).

## Node types and roles

The system includes several node roles, each with distinct responsibilities and configurations.

### Administration node

The administration node provides additional software packages, licensing, and support tooling for your Sovereign Data and Agent Factory. You need one administration node per installation.

### Hybrid Manager nodes

Three Hybrid Manager nodes form a high-availability control plane. They manage Kubernetes scheduling, cluster lifecycle, observability, and API services.

Functions include:

- Managing database cluster deployments
- Monitoring 200+ metrics from Postgres, OS, and GPU workloads
- Coordinating updates and patches
- Serving configuration UIs and APIs

These nodes aren't used for running data workloads.

### Compute nodes

Compute nodes are used to run Postgres databases, analytics pipelines, or vector workloads. These nodes support:

- EDB Postgres Advanced Server or Extended Server
- EDB Postgres® AI Distributed (optional)
- Lakehouse formats, such as Apache Iceberg®
- Python-based embedding or transformation pipelines

### GPUs for AI (optional)

Add GPUs to a compute node when you need large-scale model inference and agentic execution. The default configuration adds 2 NVIDIA RTX6000 Pro Server Edition GPUs per node, integrated with KServe to provide on-premises model serving and inference routing.

> **Note**
>
> On-premises model serving through KServe and GPU scheduling for Hybrid Manager-hosted Inference Services are paused in Hybrid Manager 2026.10.1 and later. See [AI Factory](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/ai-factory/) for the current status.

## Orchestration and lifecycle

The system runs a preinstalled Kubernetes cluster managed by Hybrid Manager. You don't directly access Kubernetes. Instead, Hybrid Manager provides a web-based interface to:

- Deploy Postgres clusters with high availability
- Install and monitor vector pipelines or AI workflows
- Scale workloads to additional nodes
- Monitor performance and resource usage

EDB provides lifecycle services for both software and hardware:

- Major and minor version upgrades
- Security patches
- Hardware firmware and BIOS updates
- Automated cluster rebalancing and restart handling

## What is "sovereign"?

Sovereign in this context means:

- All data and models reside in your physical environment
- No external cloud dependencies or data sharing
- You own the hardware and control network access
- Fully audit-ready, isolated environment for regulated industries

Sovereign Data and Agent Factory is suitable for:

- Government or national data infrastructure
- Financial services subject to local data regulations
- Enterprises with strict cloud restrictions or sensitive IP

## Supported workload patterns

The default configuration supports a range of use cases. Workloads that need GPUs require you to add GPUs to your compute nodes:

| Workload                             | Description                                                        | Needs GPUs |
| ------------------------------------ | ------------------------------------------------------------------ | ---------- |
| High availability Postgres           | Run 3-node HA clusters                                             | No         |
| Embeddings                           | Convert internal data into vector form                             | Yes        |
| Retrieval-augmented generation (RAG) | Combine Postgres + LLMs                                            | Yes        |
| Inference                            | Serve models locally using GPUs (paused in HM 2026.10.1 and later) | Yes        |
| Agentic workflows                    | Build AI agents that act autonomously                              | Yes        |

For configuration details, see [System specifications](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/system/specs/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
