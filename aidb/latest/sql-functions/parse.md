---
title: Data parsing
description: The parsing step extracts structured text from various formats (like HTML, PDF, and Microsoft Office files) using AI models, preparing it for downstream processing in the pipeline.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/sql-functions/parse/
lastModified: 2026-12-22T13:23:26+01:00
---

# Data parsing

EDB Postgres AI provides built-in functions to parse and extract text from various data formats, including HTML, PDF, and Microsoft Office files (Word, PowerPoint, Excel, and Visio). These functions handle the complexities of different formats and provide clean, structured text output that you can easily process in subsequent pipeline steps.

## Parse HTML

The `aidb.parse_html()` function extracts readable text from HTML strings, stripping away tags while preserving the logical structure of the content.

```sql
SELECT * FROM aidb.parse_html(
    html =>
        '<h1>Hello, world!</h1>
        <p>This is my first web page.</p>
        <p>
            It contains some <strong>bold text</strong>, some <em>italic test</em>, and a <a href="https://google.com" target="_blank">link</a>.
        </p>

        <img src="postgres_logo.png" alt="Postgres Logo Image">

        <ol>
            <li>List item</li>
            <li>List item</li>
            <li>List item</li>
        </ol>',
    options => '{"method": "StructuredPlaintext"}' -- Default
);

```

```output title="Output"
                        parse_html
-----------------------------------------------------------
 Hello, world!                                            +
                                                          +
 This is my first web page.                               +
                                                          +
 It contains some bold text, some italic test, and a link.+
                                                          +
 Postgres Logo Image                                      +
 List item                                                +
 List item                                                +
 List item                                                +

(1 row)
```

- The `method` determines how the HTML is parsed:

  - `StructuredPlaintext` (default) — Uses an algorithmic approach to extract raw text from HTML, ideal for simple data ingestion.

  - `StructuredMarkdown` — Converts HTML into Markdown-like text. This retains important syntactical context (like headers and lists), which can help LLMs better understand the documents's original hierarchy.

## Parse PDF

The `aidb.parse_pdf()` function extracts text from binary PDF data. Because PDFs are often structurally complex, this function offers robust error handling.

```sql
SELECT * FROM aidb.parse_pdf(
    bytes => decode('255044462d312e340a25b89a929d0a312030206f626a3c3c2f547970652f436174616c6f672f50616765732033203020523e3e0a656e646f626a0a322030206f626a3c3c2f50726f64756365722847656d426f782047656d426f782e50646620312e37202831372e302e33352e313034323b202e4e4554204672616d65776f726b29292f4372656174696f6e4461746528443a32303231313032383135313732312b303227303027293e3e0a656e646f626a0a332030206f626a3c3c2f547970652f50616765732f4b6964735b34203020525d2f436f756e7420312f4d65646961426f785b302030203539352e3332203834312e39325d3e3e0a656e646f626a0a342030206f626a3c3c2f547970652f506167652f506172656e742033203020522f5265736f75726365733c3c2f466f6e743c3c2f46302036203020523e3e3e3e2f436f6e74656e74732035203020523e3e0a656e646f626a0a352030206f626a3c3c2f4c656e6774682035393e3e73747265616d0a42540a2f46302031322054660a3120302030203120313030203730322e3733363636363720546d0a2848656c6c6f20576f726c642129546a0a45540a656e6473747265616d0a656e646f626a0a362030206f626a3c3c2f547970652f466f6e742f537562747970652f54797065312f42617365466f6e742f48656c7665746963612f4669727374436861722033322f4c61737443686172203131342f5769647468732037203020522f466f6e7444657363726970746f722038203020523e3e0a656e646f626a0a372030206f626a5b3237382032373820302030203020302030203020302030203020302030203020302030203020302030203020302030203020302030203020302030203020302030203020302030203020302030203020302030203732322030203020302030203020302030203020302030203020302030203020393434203020302030203020302030203020302030203020302030203535362035353620302030203020302030203020323232203020302035353620302030203333335d0a656e646f626a0a382030206f626a3c3c2f547970652f466f6e7444657363726970746f722f466c6167732033322f466f6e744e616d652f48656c7665746963612f466f6e7446616d696c792848656c766574696361292f466f6e74576569676874203530302f4974616c6963416e676c6520302f466f6e7442426f785b2d313636202d3232352031303030203933315d2f436170486569676874203731382f58486569676874203532332f417363656e74203731382f44657363656e74202d3230372f5374656d482037362f5374656d562038383e3e0a656e646f626a0a787265660a3020390a303030303030303030302036353533352066200a30303030303030303135203030303030206e200a30303030303030303539203030303030206e200a30303030303030313739203030303030206e200a30303030303030323537203030303030206e200a30303030303030333436203030303030206e200a30303030303030343531203030303030206e200a30303030303030353733203030303030206e200a30303030303030373733203030303030206e200a747261696c65720a3c3c2f526f6f742031203020522f49445b3c39333932413539463342453742383430383035443632373436453841344632393e3c39333932413539463342453742383430383035443632373436453841344632393e5d2f496e666f2032203020522f53697a6520393e3e0a7374617274787265660a3938380a2525454f460a', 'hex'),
    options => '{"method": "Structured", "allow_partial_parsing": true}' -- Default
);

```

```output title="Output"
 part_id |     text
---------+--------------
       0 | Hello World!+
         |
(1 row)
```

- The `method` determines how the PDF is parsed:

  - `Structured` method (default): Relies on the standard PDF specification to identify text blocks. Structural PDF parsing that relies on the PDF specification can struggle with PDFs that are not spec-compliant, especially if they include complex or proprietary encodings and different fonts.

  - `allow_partial_parsing`: A safety flag that tells the system whether to continue to parse PDFs when the parser encounters errors on one or more pages. Setting this to `true` (default) ensures you get as much data as possible from non-compliant or complex files.

  - Page mapping: The resulting `part_id` column maps directly to the specific page index from which the text was extracted, allowing you to maintain the original document reference in your AI pipeline.

## Parse documents (PDF and Microsoft Office)

The `aidb.parse_document()` function extracts text from binary document data without requiring you to specify the format. AIDB identifies the format from the file's contents, never from its name, and then parses the file. The function supports:

| Format               | Detected as | One part (`part_id`) is                                                                                                                                           |
| -------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PDF                  | `pdf`       | A page. The text is the same as `aidb.parse_pdf()` returns.                                                                                                       |
| Word (`.docx`)       | `docx`      | A top-level section. The document is converted to Markdown and split at each top-level (`#`) heading. A document with no top-level heading is one part.           |
| PowerPoint (`.pptx`) | `pptx`      | A visible slide. The text includes the speaker notes and slide comments. Hidden slides are skipped.                                                               |
| Excel (`.xlsx`)      | `xlsx`      | A visible sheet, written as `## <sheet name>` followed by a Markdown table. Hidden and empty sheets are skipped.                                                  |
| Visio (`.vsdx`)      | `vsdx`      | A page, written as `# <page name>`, then one line for each shape that has text or shape data, then one `A -> B` line for each connector. Empty pages are skipped. |

```sql
SELECT part_id, text
FROM aidb.parse_document(
    bytes => pg_read_binary_file('/path/to/quarterly-review.pptx')::BYTEA
);
```

The `part_id` column is the zero-based index of the part, and `text` is the text extracted from it.

Excel sheets are serialized so that chunks stay meaningful after `aidb.chunk_text()` splits the sheet text:

- The header row repeats after every 50 data rows.
- Empty rows are dropped.
- Dates are shown in ISO 8601.
- Formulas show their cached value.
- A merged cell holds its value in its top-left cell only.
- A sheet is cut at 10,000 rows and 256 columns, and AIDB logs a warning when it cuts a sheet.

Pass options as JSON or JSONB, or build them with [`aidb.document_parse_config()`](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/reference/#aidbdocument_parse_config):

```sql
SELECT * FROM aidb.parse_document(
    bytes   => (SELECT body FROM my_volume WHERE key = 'contract.docx'),
    options => aidb.document_parse_config(
        max_bytes => 20000000,
        pdf       => aidb.pdf_parse_config(allow_partial_parsing => false)
    )
);
```

Word, PowerPoint, Excel, and Visio files have no parsing options: AIDB returns the parts that parse and logs a warning for anything AIDB skips. For the `max_bytes` and `pdf` parameters, see [`aidb.document_parse_config()`](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/reference/#aidbdocument_parse_config).

AIDB rejects unsupported input with an error that names the detected type. The following are unsupported:

- Legacy binary Office files (`.doc`, `.xls`, `.ppt`, `.vsd`).
- Password-protected Office files.
- Plain zip files, and any other file type.

Convert legacy or protected files to `.docx`, `.pptx`, `.xlsx`, or `.vsdx`, or to PDF, before ingesting the files.

To parse documents in a pipeline, use the [`ParseDocument`](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/pipeline-steps/#parsedocument) step.

> **Tip**
>
> All of the binary parsing operations perform unnesting. This means they transform a single input (like a multi-page PDF, a presentation, or a workbook) into multiple rows of data, automatically generating a `part_id` to keep the segments in the correct order.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
