---
title: Text chunking
description: The chunking step divides long text into smaller segments based on configurable parameters, optimizing it for processing by LLMs and embedding in knowledge bases.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/sql-functions/chunk-text/
lastModified: 2026-12-22T13:23:26+01:00
---

# Text chunking

Use the `aidb.chunk_text()` function to intelligently divide long strings into smaller, semantically coherent segments. This process is essential for staying within the context window limits of Large Language Models (LLMs) and optimizing vector storage.

```sql
SELECT * FROM aidb.chunk_text(
    input => 'This is a significantly longer text example that might require splitting into smaller chunks. The purpose of this function is to partition text data into segments of a specified maximum length, for example, this sentence 145 is characters. This enables processing or storage of data in manageable parts.',
    options => '{"desired_length": 120, "max_length": 150}'
);

```

```output title="Output"
 part_id |                                                                       chunk
---------+---------------------------------------------------------------------------------------------------------------------------------------------------
       0 | This is a significantly longer text example that might require splitting into smaller chunks.
       1 | The purpose of this function is to partition text data into segments of a specified maximum length, for example, this sentence 145 is characters.
       2 | This enables processing or storage of data in manageable parts.
(3 rows)
```

## Configuration options

- `desired_length` (required): The target size for each segment. The splitter attempts to reach this size, while preserving semantic boundaries. If `max_length` is omitted, this becomes a strict upper limit.

- `max_length` (optional): The upper bound for chunk size. If specified, the function tries to generate chunks close to `desired_length` but can extend up to `max_length` to preserve larger semantic units, such as full sentences or paragraphs. Chunks exceed `desired_length` only when it's necessary to avoid cutting across meaningful boundaries. The unit depends on the `strategy` used.

  - Specifying `desired_length = max_length` results in fixed-size chunks (for example, when filling a context window exactly for embeddings).

  - Use a larger `max_length` if you want to stay within a soft limit but allow some flexibility to preserve higher semantic units, common in RAG, summarization, or Q\&A applications.

- `overlap_length` (optional): The amount of content to overlap between consecutive chunks. This helps preserve context across chunk boundaries by duplicating a portion of the content from the end of one chunk to the beginning of the next chunk. Defaults to 0 (no overlap). The unit depends on the `strategy` used.

- `strategy` (optional): The chunking strategy to use. Can be either `"chars"` (default) for character-based chunking that splits strictly by character count, or `"words"` for word-based chunking that preserves word boundaries. This determines the unit for `desired_length`, `max_length`, and `overlap_length`: characters for `"chars"`, words for `"words"`.

- `delimiters` (optional): A list of strings at which AIDB can split the text, such as `ARRAY['。', '、']`. Each delimiter stays with the text before it. When you set `delimiters`, your list replaces the built-in delimiters, and it applies to text in any language. An empty list (`'{}'` in SQL, `[]` in JSON) turns delimiter handling off. When you don't set it, AIDB picks built-in delimiters for Japanese text. See [Chunking Japanese text and using custom delimiters](#chunking-japanese-text-and-using-custom-delimiters).

- `normalize_whitespace` (optional): Whether to tidy whitespace and line breaks in the chunks. Defaults to `true`. It applies only when AIDB splits at delimiters. See [Whitespace handling](#whitespace-handling).

### Algorithm summary

- Text is split using a hierarchy of semantic boundaries: characters, graphemes, words, sentences, and increasingly long newline sequences (for example, paragraphs).

- The splitter attempts to form the largest semantically valid chunk that fits within the specified size range.

- Chunks may be returned that are shorter than `desired_length` if adding the next semantic unit would exceed `max_length`.

- For Japanese text, or when you set `delimiters`, the splitter breaks at delimiters instead. See [Chunking Japanese text and using custom delimiters](#chunking-japanese-text-and-using-custom-delimiters).

> **Tip**
>
> This operation transforms the shape of the data, automatically unnesting collections by introducing a `part_id` column. See [Data processing](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/data-processing/) for more details on how pipelines handle multi-part output.

## Chunking Japanese text and using custom delimiters

The default splitter looks for Western sentence and paragraph boundaries, so it can cut Japanese text in the middle of a sentence. To keep sentences intact, AIDB splits Japanese text at Japanese punctuation, and you can supply your own delimiters for any other text.

### Japanese text

You don't need to set anything for Japanese text. When you don't set `delimiters`, AIDB checks each input string and uses the built-in delimiters if the string looks like Japanese. A string looks like Japanese if both of these are true:

- It contains `。`, `、`, or an ideographic space (U+3000).
- At least half of its non-whitespace characters are kanji, kana, or CJK punctuation.

Chinese text that meets the same two conditions is chunked the same way. Text that doesn't meet them, including Japanese written with only half-width punctuation, uses the default splitter.

```sql
SELECT * FROM aidb.chunk_text(
    '吾輩は猫である。名前はまだ無い。どこで生れたかとんと見当がつかぬ、何でも薄暗いじめじめした所で泣いていた。',
    aidb.chunk_text_config(desired_length => 20)
);

```

```output title="Output"
 part_id |                  chunk
---------+------------------------------------------
       0 | 吾輩は猫である。名前はまだ無い。
       1 | どこで生れたかとんと見当がつかぬ、
       2 | 何でも薄暗いじめじめした所で泣いていた。
(3 rows)
```

The built-in delimiters, from the strongest boundary to the weakest, are:

| Boundary        | Delimiters                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Paragraph break | Two or more line breaks, a line break followed by indentation, or tabs. See [Whitespace handling](#whitespace-handling). |
| Sentence end    | `。` `！` `？`                                                                                                              |
| Comma           | `、` `，` `,`                                                                                                              |
| Space           | The ideographic space (U+3000) and the half-width space                                                                  |

A chunk ends at the strongest boundary that fits. To reach a stronger boundary, a chunk can run up to a quarter past `desired_length`, but never past `max_length`. If you don't set `max_length`, it's the same as `desired_length`, so a chunk never goes past `desired_length`.

AIDB also avoids cutting in places that would separate text that belongs together, when there's another place to cut:

- Inside quotes and brackets. A closing quote or bracket such as `」` or `）` stays with the sentence it closes.
- After a connective that opens the next sentence, such as `また、` or `しかし、`.
- After a chapter or item label such as `第一章` or `１．`.
- Between a quote and the short clause that attributes it, such as `と述べ、`. To keep a quote together with a longer attribution, set `max_length` above `desired_length`.

A short heading stays with the paragraph under it when both fit in one chunk.

```sql
SELECT * FROM aidb.chunk_text(
    '彼は静かに立ち上がった。「今日はここまでにしましょう。続きは明日です。」そう言って部屋を出た。',
    '{"desired_length": 30}'
);

```

```output title="Output"
 part_id |                      chunk
---------+--------------------------------------------------
       0 | 彼は静かに立ち上がった。
       1 | 「今日はここまでにしましょう。続きは明日です。」
       2 | そう言って部屋を出た。
(3 rows)
```

### Custom delimiters

Set `delimiters` to split at your own strings. This works for any language and replaces the built-in delimiters, including for Japanese text. Custom delimiters aren't ranked: AIDB treats them all as equally strong and fills each chunk up to `desired_length` and `max_length`. Overlap applies at the segment boundaries.

```sql
SELECT * FROM aidb.chunk_text(
    'あい、うえ。おか、きく。',
    aidb.chunk_text_config(desired_length => 6, delimiters => ARRAY['。'])
);

```

```output title="Output"
 part_id |    chunk
---------+--------------
       0 | あい、うえ。
       1 | おか、きく。
(2 rows)
```

If a segment between two delimiters is longer than `max_length`, AIDB splits that segment with the default splitter. Delimiters can't be empty strings.

To go back to the default splitter for a string that would otherwise use the built-in Japanese delimiters, set `delimiters` to an empty list:

```sql
SELECT * FROM aidb.chunk_text(
    'あい、うえ。おか、きく。',
    '{"desired_length": 5, "delimiters": []}'
);

```

```output title="Output"
 part_id |   chunk
---------+------------
       0 | あい、うえ
       1 | 。
       2 | おか、きく
       3 | 。
(4 rows)
```

### Whitespace handling

When AIDB splits at delimiters, `normalize_whitespace` (default `true`) removes whitespace from the ends of each chunk and cleans up line breaks:

- A single line break is a soft wrap. AIDB joins the two lines: it removes the break next to Japanese text and replaces it with a space otherwise.
- Two or more line breaks, a line break followed by indentation, or tabs are a paragraph break. A chunk ends at a paragraph break when the next paragraph doesn't fit. Paragraphs that fit together share a chunk, separated by a single line break.

```sql
SELECT * FROM aidb.chunk_text(
    E'吾輩は猫\r\nである。名前は\r\nまだ無い。',
    '{"desired_length": 1000}'
);

```

```output title="Output"
 part_id |              chunk
---------+----------------------------------
       0 | 吾輩は猫である。名前はまだ無い。
(1 row)
```

Set `normalize_whitespace` to `false` to keep the text exactly as it is. `normalize_whitespace` has no effect when AIDB uses the default splitter.

### Tips

- Use the `chars` strategy (the default) for Japanese and Chinese text. The `words` strategy counts words separated by spaces, so a run of Japanese text counts as one word.
- The same options work in a [`ChunkText` pipeline step](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/pipeline-steps/#chunktext) and in the `chunk_config` of [`SummarizeText`](https://www.enterprisedb.com/docs/aidb/latest/data-pipelines/pipeline-steps/#summarizetext).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
