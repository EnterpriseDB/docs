---
title: EDB Vector Plus 0.0.6 release notes
product: EDB Vector Plus
version: "0"
url: https://www.enterprisedb.com/docs/vector-plus/latest/release-notes/vectorplus_0.0.6_rel_notes/
lastModified: 2026-12-02T13:05:24+05:30
---

# EDB Vector Plus 0.0.6 release notes

Released: 30 Oct 2026

EDB Vector Plus 0.0.6 adds **SOAR spilling**, which raises recall per probe and lowers latency at a given recall.

This release adds packages for EL 10 and Debian 13. See [Supported versions and platforms](https://www.enterprisedb.com/docs/vector-plus/latest/overview/supported-platforms/).

There's no upgrade path from earlier versions. Drop and recreate the extension (see [Upgrading](https://www.enterprisedb.com/docs/vector-plus/latest/install/upgrading/)).

## Highlights

- **SOAR spilling:** at build, a row near a list boundary also stores its code in a second list, chosen with the [SOAR](https://arxiv.org/abs/2404.00774) objective so that the two copies fail for different queries. Only the 1-bit code is duplicated; both copies rerank from the row's single `f16` copy. Applies to every packed build with more than one list. See [Spilling](https://www.enterprisedb.com/docs/vector-plus/latest/overview/architecture/#spilling).
- **Per-backend buffer cache:** each backend remembers the buffers of pages it has read and re-pins them without probing the shared buffer-mapping hash. Backend cycles per query drop 10 to 18% on 1536-d cosine and 25 to 37% on 1024-d L2. Not used on PG12/13 or for temp indexes.
- **Vectorized lane scoring:** a frozen block's 32 lanes are scored in one branch-free pass that GCC vectorizes. Instructions per query fall 21 to 30%, cycles 7 to 8%, since the scan is memory-bound. Recall and buffers read are unchanged.
- **Cheaper per-query fixed cost:** Three changes cut the fixed cost of each query. The leaf-centroid tape walk stops once past the fan-out. The RaBitQ rotation's sign flips are computed once per process instead of per rotation. The `f16` to `float32` widening uses AVX-512F, F16C, or NEON kernels with runtime dispatch. None of them changes results.

## Upgrading

This release reads only index format version 2. Drop and recreate the extension, then recreate your `ivfplus` indexes (`CASCADE` drops them). Existing indexes fail with `ivfplus index has an incompatible on-disk version -- REINDEX` until rebuilt. See [Upgrading](https://www.enterprisedb.com/docs/vector-plus/latest/install/upgrading/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
