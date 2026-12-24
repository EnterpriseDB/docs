---
title: System specifications
description: Detailed configuration and hardware specifications for the Sovereign Data and Agent Factory system.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/system/specs/
lastModified: 2026-12-18T15:37:45-05:00
---

# System specifications

The Sovereign Data and Agent Factory system ships as a single validated configuration, preassembled and lifecycle-managed with full software and hardware support. GPUs are an optional add-on for compute nodes that need to serve AI models locally — there's no separate AI-only tier to order.

## Default configuration

| Node type    | Form factor | Count |
| ------------ | ----------- | ----- |
| Admin node   | 1U server   | 1     |
| Control node | 2U server   | 3     |
| Compute node | 2U server   | 3     |

The system deploys across three failure domains for resilience. You can also run all nodes in a single rack if your environment doesn't support multiple racks.

---

## Admin node

The admin node provides the IT tooling and system maintenance interface for your installation. We recommend the same base server for admin and coordinator nodes, to simplify configuration and reuse.

| Category             | Description                                         |
| -------------------- | --------------------------------------------------- |
| Form factor          | 1U server                                           |
| Processors           | 12-core CPU                                         |
| System memory        | 128 GB RAM                                          |
| Network interfaces   | 2 x 25 Gbps NICs (plus management)                  |
| Default NVMe storage | 2 x 3.2 TB                                          |
| Storage expansion    | Optional: customize storage or add external storage |

---

## Control nodes

Control nodes run Hybrid Manager, the console, and the Red Hat OpenShift controllers. Use at least one control node per failure domain — three by default — and we recommend the same base server for control, compute, and segment nodes, to simplify configuration and reuse.

| Category             | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| Form factor          | 2U server                                                                    |
| Processors           | 2 x 24-core CPUs (2.5 GHz, 288 MB L3 cache)                                  |
| System memory        | 256 GB RAM                                                                   |
| Network interfaces   | 2 x 400 Gbps NICs (plus management)                                          |
| Default NVMe storage | 2 x 960 GB, 2 x 6.4 TB (reduced from the compute node default to lower cost) |
| Storage expansion    | Optional: customize storage or add external storage                          |

---

## Compute nodes

Compute nodes run transactional and analytics workloads, with optional GPUs for local AI inference. Use at least three compute nodes, spread across your failure domains.

| Category             | Description                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| Form factor          | 2U server (same base model as control nodes)                                                              |
| Processors           | 2 x 24-core CPUs (2.5 GHz, 288 MB L3 cache)                                                               |
| System memory        | 1 TB RAM                                                                                                  |
| Network interfaces   | 2 x 400 Gbps NICs (plus management)                                                                       |
| Default NVMe storage | 2 x 960 GB, 4 x 6.4 TB                                                                                    |
| Storage expansion    | Optional: customize storage or add external storage                                                       |
| GPUs (optional)      | 2 x NVIDIA RTX6000 Pro Server Edition — high-performance GPUs for local model acceleration and embeddings |

When you add GPUs to a compute node, it also runs NVIDIA AI Enterprise software for optimized runtime performance and support, together with EDB Postgres® AI — a unified control plane and database engine for vector search, pipeline management, and sovereign inference.

> **Note**
>
> On-premises model serving through KServe is paused in Hybrid Manager 2026.10.1 and later. See [AI Factory](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/ai-factory/) for the current status.

---

## External storage

Add external storage as needed:

- **Object storage** — Recommended. Bundle it with your hardware vendor, or use NooBaa.
- **Block storage** — Optional, add as needed.

## Hardware vendors

The configuration above isn't tied to a single hardware vendor — any supported server vendor can fulfil it. Contact your EDB representative for the currently validated hardware partners.

---

## See also

- [Concepts and architecture](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/system/concepts/)
- [What to expect during setup](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/system/what-to-expect/)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
