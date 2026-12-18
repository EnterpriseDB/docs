---
title: whpg-q3c release notes
description: Release notes for the whpg-q3c extension for WarehousePG.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/release_notes/
lastModified: 2026-12-14T08:58:20Z
---

# whpg-q3c release notes

The whpg-q3c documentation describes the latest version, including minor releases and patches. These release notes cover what's new in each release.

## 2.0.6

Release date: December 5, 2026

Based on [q3c](https://github.com/segasai/q3c) 2.0.6. This release fixes query correctness and memory-safety bugs, and makes ppc64le results match x86\_64.

### Bug fixes

- Fixed ppc64le returning different results from x86\_64 for a row that lies exactly on a region boundary. Both architectures now return the same results. On ppc64le, you must rebuild your q3c indexes after you upgrade.
- Fixed cone searches and joins with a radius just below 35 degrees. In some areas of the sky, such queries could miss objects or crash the server.
- Fixed ellipse joins that could miss part of the sky, and large ellipses that produced incorrect results on some cube faces.
- Fixed several memory-safety issues in large-radius and polygon queries that could crash the server. Polygons that touch more than three cube faces now report that they're too large.
- Fixed polygon queries returning wrong results when the polygon changed from row to row.
- Fixed the planner's row estimates for queries where the radius is a parameter or a column.
- Fixed `q3c_sindist_pm()` and `q3c_dist_pm()` mishandling a `NULL` `cosdec_flag` value.
- Changed the handling of invalid input. Positions or radii that are `NaN` or `Infinity` on the query side now match no rows instead of raising an error, and polygons with `NaN` or `Infinity` vertices now raise a clear error.

### Upgrade considerations

No SQL objects changed between 2.0.3 and 2.0.6. See [Upgrading whpg-q3c](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/installing/#upgrading-whpg-q3c). On ppc64le, you must rebuild all q3c indexes after you upgrade.

## 2.0.3

Release date: September 28, 2026

Based on [q3c](https://github.com/segasai/q3c) 2.0.3, a bug fix release that addresses potential server crashes. For earlier upstream changes, see the [q3c repository](https://github.com/segasai/q3c).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
