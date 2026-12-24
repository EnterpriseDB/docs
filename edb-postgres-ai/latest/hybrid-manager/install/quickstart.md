---
title: Hybrid Manager installer console quickstart
description: The fastest supported path to a running Hybrid Manager, using the installer console.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/quickstart/
lastModified: 2026-12-18T15:31:22-05:00
---

# Hybrid Manager installer console quickstart

## Overview

The quickstart is the shortest _supported_ path to a working Hybrid Manager (HM) console, using the installer console. It's deliberately opinionated. It assumes an internet-connected cluster, a public load-balancer endpoint, and a single dedicated Kubernetes cluster. It takes the most direct cloud-native option at each step.

For architecture planning, detailed requirements, and production hardening, use the [step-by-step installation documentation](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/). Each quickstart phase links to the page that explains it in depth.

### Audience

Engineers who want a running HM on a single dedicated cluster quickly, for a proof of concept, an evaluation, or a repeatable lab environment. Be comfortable running cloud CLI, `kubectl`, `helm`, and `edbctl` commands from a workstation.

### What you build

A dedicated Kubernetes cluster that runs the HM control plane on labeled nodes and uses object storage. A single cloud load balancer fronts it, and a Domain Name System (DNS) record points at the load balancer. You reach the HM console over HTTPS.

### Requirements checklist

Confirm each requirement before you begin:

- [ ] **Admin account** — A cloud account with rights to create the Kubernetes cluster, Identity and Access Management (IAM) roles, and object-storage buckets.
- [ ] **Internet access** — Outbound access to your cloud and the EDB endpoints. You also need a public load-balancer endpoint for the HM console. Authentication and Transport Layer Security (TLS) encryption protect it by default.
- [ ] **EDB token** — An EDB subscription token from your [EDB account profile](https://www.enterprisedb.com/accounts/profile).
- [ ] **DNS zone** — A DNS zone you control for the HM host names, so you can create a record for the console.

For the full requirements and rationale, see [Gathering your system requirements](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/).

> **Note**
>
> Authentication and TLS encryption protect the endpoints that the quickstart exposes to the internet. Restricting HM to a private endpoint is a supported later step, not a prerequisite.

## Platform quickstarts

- **[Hybrid Manager on Amazon Web Services (AWS)](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/quickstart/aws/)** — Amazon Elastic Kubernetes Service (EKS), using the installer console.

* [AWS (EKS)](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/quickstart/aws/): Deploy Hybrid Manager on Amazon Elastic Kubernetes Service (EKS) with the installer console, from an empty Amazon Web Services (AWS) account to a reachable HM console.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
