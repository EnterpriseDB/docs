---
title: Limitations
product: Mongo Foreign Data Wrapper
version: "5"
url: https://www.enterprisedb.com/docs/mongo_data_adapter/latest/10_limitations/
lastModified: 2026-12-02T11:55:52+05:30
---

# Limitations

<div id="limitations" class="registered_link"></div>

The following limitations apply to MongoDB Foreign Data Wrapper:

- If the BSON document key contains uppercase letters or occurs in a nested document, MongoDB Foreign Data Wrapper requires the corresponding column names to be declared in double quotes.
- PostgreSQL limits column names to 63 characters by default. You can increase the `NAMEDATALEN` constant in `src/include/pg_config_manual.h`, compile, and reinstall when column names exceed 63 characters.
- MongoDB Foreign Data Wrapper returns an error on BSON field that isn't listed in the known types (for example, byte, arrays). It returns this error: `Cannot convert BSON type to column type`.
- Column names with a dollar sign (`$`) at the start or immediately following a dot, for example, `$field` or `nested.$field`, aren't supported. However, `$` is permitted in other positions, such as `field$name`.
- When aggregate functions such as `SUM` and `AVG` over `SMALLINT`, `INTEGER`, or `BIGINT` columns are pushed down to MongoDB, the `NaN` and `Infinity` validation that applies during normal row fetches doesn't apply to the aggregate result. PostgreSQL computes these aggregates as `NUMERIC`, which can hold `NaN` and `Infinity`. If the underlying MongoDB documents contain a `NaN` or `Infinity` value in that field, the aggregate can silently return `NaN` or `Infinity` instead of raising an error, even though selecting the column directly raises an error for the same data. To compute the aggregate locally in PostgreSQL, which applies the same validation as a normal row fetch, set `mongo_fdw.enable_aggregate_pushdown` to `false`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
