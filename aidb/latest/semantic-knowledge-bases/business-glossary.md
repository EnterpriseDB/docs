---
title: Business glossary
description: Import a business glossary or ontology into a semantic KB, from a JSON document with aidb.semantic_kb_import_concepts() or from OpenMetadata, so that aidb.semantic_kb_search() finds tables and columns by business terms.
product: EDB Postgres AI Database
version: "7"
url: https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/business-glossary/
lastModified: 2026-12-22T13:23:26+01:00
---

# Business glossary

A semantic KB finds tables and columns by their names and comments, but people often search with business words that don't appear in them. A business glossary links those words to the tables and columns that hold the data. Users then find data without any change to your schema or comments. Search needs no connection to your data catalog, and it returns only the objects that the caller can read.

You write the glossary, or ontology, as one JSON document and import it with `aidb.semantic_kb_import_concepts()`. The semantic KB keeps a copy of the glossary, and `aidb.semantic_kb_search()` uses it as one of its sources, so your search calls don't change.

> **Note**
>
> You can [import glossaries from OpenMetadata](#importing-from-openmetadata) without writing a document. For any other data catalog, you build the glossary document yourself in the format that [Writing the glossary document](#writing-the-glossary-document) describes. Alternatively, write a script that converts an export from your data catalog, and then [import the result](#importing-a-glossary). AIDB doesn't provide a converter for other catalogs.

## Glossary workflow

A glossary goes from a JSON document to search results in four steps:

1. You [write](#writing-the-glossary-document) the business terms (concepts), the links between them (relations), and the tables and columns that hold their data (bindings) in one JSON document.

2. You [import](#importing-a-glossary) the document with `aidb.semantic_kb_import_concepts()`, which checks the document, stores it in the semantic KB, and embeds each term with the model of the semantic KB.

3. You [search](#searching-with-the-glossary) as usual with `aidb.semantic_kb_search()`. The concept source compares the query with the terms, follows relations one step, and returns the bound tables and columns.

4. When the glossary changes, you [import the whole document again](#updating-the-glossary).

If you use OpenMetadata, replace steps 1 and 2 with [attach, fetch, and import](#importing-from-openmetadata). AIDB builds the document for you.

## Prerequisites

Confirm the following before you import a glossary. The glossary needs no setup of its own, because `aidb.create_semantic_kb()` creates the term store and `aidb.semantic_kb_search()` uses the glossary by default. You need:

- A semantic KB, which you create as described in [Getting started](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/#getting-started).

- An embedding model that you registered, such as `bert` in the example (see [Integrating models](https://www.enterprisedb.com/docs/aidb/latest/integrating-models/)), and `USAGE` on the credential of that model. The import embeds the terms with the model of the semantic KB.

- Membership in the `aidb_users` role, and in the owner role of the semantic KB. If you don't know the owner role, ask your administrator.

- A glossary document in the format that [Writing the glossary document](#writing-the-glossary-document) describes, or an OpenMetadata server, connected as [Connecting to OpenMetadata](#connecting-to-openmetadata) describes.

## Writing the glossary document

Write your glossary as one JSON document, and then [import it](#importing-a-glossary). This minimal document has two concepts, one relation, and one binding:

```json
{
  "concepts": [
    {"id": "c-revenue", "pref_label": "Revenue"},
    {"id": "c-quarterly", "pref_label": "Quarterly Revenue", "alt_labels": ["sales by quarter"],
     "definition": "Revenue that a quarter produces."}
  ],
  "relations": [
    {"subject": "c-quarterly", "predicate": "skos:broader", "object": "c-revenue"}
  ],
  "bindings": [
    {"concept": "c-quarterly", "schema": "sales", "relation": "orders", "column": "rev_q"}
  ]
}
```

The document is one JSON object with four optional arrays:

| Array        | Holds                                                   |
| ------------ | ------------------------------------------------------- |
| `concepts`   | The terms.                                              |
| `relations`  | The links between terms.                                |
| `bindings`   | The tables and columns that hold the data of each term. |
| `predicates` | The predicates that aren't built in.                    |

### Defining concepts

Describe each term with these fields:

| Field                                       | Required | Description                                                                     |
| ------------------------------------------- | -------- | ------------------------------------------------------------------------------- |
| `id`                                        | Yes      | The ID of the term in your catalog, for example a UUID.                         |
| `pref_label`                                | Yes      | The name of the term.                                                           |
| `alt_labels`                                | No       | Synonyms, as an array of strings.                                               |
| `definition`                                | No       | The definition of the term.                                                     |
| `deleted`                                   | No       | `true` marks the term as deleted. The default is `false`.                       |
| `fqn`, `iri`, `status`, `owners`, `version` | No       | Information from your catalog. The import stores it, and search doesn't use it. |

Search uses `pref_label`, `alt_labels`, `definition`, and the broader terms. The import makes one text from them and embeds it with the model of the semantic KB. Put the words that people search for in `alt_labels`.

### Defining relations

Link two concepts with these fields:

| Field       | Required | Description                                              |
| ----------- | -------- | -------------------------------------------------------- |
| `subject`   | Yes      | The ID of a concept.                                     |
| `predicate` | Yes      | A built-in predicate, or one that `predicates` declares. |
| `object`    | Yes      | The ID of a concept.                                     |

You can give a link from both ends, for example `A skos:broader B` and `B skos:narrower A`, and the import stores it once.

The predicate of a relation has a category, and the category tells search whether to follow the relation:

| Category       | Meaning                              | Search follows it |
| -------------- | ------------------------------------ | ----------------- |
| `hierarchical` | One term is broader than the other.  | Yes               |
| `equivalence`  | The two terms have the same meaning. | Yes               |
| `associative`  | The two terms relate to each other.  | No                |

Search follows every `hierarchical` and `equivalence` relation, including the predicates that you declare. The text that the import embeds uses only `skos:broader` and `skos:narrower`, because the document doesn't say which end of another `hierarchical` predicate is the broader term.

### Defining bindings

Bind a concept to a table or column with these fields:

| Field      | Required | Description                                               |
| ---------- | -------- | --------------------------------------------------------- |
| `concept`  | Yes      | The ID of a concept.                                      |
| `schema`   | Yes      | The schema of the table or view.                          |
| `relation` | Yes      | The table or view.                                        |
| `column`   | No       | The column. Leave it out to bind the whole table.         |
| `origin`   | No       | `catalog_tag`, the only accepted value. It's the default. |

A binding has a status:

| Status     | Meaning                                                                |
| ---------- | ---------------------------------------------------------------------- |
| `approved` | Search uses the binding. An import writes every binding as `approved`. |
| `proposed` | Search uses the binding only when you set `include_proposed => true`.  |
| `rejected` | Search never uses the binding.                                         |

### Declaring predicates

Use one of the five built-in SKOS predicates in your relations:

| Predicate         | Category       | Inverse          |
| ----------------- | -------------- | ---------------- |
| `skos:broader`    | `hierarchical` | `skos:narrower`  |
| `skos:narrower`   | `hierarchical` | `skos:broader`   |
| `skos:exactMatch` | `equivalence`  | None (symmetric) |
| `skos:closeMatch` | `equivalence`  | None (symmetric) |
| `skos:related`    | `associative`  | None (symmetric) |

You declare any other predicate in `predicates`. AIDB compares predicates as exact strings, so `skos:broader` and its full IRI are two different predicates. Declare a predicate with these fields:

| Field      | Required | Description                                                                                                                                                                                                                         |
| ---------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `iri`      | Yes      | The predicate, as it appears in `relations`.                                                                                                                                                                                        |
| `category` | Yes      | `hierarchical`, `equivalence`, or `associative`.                                                                                                                                                                                    |
| `inverse`  | No       | The predicate that gives the same link from the other end. A `hierarchical` predicate needs a different predicate as its inverse. An `equivalence` predicate must not have an inverse. With no inverse, the predicate is symmetric. |

### Choosing searchable terms

Follow these tips so that people can find your terms:

- Start with the terms that people ask about most. A few dozen searched terms help more than a full export of a catalog.

- Put the words that people type in `alt_labels`, such as synonyms, abbreviations, and jargon, because search matches the query with these words.

- Write a plain definition, because the definition is part of the text that the import embeds.

- Bind a term to the column that holds its data where you can, and to a table when no single column does.

- Group terms with `skos:broader`. The text of a term includes the labels of its broader terms, so a search for the broader term also finds the narrower one.

- Keep IDs stable. The ID is the identity of a term. A term with a new ID is a new term, and the import marks the old one as deleted.

- Import only after a complete fetch, because the document is the whole glossary.

### Meeting the validation rules

A glossary document must follow these rules:

- The document is the whole glossary of the semantic KB. A relation or a binding can name only a concept in the same document, and not a concept that the document marks as deleted.

- Concept IDs are unique, and IDs and labels aren't blank.

- A relation can't link a concept to itself, and the same relation can't appear twice.

- The `hierarchical` relations can't form a cycle. For example, `A skos:broader B` and `B skos:broader A` is an error.

- A field that isn't in the tables above is an error.

- A predicate that isn't built in must be in `predicates`.

- A binding can't set `origin` to `inferred`. Only the proposal step of the semantic KB writes inferred bindings.

## Importing a glossary

Follow this example to import a glossary into a semantic KB over an online shop, where the schemas `sales` and `fulfillment` hold the tables `orders`, `customers`, `returns`, and `shipments`. The example creates a semantic KB over the two schemas and imports a glossary. [Searching with the glossary](#searching-with-the-glossary) then searches it.

The outputs on this page come from a run on AIDB 7.11.0 with PostgreSQL 18 and the `bert` model (all-MiniLM-L6-v2), on the sample tables that follow. The outputs in [Importing from OpenMetadata](#importing-from-openmetadata) also use OpenMetadata 2.0.5 with the [sample glossary](#creating-the-sample-glossary-in-openmetadata). Ranks and scores change with other data or another model.

### Creating the sample tables

Create the sample schema. The column names are short codes, so the catalog alone doesn't say that `rsn_cd` holds the reason for a return. The table `fulfillment.refund_queue` doesn't exist yet, because the glossary binds a term to it before a later step creates it.

```sql
CREATE SCHEMA sales;
CREATE SCHEMA fulfillment;
CREATE TABLE sales.orders(order_id int, cust_id int, placed_at timestamptz, gmv numeric);
CREATE TABLE sales.customers(cust_id int, seg_cd text, rgn text);
CREATE TABLE fulfillment.returns(order_id int, returned_at timestamptz, rsn_cd text, rfnd_amt numeric);
CREATE TABLE fulfillment.shipments(order_id int, shipped_at timestamptz, carrier text);
```

### Creating the semantic KB

Create a semantic KB over the two schemas with the `bert` embedding model, or skip this step if you already have a semantic KB.

```sql
SELECT aidb.create_semantic_kb('shop_kb', 'bert', ARRAY['sales', 'fulfillment']);
```

```output title="Output"
 create_semantic_kb
--------------------
 shop_kb
(1 row)
```

### Running the import

Import a glossary with four terms, two relations, and five bindings. The predicate `relatedTo` isn't built in, so the document declares it as `associative`. The table `fulfillment.refund_queue` doesn't exist yet, so its binding waits.

```sql
SELECT * FROM aidb.semantic_kb_import_concepts('{
  "predicates": [{"iri": "https://open-metadata.org/ontology/relatedTo", "category": "associative"}],
  "concepts": [
    {"id": "c-value", "pref_label": "Order Value", "alt_labels": ["basket size", "order total", "revenue"],
     "definition": "The total amount that the customer pays for an order."},
    {"id": "c-return", "pref_label": "Return", "alt_labels": ["product return", "send back"],
     "definition": "An order, or part of one, that the customer sends back."},
    {"id": "c-reason", "pref_label": "Return Reason", "alt_labels": ["wrong size", "damaged item", "reason for return"],
     "definition": "Why the customer sent the item back."},
    {"id": "c-refund", "pref_label": "Refund", "alt_labels": ["money back", "reimbursement"],
     "definition": "Money that the shop pays back to the customer."}
  ],
  "relations": [
    {"subject": "c-refund", "predicate": "https://open-metadata.org/ontology/relatedTo", "object": "c-reason"},
    {"subject": "c-reason", "predicate": "skos:broader", "object": "c-return"}
  ],
  "bindings": [
    {"concept": "c-value", "schema": "sales", "relation": "orders", "column": "gmv"},
    {"concept": "c-return", "schema": "fulfillment", "relation": "returns"},
    {"concept": "c-reason", "schema": "fulfillment", "relation": "returns", "column": "rsn_cd"},
    {"concept": "c-refund", "schema": "fulfillment", "relation": "returns", "column": "rfnd_amt"},
    {"concept": "c-refund", "schema": "fulfillment", "relation": "refund_queue"}
  ]
}', 'shop_kb');
```

```output title="Output"
 concepts_added | concepts_updated | concepts_unchanged | concepts_deleted | concepts_embedded | relations_written | relations_removed | bindings_written | bindings_removed
----------------+------------------+--------------------+------------------+-------------------+-------------------+-------------------+------------------+------------------
              4 |                0 |                  0 |                0 |                 4 |                 2 |                 0 |                5 |                0
(1 row)
```

The import added and embedded the four concepts, and wrote the two relations and the five bindings.

> **Warning: The import replaces the whole glossary**
>
> Each import gives the whole glossary of the semantic KB. The import marks every concept that the document leaves out as deleted. It also removes every relation and binding that the document doesn't state again. Import only a complete document.

The import writes a row only when a value changed, so you can run it again safely. A second run with the same document changes nothing:

```sql
SELECT * FROM aidb.semantic_kb_import_concepts('<the same document>', 'shop_kb');
```

```output title="Output"
 concepts_added | concepts_updated | concepts_unchanged | concepts_deleted | concepts_embedded | relations_written | relations_removed | bindings_written | bindings_removed
----------------+------------------+--------------------+------------------+-------------------+-------------------+-------------------+------------------+------------------
              0 |                0 |                  4 |                0 |                 0 |                 0 |                 0 |                0 |                0
(1 row)
```

The import checks the whole document before it writes. If the document breaks a rule, the import writes nothing, and the error lists each problem with the path of its field, up to 50. See [Writing the glossary document](#writing-the-glossary-document) for the rules, and the [reference](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#aidbsemantic_kb_import_concepts) for each output column.

The error names the field and tells you how to fix it:

```sql
SELECT * FROM aidb.semantic_kb_import_concepts('{
  "concepts": [{"id": "c-value", "pref_label": "Order Value"}],
  "bindings": [{"concept": "c-reason", "schema": "fulfillment", "relation": "returns", "column": "rsn_cd"}]
}', 'shop_kb');
```

```output title="Output"
ERROR:  Invalid parameters: invalid vocabulary document: bindings[0].concept: unknown concept "c-reason"; the document is the whole vocabulary and the import marks every concept it leaves out as deleted, so add the concept to concepts
```

The error message says `vocabulary document` for what this page calls the glossary document.

## Importing from OpenMetadata

Import glossaries directly from OpenMetadata instead of writing a glossary document. Attach the semantic KB to an OpenMetadata server, fetch the glossaries, and import them.

| Function                                 | What it does                                                                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aidb.semantic_kb_attach_openmetadata()` | Records which server and glossaries the semantic KB takes its terms from.                                                                         |
| `aidb.semantic_kb_fetch_openmetadata()`  | Reads the glossaries, their terms, and the tables that have those terms as tags. It keeps the answers unchanged and only reads from OpenMetadata. |
| `aidb.semantic_kb_import_openmetadata()` | Converts the last complete fetch to a glossary document and imports it. It makes no call to OpenMetadata.                                         |
| `aidb.semantic_kb_detach_openmetadata()` | Removes the source and the fetched data. It keeps the glossary in the semantic KB.                                                                |

For the arguments and results of each function, see the [reference](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#managing-a-business-glossary).

> **Note**
>
> AIDB is tested with OpenMetadata 2.0.5. AIDB reads the OpenMetadata MCP tools `search_metadata` and `get_entity_details`.

An import from OpenMetadata replaces the whole glossary of the semantic KB, as every import does. That includes a glossary that you imported earlier from a document.

### Connecting to OpenMetadata

Complete these steps once for each database. You need administrator privileges.

1. Create a bot in OpenMetadata, and put its token in an environment variable of the database server. The value is a JSON object with the `Authorization` header. Don't set an `Accept` header, because AIDB sets it.

   ```json
   {"Authorization": "Bearer <token>"}
   ```

   If you also set a variable with the same name and the suffix `_HOST`, such as `AIDB_OM_HEADERS_HOST`, to limit the hosts that get the token, include the port when the URL has one, for example `<host>:8585`. A host without a port doesn't match a URL with a port.

2. Allow the OpenMetadata host in `aidb.egress_allowlist`. Use HTTPS. Use `aidb.allow_insecure_egress` only for local development. See [Network egress](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#network-egress).

3. Register the OpenMetadata MCP server, and import only the two tools that AIDB needs:

   ```sql
   SELECT aidb.import_mcp_tools(
     name        => 'openmetadata',
     url         => 'https://<host>/mcp',
     headers_env => 'AIDB_OM_HEADERS',
     tool_filter => ARRAY['search_metadata', 'get_entity_details']);
   ```

   `headers_env` is the name of the environment variable from step 1. For the other ways to register a server, see [MCP tools](https://www.enterprisedb.com/docs/aidb/latest/tools/mcp-tools/) and the [`aidb.import_mcp_tools` reference](https://www.enterprisedb.com/docs/aidb/latest/reference/tools/#aidbimport_mcp_tools).

A database can have one OpenMetadata server, because MCP tool names are global in a database.

### Creating the sample glossary in OpenMetadata

Create a sample glossary in OpenMetadata 2.0.5 to follow the examples in this section. The glossary holds the same four terms as the document in [Running the import](#running-the-import):

| Term          | Synonyms                                    | Parent | Related term  | Description                                             |
| ------------- | ------------------------------------------- | ------ | ------------- | ------------------------------------------------------- |
| Order Value   | basket size, order total, revenue           |        |               | The total amount that the customer pays for an order.   |
| Return        | product return, send back                   |        |               | An order, or part of one, that the customer sends back. |
| Return Reason | wrong size, damaged item, reason for return | Return | Refund        | Why the customer sent the item back.                    |
| Refund        | money back, reimbursement                   |        | Return Reason | Money that the shop pays back to the customer.          |

Tag these tables and columns of the [sample tables](#creating-the-sample-tables) with the glossary terms:

| Table or column                | Glossary tag  |
| ------------------------------ | ------------- |
| `sales.orders.gmv`             | Order Value   |
| `fulfillment.returns`          | Return        |
| `fulfillment.returns.rsn_cd`   | Return Reason |
| `fulfillment.returns.rfnd_amt` | Refund        |
| `fulfillment.refund_queue`     | Refund        |

Create `fulfillment.refund_queue` in OpenMetadata only. As in [Creating the sample tables](#creating-the-sample-tables), it doesn't exist in PostgreSQL yet.

Create the sample glossary with the OpenMetadata REST API, from a shell that has `curl`:

1. Set the URL of the OpenMetadata API, and a token that can create database services, tables, glossaries, and glossary terms. Replace `<host>` with the host of your OpenMetadata server, and `<token>` with its token. Then define a function that sends one `PUT` request and prints its HTTP status:

   ```shell
   export OM_URL=https://<host>/api/v1
   export OM_TOKEN=<token>
   om_put() {
     curl -sS -o /dev/null -w "%{http_code} $1\n" -X PUT "$OM_URL/$1" \
       -H "Authorization: Bearer $OM_TOKEN" -H "Content-Type: application/json" -d "$2"
   }
   ```

   Each request prints `201` when it creates the entity, and `200` when the entity already exists.

2. Create the database service `shop_prod`, its database `shop`, and the two schemas. The OpenMetadata name of the database is then `shop_prod.shop`. The service needs no connection, because nothing ingests from it.

   ```shell
   om_put services/databaseServices '{"name": "shop_prod", "serviceType": "Postgres"}'
   om_put databases '{"name": "shop", "service": "shop_prod"}'
   om_put databaseSchemas '{"name": "sales", "database": "shop_prod.shop"}'
   om_put databaseSchemas '{"name": "fulfillment", "database": "shop_prod.shop"}'
   ```

3. Create the glossary and its four terms. Create Return before Return Reason, because Return Reason names Return as its parent. Refund names Return Reason as a related term, so OpenMetadata links the two terms with the relation type `relatedTo`.

   ```shell
   om_put glossaries '{"name": "Shop", "description": "Business terms of the online shop."}'
   om_put glossaryTerms '{"glossary": "Shop", "name": "Order Value",
     "description": "The total amount that the customer pays for an order.",
     "synonyms": ["basket size", "order total", "revenue"]}'
   om_put glossaryTerms '{"glossary": "Shop", "name": "Return",
     "description": "An order, or part of one, that the customer sends back.",
     "synonyms": ["product return", "send back"]}'
   om_put glossaryTerms '{"glossary": "Shop", "name": "Return Reason", "parent": "Shop.Return",
     "description": "Why the customer sent the item back.",
     "synonyms": ["wrong size", "damaged item", "reason for return"]}'
   om_put glossaryTerms '{"glossary": "Shop", "name": "Refund",
     "description": "Money that the shop pays back to the customer.",
     "synonyms": ["money back", "reimbursement"], "relatedTerms": ["Shop.Return.Return Reason"]}'
   ```

4. Create the three tables that have tags. OpenMetadata needs only these tables. The full name of a term with a parent includes the parent, as in `Shop.Return.Return Reason`.

   ```shell
   om_put tables '{"name": "orders", "databaseSchema": "shop_prod.shop.sales", "columns": [
     {"name": "order_id", "dataType": "INT"}, {"name": "cust_id", "dataType": "INT"},
     {"name": "placed_at", "dataType": "TIMESTAMP"},
     {"name": "gmv", "dataType": "NUMERIC", "tags": [{"tagFQN": "Shop.Order Value", "source": "Glossary"}]}]}'
   om_put tables '{"name": "returns", "databaseSchema": "shop_prod.shop.fulfillment",
     "tags": [{"tagFQN": "Shop.Return", "source": "Glossary"}], "columns": [
     {"name": "order_id", "dataType": "INT"}, {"name": "returned_at", "dataType": "TIMESTAMP"},
     {"name": "rsn_cd", "dataType": "TEXT", "tags": [{"tagFQN": "Shop.Return.Return Reason", "source": "Glossary"}]},
     {"name": "rfnd_amt", "dataType": "NUMERIC", "tags": [{"tagFQN": "Shop.Refund", "source": "Glossary"}]}]}'
   om_put tables '{"name": "refund_queue", "databaseSchema": "shop_prod.shop.fulfillment",
     "tags": [{"tagFQN": "Shop.Refund", "source": "Glossary"}], "columns": [
     {"name": "order_id", "dataType": "INT"}, {"name": "queued_at", "dataType": "TIMESTAMP"},
     {"name": "amount", "dataType": "NUMERIC"}]}'
   ```

To remove the sample glossary and its tables from OpenMetadata later, delete the glossary and the service:

```shell
curl -sS -X DELETE "$OM_URL/glossaries/name/Shop?hardDelete=true&recursive=true" -H "Authorization: Bearer $OM_TOKEN" -o /dev/null
curl -sS -X DELETE "$OM_URL/services/databaseServices/name/shop_prod?hardDelete=true&recursive=true" -H "Authorization: Bearer $OM_TOKEN" -o /dev/null
```

### Attaching a semantic KB

Before you attach, use a semantic KB with no glossary, created as in [Creating the semantic KB](#creating-the-semantic-kb). If `shop_kb` already holds the glossary of [Running the import](#running-the-import), the import from OpenMetadata marks those four concepts as deleted and adds four new ones, because OpenMetadata gives each term its own ID.

Attach the semantic KB to the server and name the glossaries to read. Glossary names are the names that OpenMetadata shows. The example uses the glossary `Shop` from [Creating the sample glossary in OpenMetadata](#creating-the-sample-glossary-in-openmetadata).

```sql
SELECT aidb.semantic_kb_attach_openmetadata(
  server_name  => 'openmetadata',
  glossaries   => ARRAY['Shop'],
  kb_name      => 'shop_kb',
  database_fqn => 'shop_prod.shop');
```

`database_fqn` is the OpenMetadata name of the database, as `<service>.<database>`. Search finds only the tables of this database, so the import skips a tag on a table of another database. If you leave `database_fqn` out, any OpenMetadata service matches. The database is always the current database.

Attach reads the cached tool list of the server and doesn't call the server. It refuses:

- A semantic KB that already has a source. A semantic KB takes its glossary from one source.
- A server that isn't registered.
- A server that doesn't have both tools in its tool list.
- A blank server name, an empty, blank, padded, or repeated glossary name, and a blank `database_fqn`.

### Fetching the glossaries

Fetch the glossaries to read them from OpenMetadata and store the answers (payloads) in the database. The fetch doesn't change the glossary of the semantic KB.

```sql
SELECT * FROM aidb.semantic_kb_fetch_openmetadata('shop_kb');
```

```output title="Output"
 fetch_id | glossary_terms | tables | payloads_written | payloads_unchanged | complete | errors
----------+----------------+--------+------------------+--------------------+----------+--------
        1 |              4 |      3 |                8 |                  0 | t        | []
(1 row)
```

The function returns one row:

| Column               | Description                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `fetch_id`           | The number of this fetch for the semantic KB. It starts at 1.                                              |
| `glossary_terms`     | The number of glossary terms that the fetch read.                                                          |
| `tables`             | The number of tables that the fetch read. A table counts once, even when it has terms from two glossaries. |
| `payloads_written`   | The number of new or changed answers that the fetch stored.                                                |
| `payloads_unchanged` | The number of answers that were the same as in an earlier fetch.                                           |
| `complete`           | `true` if every call worked and OpenMetadata returned every entity.                                        |
| `errors`             | The calls that failed, as a JSON array. Each item has `tool`, `request`, and `message`.                    |

For each glossary, the fetch reads the glossary, its terms, and the tables that have one of its terms as a tag, on the table or on one of its columns. It reads every page of the answers.

Fetch is safe to run again. AIDB identifies each answer by a hash of its content. If nothing changed in OpenMetadata, a second fetch stores nothing, and `payloads_unchanged` shows the number of answers:

```sql
SELECT * FROM aidb.semantic_kb_fetch_openmetadata('shop_kb');
```

```output title="Output"
 fetch_id | glossary_terms | tables | payloads_written | payloads_unchanged | complete | errors
----------+----------------+--------+------------------+--------------------+----------+--------
        2 |              4 |      3 |                0 |                  8 | t        | []
(1 row)
```

The import reads only the answers of the last fetch. For this reason, a fetch deletes the older answers of each entity that it read again. A complete fetch also deletes the answers of an entity that OpenMetadata no longer has.

When a fetch isn't complete:

- The first failed call stops the fetch. A server that is down would otherwise make every call wait for its timeout.
- An error for one entity, such as an entity that OpenMetadata can't return, is recorded, and the fetch continues.
- The fetch stores what it read, and records `complete = false` and the errors. The import refuses an incomplete fetch. Fix the cause and fetch again.

> **Note**
>
> The tool list of the server is cached for 60 minutes. If the cache of one of the two tools has expired, the fetch first runs `aidb.refresh_mcp_tools()`. That refresh locks the server until the transaction of the fetch ends, so other fetches from the same server wait. To prevent this, call `aidb.refresh_mcp_tools('openmetadata')` before the fetch. A refresh that fails stops the fetch before it writes. Run the fetch in the default `READ COMMITTED` isolation level.

### Importing the fetched glossaries

Import the last complete fetch to convert it to a glossary document and load it into the semantic KB:

```sql
SELECT * FROM aidb.semantic_kb_import_openmetadata('shop_kb');
```

```output title="Output"
 fetch_id | concepts_added | concepts_updated | concepts_unchanged | concepts_deleted | concepts_embedded | relations_written | relations_removed | bindings_written | bindings_removed |                                   report
----------+----------------+------------------+--------------------+------------------+-------------------+-------------------+-------------------+------------------+------------------+----------------------------------------------------------------------------
        2 |              4 |                0 |                  0 |                0 |                 4 |                 2 |                 0 |                5 |                0 | {"skipped_tags": [], "skipped_relations": [], "custom_relation_types": []}
(1 row)
```

The import added and embedded the four terms. It wrote two relations: the parent of Return Reason as `skos:broader`, and the `relatedTo` link between Return Reason and Refund, which both terms state, once as `om:relatedTo`. It wrote five bindings. The binding to `fulfillment.refund_queue` waits for the table. The report is empty, because every tag is on `shop_prod.shop` and every link names a term of the glossary.

The function returns one row with `fetch_id` (the fetch that it imported), the nine counts that [`aidb.semantic_kb_import_concepts()`](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#aidbsemantic_kb_import_concepts) returns, and `report`. The `report` column is a JSON object that lists what the conversion left out: skipped tags, skipped links, and custom relation types. Read it after each import.

The import is a snapshot, like every glossary import. It marks every concept that the fetch didn't return as deleted. For this reason, the import refuses to run if:

- The semantic KB has no source.
- The semantic KB hasn't fetched yet.
- The last fetch is incomplete. The message names the first three errors, and tells you to fetch again.

The import doesn't call OpenMetadata. If you import again without a new fetch, it imports the same fetch and changes nothing. A fetch that runs at the same time waits for the import, and a second import into the same semantic KB fails at once, as [Fixing import errors](#fixing-import-errors) describes.

The import uses the model of the semantic KB, so you need `USAGE` on the credential of that model. [Embedding and the vector index](#embedding-and-the-vector-index) describes the rest. Like the document import, each run writes one audit row. For the operations that the audit log records, see [Auditing](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/auditing/).

### Mapping OpenMetadata to the glossary

The import maps OpenMetadata entities to glossary entries as follows:

| OpenMetadata                                                                               | Glossary                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A glossary term                                                                            | A concept. The name is `pref_label`, the synonyms are `alt_labels`, and the description is `definition`. The full name, the status, and the owners are stored, and search doesn't use them.                                      |
| A term that someone deleted (soft delete)                                                  | Left out.                                                                                                                                                                                                                        |
| The parent of a term                                                                       | A `skos:broader` relation.                                                                                                                                                                                                       |
| A related term                                                                             | A relation. Each relation type has a fixed predicate, as the following list shows. A custom relation type becomes the `associative` predicate `om:<name>`, and appears in `report`. A link that both terms state is stored once. |
| A glossary tag on a table or a column of this database                                     | A binding with the origin `catalog_tag` and the status `approved`.                                                                                                                                                               |
| A tag on a table of another database, on a deleted table, or for a deleted or unknown term | Skipped, and in `report`.                                                                                                                                                                                                        |
| A link to a term that the fetch doesn't have                                               | Left out, and in `report`. It doesn't stop the import.                                                                                                                                                                           |

The 10 system relation types of OpenMetadata map to these predicates:

- `synonym` is `skos:exactMatch`.
- `broader` and `narrower` are `skos:broader` and `skos:narrower`.
- `seeAlso` is `rdfs:seeAlso`.
- `partOf` and `hasPart` are the `hierarchical` predicates `om:partOf` and `om:hasPart`.
- `relatedTo`, `antonym`, `calculatedFrom`, and `usedToCalculate` are the `associative` predicates `om:<name>`.

OpenMetadata versions before 2.0 send a related term as a plain reference with no relation type. AIDB reads it as the relation type `relatedTo`, so the predicate is `om:relatedTo`.

If AIDB can't read an answer, the error names the type of the entity, its position, its ID, and the field, for example `relatedTerms[0].term.id`.

To search the imported concepts, call `aidb.semantic_kb_search()` as usual. A concept that the import bound to a table or column shows in `aidb.semantic_kb_search()` through the concept source, with `components->>'provenance'` set to `concept:<pref_label>`. For the results and how to read them, see [Searching with the glossary](#searching-with-the-glossary).

### Updating from OpenMetadata

When a glossary changes in OpenMetadata, fetch and import again. The import marks a term that OpenMetadata removed as deleted, and removes a binding for a tag that someone removed. If you rename a table or a column in the database, fetch and import again too, because a binding names its table and column.

AIDB has no built-in schedule for the fetch and the import. Run the two calls by hand, in this order:

```sql
SELECT * FROM aidb.semantic_kb_fetch_openmetadata('shop_kb');
SELECT * FROM aidb.semantic_kb_import_openmetadata('shop_kb');
```

To run them on a schedule, use your own scheduler, such as the `pg_cron` extension. This job runs both calls every night at 02:00:

```sql
SELECT cron.schedule(
  'shop-kb-glossary-sync',
  '0 2 * * *',
  $$
    SELECT * FROM aidb.semantic_kb_fetch_openmetadata('shop_kb');
    SELECT * FROM aidb.semantic_kb_import_openmetadata('shop_kb');
  $$);
```

The job runs as the role that scheduled it. That role needs the permissions that [Controlling access](#controlling-access) lists for the fetch and the import. If a fetch isn't complete, the import refuses to run, so a failed fetch never removes terms.

### Detaching from OpenMetadata

Detach the semantic KB to remove the source and the fetched data:

```sql
SELECT aidb.semantic_kb_detach_openmetadata('shop_kb');
```

Detach keeps the concepts, relations, and bindings that the semantic KB already has. To remove them, import an empty document, `'{}'`, as [Updating the glossary](#updating-the-glossary) describes. An import of an empty document keeps inferred bindings.

Deleting a semantic KB with `aidb.delete_semantic_kb()` also removes its source and fetched data.

## Searching with the glossary

> **Note**
>
> The examples in this section use the glossary that [Importing a glossary](#importing-a-glossary) imported from a document. If you imported from OpenMetadata into the same semantic KB instead, your results can differ.

Search as usual to use the glossary, because the concept source runs in every search that doesn't narrow `sources`. To compare results with and without the glossary, to use only the glossary, or to combine it with other sources, see the following sections.

### Comparing results with and without the glossary

Search with and without the glossary to see what the concept source adds. This example searches the glossary that [Importing a glossary](#importing-a-glossary) imported. Search for `damaged item` with only the schema source to get a baseline. The column `rsn_cd` ranks 15th of the 18 objects:

```sql
SELECT rank, relation_name, column_name, source_type
  FROM aidb.semantic_kb_search('damaged item', 'shop_kb', sources => '{schema}', top_k => 50)
 WHERE column_name = 'rsn_cd';
```

```output title="Output"
 rank | relation_name | column_name | source_type
------+---------------+-------------+-------------
   15 | returns       | rsn_cd      | schema
(1 row)
```

Run the same search with the default sources. `aidb.semantic_kb_search()` has a source named `concept` that's in the default set, so a search with no `sources` argument uses the glossary:

```sql
SELECT rank, relation_name, column_name, source_type, components->>'provenance' AS via
  FROM aidb.semantic_kb_search('damaged item', 'shop_kb', top_k => 5);
```

```output title="Output"
 rank | relation_name | column_name | source_type |          via
------+---------------+-------------+-------------+-----------------------
    1 | returns       |             | schema      | concept:Return
    2 | returns       | rsn_cd      | schema      | concept:Return Reason
    3 | returns       | rfnd_amt    | schema      | concept:Refund
    4 | orders        |             | schema      |
    5 | shipments     | order_id    | schema      |
(5 rows)
```

`rsn_cd` moved from rank 15 to rank 2, and no table or comment changed. The key `provenance` in `components` names the term that found the row, as `concept:<pref_label>`.

### Finding results with the concept source

The concept source takes these steps for each search:

1. It finds the concepts nearest to the query. It skips deleted concepts and concepts that a model other than the model of the semantic KB embedded.

2. From each of these concepts, it follows `hierarchical` and `equivalence` relations one step, in both directions. A concept found this way gets 0.9 times the score of the
   concept it came from, and it doesn't follow `associative` relations.

3. It removes the concepts with a score below `min_similarity`, if you set it.

4. It returns the tables and columns that the concepts are bound to. It uses `approved` bindings, and also `proposed` bindings when you set `include_proposed => true`.

5. It removes each table or column that doesn't exist, or that the semantic KB doesn't index.

6. It removes each table or column that you can't read, as [Controlling access](#controlling-access) describes.

The source returns only `Table`, `View`, and `Column` rows. If `entity_types` names none of these three, the source doesn't run.

### Combining results from several sources

When the concept source and the schema source both find the same table or column, search combines them into one row. That row has `source_type` `schema`, and `components` has the rank from each source:

```sql
SELECT relation_name, column_name, source_type, components
  FROM aidb.semantic_kb_search('damaged item', 'shop_kb', top_k => 50)
 WHERE column_name = 'rsn_cd';
```

```output title="Output"
 relation_name | column_name | source_type |                                                           components
---------------+-------------+-------------+--------------------------------------------------------------------------------------------------------------------------------
 returns       | rsn_cd      | schema      | {"rrf": 0.029727, "cosine": 0.410757, "schema": 15, "status": "approved", "concept": 1, "provenance": "concept:Return Reason"}
(1 row)
```

The concept source ranks `rsn_cd` first, and the schema source ranks it 15th. Each source reads three times `top_k` candidates before search combines them. With `top_k => 5`, the schema source reads 15 candidates and reaches `rsn_cd`, so the top 5 shows the row as `schema`. With `top_k => 4`, it reads 12, and the same row has `source_type` `concept`. To find every row that the glossary found, filter on `components ? 'concept'`, not on `source_type`.

> **Note**
>
> `cosine` in `components` is the best cosine of all the sources that found the row.

### Searching only the glossary

Set `sources => '{concept}'` to see what the glossary alone returns. In this example, `min_similarity` removes the terms that aren't near the query:

```sql
SELECT rank, relation_name, column_name,
       round((components->>'cosine')::numeric, 2) AS cosine,
       components->>'status' AS status, components->>'provenance' AS via
  FROM aidb.semantic_kb_search('damaged item', 'shop_kb', sources => '{concept}',
                               min_similarity => 0.35);
```

```output title="Output"
 rank | relation_name | column_name | cosine |  status  |          via
------+---------------+-------------+--------+----------+-----------------------
    1 | returns       | rsn_cd      |   0.41 | approved | concept:Return Reason
    2 | returns       |             |   0.37 | approved | concept:Return
(2 rows)
```

`status` is the status of the binding. For the other arguments of `aidb.semantic_kb_search()`, see [Searching](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/searching/) and the [reference](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#aidbsemantic_kb_search).

## Updating the glossary

When the glossary changes in your catalog, import the whole document again. The import compares the document with the term store and writes only the changes:

- The import adds and embeds a new term.

- The import updates a changed term, and embeds it again only when its label, synonyms, definition, or broader terms changed.

- The import marks a term that isn't in the document as deleted, and search skips it.

- The import removes a relation or a binding that isn't in the document.

An import replaces the glossary and doesn't add to it, so a semantic KB takes its glossary from one source. An import of an empty document, `'{}'`, marks every term as deleted and removes every relation and every `catalog_tag` binding.

If the glossary comes from OpenMetadata, [fetch and import again](#updating-from-openmetadata) instead of writing a new document.

> **Note**
>
> A binding names its table and column. If you rename a table or a column, search doesn't use its binding until you import a document with the new name.

### Binding to a table that doesn't exist yet

Check a waiting binding before and after you create its table. The glossary binds Refund to `fulfillment.refund_queue`, which doesn't exist, so search doesn't return it:

```sql
SELECT count(*)
  FROM aidb.semantic_kb_search('money back', 'shop_kb', top_k => 50)
 WHERE relation_name = 'refund_queue';
```

```output title="Output"
 count
-------
     0
(1 row)
```

Create the table, and refresh the semantic KB so that it indexes the table. This semantic KB uses the default processing mode, `Disabled`, so the refresh is a manual call (see [Choosing a processing mode](#choosing-a-processing-mode)):

```sql
CREATE TABLE fulfillment.refund_queue(order_id int, queued_at timestamptz, amount numeric);
SELECT aidb.refresh_semantic_kb('shop_kb');
```

Search now uses the binding, without another import:

```sql
SELECT rank, relation_name, source_type, components->>'provenance' AS via
  FROM aidb.semantic_kb_search('money back', 'shop_kb', top_k => 10)
 WHERE relation_name = 'refund_queue' AND column_name IS NULL;
```

```output title="Output"
 rank | relation_name | source_type |      via
------+---------------+-------------+----------------
    1 | refund_queue  | schema      | concept:Refund
(1 row)
```

### Choosing a processing mode

Search uses a waiting binding once the semantic KB indexes its table or column. The `auto_processing` mode of the semantic KB sets when that happens:

| `auto_processing`    | When search uses a waiting binding after `CREATE TABLE`                |
| -------------------- | ---------------------------------------------------------------------- |
| `Disabled` (default) | After you call `aidb.refresh_semantic_kb()`.                           |
| `Live`               | When the `CREATE TABLE` statement completes. You don't call a refresh. |
| `Background`         | After the background worker processes the change.                      |

In `Live` and `Background` mode, the semantic KB sees a schema change through DDL event triggers. A semantic KB created with `bypass_triggers => true` has no triggers, so in `Live` mode you call `aidb.refresh_semantic_kb()`, as in `Disabled` mode. To change the mode of a semantic KB, use `aidb.update_semantic_kb_auto_processing()`, and see [Auto-processing modes](https://www.enterprisedb.com/docs/aidb/latest/reference/semantic-knowledge-bases/#auto-processing-modes) for the modes.

The mode doesn't change what happens after a rename. In every mode, search stops using the binding of a renamed table or column until you import a document with the new name.

### Auditing imports

Read the audit log of the semantic KB to see what an import did, because each import writes one row with `op` `write` and the counts in `detail`. To see the last import:

```sql
SELECT op, func, detail
  FROM aidb.semantic_kb_audit(kb_name => 'shop_kb', func => 'semantic_kb_import_concepts',
                              limit_rows => 1);
```

```output title="Output"
  op   |            func             |                                                                                                       detail
-------+-----------------------------+--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
 write | semantic_kb_import_concepts | {"concepts_added": 0, "bindings_removed": 0, "bindings_written": 0, "concepts_deleted": 0, "concepts_updated": 0, "concepts_embedded": 0, "relations_removed": 0, "relations_written": 0, "concepts_unchanged": 4}
(1 row)
```

For more about the audit log, see [Auditing](https://www.enterprisedb.com/docs/aidb/latest/semantic-knowledge-bases/auditing/).

### Embedding and the vector index

The import embeds a concept with the model of the semantic KB, in calls of at most 100 concepts. It embeds a concept again only when the text that it makes from the concept changed, or when the model of the semantic KB changed. A new label on a parent concept changes the text of its children, so the import embeds them again. If a call fails, the import writes nothing.

If you pass `vector_index` to `aidb.create_semantic_kb()`, the semantic KB also builds a vector index on its concepts. When the index is `ivfflat`, the import rebuilds it after an import that adds more concepts than the term store held, such as the first import.

## Controlling access

Control who can change the glossary and what search returns from it. Only members of the owner role of the semantic KB can import a glossary or change its source. Other members of `aidb_users` get a `permission denied` error with SQLSTATE `42501`. Ask an administrator to grant the owner role to a user who needs to import.

| Action                                                      | Who can do it                                                                                                                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import a document with `aidb.semantic_kb_import_concepts()` | A member of `aidb_users` with `EXECUTE` on the function, who is also a member of the owner role. You also need `USAGE` on the credential of the model of the semantic KB. |
| Attach or detach with the OpenMetadata functions            | A member of `aidb_users` with `EXECUTE` on the function, who is also a member of the owner role.                                                                          |
| Fetch with `aidb.semantic_kb_fetch_openmetadata()`          | The same as attach, and also a member of the role that registered the MCP server. The check runs before any call to OpenMetadata.                                         |
| Import with `aidb.semantic_kb_import_openmetadata()`        | The same as the document import.                                                                                                                                          |
| Search                                                      | Any role that can search the semantic KB. The glossary needs no grant.                                                                                                    |

The import calls the model of the semantic KB as you. The source and the fetched data have no grants, so you can't read them directly. The OpenMetadata functions use them for you and write your role to the audit row.

To limit who can run a function, revoke `EXECUTE` on it from `aidb_users`, and grant it to the roles that maintain the glossary. For example, revoke `EXECUTE` on `aidb.semantic_kb_import_concepts(JSONB, TEXT)`.

The import writes bindings as `approved`, and search uses them at once. For this reason, none of the import, attach, detach, or fetch functions is an agent tool. An agent can search with the glossary, but can't import one or change its source.

You need no grant on the term store. Search returns a table or column from the glossary only if you can read it. You need `USAGE` on its schema, and `SELECT` on the table for a table binding or on the column for a column binding. Search checks the current role, so the check also applies to a role that you set with `SET ROLE` and to an agent with its own role.

## Troubleshooting

Use the following tables to fix missing search results and import errors.

### Fixing missing search results

If a search doesn't return the table or column that you expect, check these points:

| Check                                                 | What to do                                                                                                                                           |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| The term is in the last document.                     | The import marks a term that the last import left out as deleted. Import the complete document again.                                                |
| The binding names the object exactly.                 | The binding names the schema, the table, and the column. Fix a misspelled or renamed name, and import again.                                         |
| The object exists and the semantic KB indexes it.     | A binding to a new table waits. Call `aidb.refresh_semantic_kb()` in `Disabled` mode. See [Choosing a processing mode](#choosing-a-processing-mode). |
| You can read the object.                              | Search returns a table or column only if you have `USAGE` on its schema and `SELECT` on the table or column.                                         |
| `min_similarity` isn't too high.                      | Lower it, or leave it out.                                                                                                                           |
| `sources` includes `concept`.                         | A `sources` list without `concept` doesn't use the glossary.                                                                                         |
| `entity_types` includes `Table`, `View`, or `Column`. | The concept source returns only these three.                                                                                                         |
| The term has an embedding from the current model.     | Search skips a term that another model embedded. Import again after the semantic KB changes its model.                                               |

### Fixing import errors

Use this table to fix the errors that you can get when you import a glossary, from a document or from OpenMetadata:

| Error (start of the message)                                                         | Cause                                                                                                                                   | Fix                                                                                                        |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `invalid vocabulary document: <field>: ...`                                          | The document has a problem.                                                                                                             | Fix the field that the message names. See [Writing the glossary document](#writing-the-glossary-document). |
| `role lacks USAGE on credential ...`                                                 | You can't use the model of the semantic KB.                                                                                             | Ask the owner of the credential to grant you `USAGE`.                                                      |
| `another concept import is already running for knowledge base '<kb>'`                | Another session imports into the same semantic KB.                                                                                      | Wait until that import ends, and run yours again.                                                          |
| `knowledge base '<kb>' has no term store`                                            | An extension upgrade couldn't create the term store of this semantic KB. It logged a `WARNING` that gives the reason.                   | Create the semantic KB again, or follow the command in the message.                                        |
| `permission denied to write the concepts of semantic knowledge base ...`             | You aren't a member of the owner role of the semantic KB.                                                                               | Ask an administrator to grant you the owner role of the semantic KB.                                       |
| `knowledge base '<kb>' has no OpenMetadata source ...`                               | You didn't attach the semantic KB.                                                                                                      | Call `aidb.semantic_kb_attach_openmetadata()`, and then fetch.                                             |
| `knowledge base '<kb>' has not fetched from OpenMetadata yet ...`                    | You called the import before the first fetch.                                                                                           | Call `aidb.semantic_kb_fetch_openmetadata()`, and import again when it returns `complete = true`.          |
| `the last OpenMetadata fetch of knowledge base '<kb>' (fetch <n>) is incomplete ...` | A call of the fetch failed. The message names the first three errors. The import would mark the terms that the fetch missed as deleted. | Fix the cause that the message names, fetch again, and import again when `complete` is `true`.             |
| `... has two payloads of <type> '<entity>' for fetch <n> ...`                        | An entity changed in OpenMetadata while the fetch ran.                                                                                  | Fetch again, and import again when `complete` is `true`.                                                   |

> **Note**
>
> Run the import in the default `READ COMMITTED` isolation level. In `REPEATABLE READ`, an import can fail with a duplicate-key or serialization error when another session imported into the same semantic KB.

### Fixing fetch errors

The fetch stops at the first failed call, and stores the failure in `errors`. Use this table to fix the common causes:

| Check                                                                                                         | What to do                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Confirm that the server is registered, and that its tool list has `search_metadata` and `get_entity_details`. | Call `aidb.refresh_mcp_tools('openmetadata')`, and check the tool list. Attach also refuses a server without both tools.                     |
| Confirm that you're a member of the role that registered the server.                                          | Ask an administrator, or run the fetch as the role that registered the server.                                                               |
| Confirm that the OpenMetadata host is in `aidb.egress_allowlist`.                                             | Add the host. An entry takes no port. See [Network egress](https://www.enterprisedb.com/docs/aidb/latest/install/configure/#network-egress). |
| Confirm that the bot token is valid and can read the glossaries.                                              | Check the environment variable that `headers_env` names.                                                                                     |
| Confirm that the glossary name is the name that OpenMetadata shows.                                           | Fix the name. To change the glossaries of a semantic KB, detach and attach again.                                                            |

## Limitations

Be aware of these limitations:

- A model that you replace under the same name isn't detected. The import embeds concepts again only when the name of the model changes.
- A database can have one OpenMetadata server.
- A semantic KB takes its glossary from one source. OpenMetadata is the only catalog that AIDB can fetch from.
- The fetch and the import are manual calls. AIDB doesn't run them on a schedule.
- A binding names its table and column. After you rename one in the database, fetch and import again.
- AIDB is tested with OpenMetadata 2.0.5. The read of related terms from OpenMetadata versions before 2.0 is tested with recorded answers only.
- A table or column that only the concept source returned doesn't update `last_referenced` in `aidb.semantic_kb_orphan_relationships`.
- WarehousePG replicates the tables of the term store, and the database doesn't enforce the foreign keys between them.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
