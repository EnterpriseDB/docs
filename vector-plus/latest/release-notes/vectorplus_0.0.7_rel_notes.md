---
title: EDB Vector Plus 0.0.7 release notes
product: EDB Vector Plus
version: "0"
url: https://www.enterprisedb.com/docs/vector-plus/latest/release-notes/vectorplus_0.0.7_rel_notes/
lastModified: 2026-12-02T13:05:24+05:30
---

# EDB Vector Plus 0.0.7 release notes

Released: 23 Nov 2026

EDB Vector Plus 0.0.7 simplifies the API by choosing `lists` and `probes` automatically. You can create an index without options and query it without a `SET`:

```sql
CREATE INDEX ON items USING ivfplus (embedding vector_cosine_ops);
SELECT id FROM items ORDER BY embedding <=> '[...]' LIMIT 10;
```

## Highlights

- **Automatic `lists` and `probes`:** An index built without `lists` is sized from the table: `ceil(sqrt(rows))` below 450,000 rows and `ceil(4 × rows / 1000)` (two-level) from there, clamped to 100–32768. The build reports the value in a `NOTICE`. With `ivfplus.probes` unset, each scan uses `ceil(0.83 × lists^0.58)`, which targets about 0.95 recall\@10. See [Tuning and sizing](https://www.enterprisedb.com/docs/vector-plus/latest/using/tuning/).
- **No 200-row limit:** Vector Plus reranks every candidate, so `LIMIT` values above 200 return full results and k = 100 queries keep their recall.
- **Better two-level assignment:** each row is placed among its six nearest coarse groups instead of two, so fewer probes reach the same recall.
- **CPU prefetch:** the scan prefetches the next code page and the rows it will rerank, for 17–29% fewer CPU cycles per query.

## Compatibility and upgrading

- **The SQL API is backward compatible.** Explicit `WITH (lists = N)` and `SET ivfplus.probes = N` behave as before; only the defaults moved.
- **Drop and recreate the extension.** There is still no `ALTER EXTENSION ... UPDATE` path. After installing the package, run `DROP EXTENSION edb_vectorplus CASCADE; CREATE EXTENSION edb_vectorplus;` and recreate your `ivfplus` indexes (`CASCADE` drops them). See [Upgrading](https://www.enterprisedb.com/docs/vector-plus/latest/install/upgrading/).
- **Index format version 3.** Indexes built by 0.0.6 or earlier can't be read and fail with `ivfplus index has an incompatible on-disk version -- REINDEX` until rebuilt.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
