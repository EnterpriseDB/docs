---
title: whpg-q3c
description: Index and query large astronomical catalogs in WarehousePG with the whpg-q3c extension, which uses the Q3C (Quad Tree Cube) spherical indexing scheme.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/
lastModified: 2026-12-15T16:36:59Z
---

# whpg-q3c

> **Note: Version availability**
>
> whpg-q3c is available starting with WarehousePG 7.3.0.

The whpg-q3c extension provides spherical indexing for large astronomical catalogs in WarehousePG (WHPG). It supports fast circular, elliptical, and polygonal searches on the sky, and fast cross-matches between catalogs, using the Q3C (Quad Tree Cube) scheme.

Q3C maps a cube inscribed in the sphere to a quad tree constructed on each face of the cube. The scheme converts two-dimensional sky coordinates into a single integer pixel identifier called an `ipix`, which `q3c` indexes with a standard btree index. Throughout the `q3c` functions, angles (right ascension, declination, and distances) are in degrees, proper motions are in milliarcseconds per year, and epochs are in years, for example, `2000.5`.

The WarehousePG whpg-q3c extension is equivalent to the [q3c extension](https://github.com/segasai/q3c) for PostgreSQL. The [release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/release_notes/) list the q3c version each release is based on. The source is in the [whpg-q3c repository](https://github.com/warehouse-pg/whpg-q3c). No WarehousePG or massively parallel processing (MPP)-specific considerations apply to the extension.

To get started with whpg-q3c, see:

- [Release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/release_notes/)
- [Installing and upgrading whpg-q3c](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/installing/)
- [Using whpg-q3c](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/using/)

* [Release notes](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/release_notes/): Release notes for the whpg-q3c extension for WarehousePG.
* [Installing and upgrading](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/installing/): Install, upgrade, and uninstall the whpg-q3c extension for WarehousePG.
* [Using](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/q3c/using/): Run cone searches, cross-match catalogs, and account for proper motion in WarehousePG with whpg-q3c.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
