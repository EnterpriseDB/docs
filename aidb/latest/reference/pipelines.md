---
title: Pipelines reference
description: API reference for AIDB pipeline types, views, CRUD functions, step config helpers, and vector index config helpers.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/reference/pipelines/
lastModified: 2026-12-22T13:23:26+01:00
---

# Pipelines reference

The full pipeline API reference lives alongside the pipeline documentation. See [Pipelines API reference](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/reference/).

| Category                     | Items                                                                                                                                                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types and enums              | `aidb.PipelineAutoProcessingMode`, `aidb.PipelineDataFormat`, `aidb.PipelineSourceType`, `aidb.PipelineDestinationType`, `aidb.PipelineStepOperation`, `aidb.PipelineStatus`, `aidb.DistanceOperator`                                                   |
| Domains                      | `aidb.pipeline_name_50`, `aidb.background_sync_interval`                                                                                                                                                                                                |
| Views                        | `aidb.pipelines`, `aidb.pipeline_metrics`                                                                                                                                                                                                               |
| Functions                    | `aidb.create_pipeline`, `aidb.update_pipeline`, `aidb.delete_pipeline`, `aidb.run_pipeline`, `aidb.get_pipeline_metrics`                                                                                                                                |
| Pipeline step config helpers | `aidb.chunk_text_config`, `aidb.summarize_text_config`, `aidb.ocr_config`, `aidb.html_parse_config`, `aidb.pdf_parse_config`, `aidb.document_parse_config`, `aidb.knowledge_base_config`, `aidb.knowledge_base_config_from_kb`, `aidb.inference_config` |
| Vector index config helpers  | `aidb.vector_index_hnsw_config`, `aidb.vector_index_ivfflat_config`, `aidb.vector_index_ivfplus_config`, `aidb.vector_index_hsphere_optimized_config`, `aidb.vector_index_disabled_config`                                                              |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
