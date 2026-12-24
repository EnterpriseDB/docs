---
title: Compatibility matrix
description: Supported combinations of Hybrid Manager operator versions and Hybrid Manager versions.
product: Hybrid Manager operator
version: "2"
url: https://www.enterprisedb.com/docs/hm-operator/latest/compatibility_matrix/
lastModified: 2026-12-11T21:13:24+05:30
---

# Compatibility matrix

From version 2.0.0, the Hybrid Manager (HM) operator is released independently of HM, with its own versioning lifecycle. Its version numbers don't mirror those of HM.

A single `2.x` operator supports a range of HM versions, across both the long-term support (LTS) and innovation release (IR) lines.

The following matrix gives the minimum operator version each HM version needs.

| HM versions                     | Minimum operator version | Notes                                               |
| ------------------------------- | ------------------------ | --------------------------------------------------- |
| 1.5.0 (LTS)                     | 2.4.0                    | Use with `edbctl` 1.12 or later.                    |
| 1.4.6 (LTS), 2026.11 (IR)       | 2.3.0                    | Use with `edbctl` 1.11 or later.                    |
| 2026.9, 2026.10 (IR)            | 2.2.0                    | Required for the `pgd` scenario.                    |
| 1.4.4, 1.4.5 (LTS)              | 2.2.0                    | Released with operator 2.2.0.                       |
| 1.4.2, 1.4.3 (LTS), 2026.8 (IR) | 2.1.0                    | Required for the `marketplace` scenario.            |
| 1.4.0, 1.4.1 (LTS), 2026.7 (IR) | 2.0.0                    | First release with independent operator versioning. |

> **Note: Scenarios and required operators**
>
> Up to operator 2.2.0, some scenarios are recognized only from a given operator version onward. Bring the operator to that version before you add the scenario to `spec.scenarios`.
>
> - **From operator 2.3.0, a new scenario doesn't need a new operator.** The operator takes the names `spec.scenarios` accepts from the HM version in `spec.version`, so a scenario that a later HM version adds works on operator 2.3.0 or later.
>
> - **`pgd` requires operator 2.2.0 or later.** HM 2026.9 moves the components that manage distributed high-availability (DHA) clusters, built on EDB Postgres® AI Distributed, out of `core` and into a `pgd` scenario. Operator 2.1.0 doesn't recognize the value, so upgrade the operator to 2.2.0 or later, then add `pgd` to `spec.scenarios`, and only then bump `spec.version` — the order is important, otherwise those components are removed along with the data the clusters hold.
>
> - **`marketplace` requires operator 2.1.0 or later.** HM 1.4.2 and 2026.8 add a `marketplace` scenario, covering kapp-controller and the OSS Library apps it deploys. Operator 2.0.0 doesn't recognize the value and silently drops it from your manifest rather than reporting an error, so bring the operator to 2.1.0 or later before you add the scenario, and read the resource back to confirm it persisted.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
