---
title: Limiting pipeline memory
description: Limit the memory that EDB Postgres AI Pipelines use for single inputs, batches, and step output with aidb.max_pipeline_record_memory and aidb.max_pipeline_batch_memory.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/memory-limits/
lastModified: 2026-12-22T13:23:26+01:00
---

# Limiting pipeline memory

Limit the memory that pipelines use with two server settings. `aidb.max_pipeline_record_memory` caps the largest single input that AIDB reads, and `aidb.max_pipeline_batch_memory` caps the total size of the source values in one batch. Lower the limits if pipelines that read large documents or files use too much memory. Raise them, or set them to `0`, if batches are too small to make good use of a model.

Both settings are in MB and accept unit suffixes, such as `'512MB'`. The default is an eighth of the host's RAM, or of the container's memory limit when that's lower, at most 2 GB. AIDB computes it when the extension loads. Only a superuser, or a role granted `SET` on the parameter, can change them. See [Limiting pipeline memory](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#limiting-pipeline-memory) for the parameter reference.

## Limiting the size of a single input

Set `aidb.max_pipeline_record_memory` to cap the largest single input that AIDB reads into memory. AIDB checks an input's size before it reads, decodes, or renders the input, and refuses an input that's over the limit. AIDB checks the following inputs:

- **Volume files**: Files that a pipeline reads, that [`aidb.read_volume_file()`](https://www.enterprisedb.com/docs/aidb/latest/external-data-sources/#reading-a-single-object) reads, or that retrieval from a volume source reads.
- **Source table values**: The `text` and `bytea` values and large objects that a Background mode pipeline or a manual run with [`aidb.run_pipeline()`](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/reference/#aidbrun_pipeline) reads. In Live mode, AIDB checks only large objects, because a `text` or `bytea` value is already in memory when the trigger passes it to AIDB. Postgres converts a source column of another type, such as `jsonb`, `json`, or `character(n)`, to text before AIDB can measure it, so Postgres builds the whole value in memory first. A value over the limit is still a record error, but a value whose text form is over about 1 GB fails the whole batch.
- **Images**: Images that a model decodes in the Postgres process, for the following models: `llamacpp_ocr`, used by [`aidb.perform_ocr()`](https://www.enterprisedb.com/docs/aidb/latest/reference/functions/#aidbperform_ocr) and the `PerformOcr` step, and `clip_local`, used by [`aidb.encode_image()`](https://www.enterprisedb.com/docs/aidb/latest/reference/models/#aidbencode_image), `KnowledgeBase` steps, and retrieval over images. AIDB checks the decoded size, about width × height × 4 bytes, not the size of the file. Models that send the image to a service, such as NIM models, aren't checked.
- **PDF pages**: Pages that `aidb.pdf_to_image()` and the `PdfToImage` step render. AIDB checks each page's size at the configured `dpi`, about width × height × 4 bytes, before it renders the page. Rendering a page uses more memory than the checked size: about three times the page's size at its peak.

In a pipeline, an input over the limit is a `RecordPermanent` record error in the pipeline's [error log](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/error-log/). The pipeline processes the other records. In a direct function call, it's an `ERROR`. If one page of a PDF is over the limit, the whole PDF fails, and AIDB outputs no page of it. The message names the input, its size, and the limit, and says how to bring the input under the limit:

```
ERROR:  volume object 'big.txt' is 2 MB (2097152 bytes), over the aidb.max_pipeline_record_memory limit of 1 MB (1048576 bytes). Raise aidb.max_pipeline_record_memory (a superuser setting; 0 removes the limit), or split or remove the file.
```

### Processing a refused input

To process a refused input:

1. Bring the input under the limit, or ask a superuser to raise the limit. To bring the input under the limit, do one of the following:

   - Split or remove the file.
   - Shrink or split the table value.
   - Downscale the image.
   - Lower the `dpi` option, or split the PDF.

   To raise the limit, see [Setting the limits](#setting-the-limits).

2. Retry the records with [`aidb.requeue_pipeline_errors()`](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/orchestration/error-log/#requeuing-failed-records). If the pipeline isn't in Background mode, then run it with `aidb.run_pipeline()`. Raising the limit alone doesn't make a pipeline read the input again.

## Limiting the memory of a batch

Set `aidb.max_pipeline_batch_memory` to cap the total size of the source values that one pipeline batch holds in memory. This limit applies in addition to the number of records that the pipeline's `batch_size` allows. It applies to Background mode pipelines and to manual runs with `aidb.run_pipeline()`.

When AIDB fills a batch, it adds records until the total size reaches the limit, and it leaves out the record that crosses the limit. The records it leaves out keep their place in the backlog, and a later batch reads them. A batch always takes its first record, so a record larger than this limit, but within `aidb.max_pipeline_record_memory`, is read in a batch of its own. With large values, a pipeline runs more batches.

AIDB knows the size of each value before it reads it:

- For table sources, it uses `octet_length()` of `text` and `bytea` values and the size of each large object. A `bytes` source column whose type isn't `bytea` isn't sized, and its values don't count toward the limit.
- For volume sources, it uses the file sizes in the volume listing.

### Limiting step output

The limit also applies to what the steps produce. A step whose output can be much larger than its input, such as `PdfToImage`, `ParsePdf`, `ParseDocument`, `ParseHtml`, `PerformOcr`, or `ChunkText`, processes one record at a time. It passes its output to the next step whenever the output reaches this limit or `batch_size` items. AIDB checks the size after each record, so the output can go over the limit by the output of one record. For example, with a limit of 512 MB, a `PdfToImage` step that holds 500 MB of pages and then renders a PDF with 300 MB of pages holds 800 MB before it passes them on. In a pipeline with several of these steps, each step can hold up to the limit plus the output of one record at the same time. The `KnowledgeBase` and `SummarizeText` steps get their whole input at once, because they send it to the model in batches.

Live mode pipelines read one record at a time, so the limit on source values doesn't apply to them. The limit on step output does.

A single record whose output is very large, such as a PDF with thousands of pages, is still held in memory whole.

## Setting the limits

Set the limits for Background mode pipelines with `ALTER SYSTEM` or `postgresql.conf`, then reload the configuration. A session-level `SET` doesn't reach the background worker. It applies only to that session's manual runs and to the Live mode pipelines that its writes trigger. The background worker applies a new value from its next batch.

```sql
ALTER SYSTEM SET aidb.max_pipeline_record_memory = '4GB';
ALTER SYSTEM SET aidb.max_pipeline_batch_memory = '512MB';
SELECT pg_reload_conf();
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
