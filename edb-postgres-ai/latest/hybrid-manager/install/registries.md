---
title: Container registries
description: Reference material covering both sides of mirroring HM into your own registry, how registries in general behave, and what HM itself requires.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/registries/
lastModified: 2026-12-18T15:28:09-05:00
---

# Container registries

Quickstart and proof-of-concept installs of Hybrid Manager (HM) pull images directly from EDB's registry (`docker.enterprisedb.com/pgai-platform`). For production deployments, we recommend mirroring images to your own registry. For any environment with restricted or no internet egress to EDB's registry (air-gapped clusters, regulated ingestion pipelines, and so on), mirroring isn't just recommended, it's necessary.

This section is reference material, covering both sides of that relationship:

- **[Understanding your container registry](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/registries/registry_landscape/)**: how registries vary across the industry (naming, tooling, ingestion processes) and what those differences mean when you mirror HM into one.
- **[Container registry and artifact reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/registries/registry_artifact_reference/)**: what HM itself ships, the registry layout it requires, and the credentials and network access it needs. Use it for security, procurement, and onboarding review, and to confirm exactly what you're mirroring before you sync it to your registry.

* [Understanding your registry](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/registries/registry_landscape/): How container registries vary across the industry (naming, tooling, and ingestion processes) and what those differences mean when you mirror Hybrid Manager (HM) into your own registry.
* [Registry and artifact reference](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/registries/registry_artifact_reference/): Reference for the artifact types Hybrid Manager ships, where each one lives, the canonical image list, required registry layout, signing status, and network access requirements. Use it for security, procurement, and onboarding review before installation.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
