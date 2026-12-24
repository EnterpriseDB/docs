---
title: Hybrid Manager Innovation Release Notes
description: Release notes provides information on what is new in each release of Hybrid Manager.
product: EDB Postgres AI
version: 1.4.6 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/
lastModified: 2026-12-10T12:04:26-05:00
---

# Hybrid Manager Innovation Release Notes

> **Note: Release cadence update**
>
> HM now follows a dual release strategy: **LTS** and **Innovation Releases**. For details on this new model, see [Hybrid Manager dual release strategy](#hybrid-manager-dual-release-strategy).

The EDB Hybrid Manager (HM) documentation describes the latest version of HM, including minor releases and patches. The release notes provide information on what was new in each release. For new functionality introduced in a minor or patch release, the content also indicates the release that introduced the feature.

The HM operator is released independently of HM, with its own version numbers and release cadence. See the [operator release notes](https://www.enterprisedb.com/docs/hm-operator/latest/rel_notes/) for what changed in each operator release, and the [operator compatibility matrix](https://www.enterprisedb.com/docs/hm-operator/latest/compatibility_matrix/) for which operator version to run with your HM version.

| Version                                                                                                         | Release date     |
| --------------------------------------------------------------------------------------------------------------- | ---------------- |
| [1.4.6](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.6_rel_notes/) | 10 December 2026 |
| [1.4.5](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.5_rel_notes/) | 5 November 2026  |
| [1.4.4](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.4_rel_notes/) | 8 October 2026   |
| [1.4.3](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.3_rel_notes/) | 3 September 2026 |
| [1.4.2](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.2_rel_notes/) | 6 August 2026    |
| [1.4.1](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.1_rel_notes/) | 6 July 2026      |
| [1.4.0](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/hm_1.4.0_rel_notes/) | 24 June 2026     |

## Hybrid Manager dual release strategy

With Hybrid Manager (HM) 2025.11, we are adopting a new release strategy designed to deliver new capabilities and stability improvements to you faster and more predictably.

Notice that in addition to the traditional release scheme (with semantic versioning such as 1.3.0), we added a date-based release scheme (with version numbering such as 2025.11), which we are calling our Innovation Releases.
This change supports our commitment to continuous delivery and clearer release cadences:

- **Innovation releases (monthly):** These releases, such as 2025.11, are delivered monthly. They focus on continuous platform hardening, workflow improvements, stability, reliability and the introduction of smaller, iterative features. They’re great for customers and teams that want to be on the leading edge of development, and see where we’re taking the product.

- **Long-term support (LTS) releases (bi-annual):** These releases, such as 1.3.0, are delivered twice a year. They consolidate the contents of previous Innovation Releases into a stable foundation for deployments requiring an extended support commitment. These LTS releases are supported for 15 months from their release date, with monthly patch releases, such as 1.3.1, that include bug and security fixes.

For up-to-date platform compatibility of Hybrid Manager, please refer to our [Platform Compatibility page](https://www.enterprisedb.com/resources/platform-compatibility#hybrid%20management%20).

### Innovation Release release notes

These notes cover the Innovation Releases that culminated in the 1.4 LTS release of Hybrid Manager:

| Version                                                                                                                                          | Release date |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| [2026.5.1](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.5.1_rel_notes/)   | 2 June 2026  |
| [2026.5.0](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.5.0_rel_notes/)   | 19 May 2026  |
| [2026.4.1](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.4.1_rel_notes/)   | 23 Apr 2026  |
| [2026.3.0](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.3.0_rel_notes/)   | 12 Mar 2026  |
| [2026.2.0](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.02.0_rel_notes/)  | 12 Feb 2026  |
| [2026.1.0](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2026.01.0_rel_notes/)  | 15 Jan 2026  |
| [2025.12.0](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2025.12.0_rel_notes/) | 11 Dec 2025  |
| [2025.11.0](https://www.enterprisedb.com/docs/edb-postgres-ai/1.4/hybrid-manager/release_notes/contributing_ir_releases/hm_2025.11.0_rel_notes/) | 07 Nov 2025  |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
