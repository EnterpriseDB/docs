---
title: Always On Silver
product: EDB Postgres Distributed (PGD)
version: 4.4.2
url: https://www.enterprisedb.com/docs/pgd/4.4/architectures/silver/
lastModified: 2025-08-21T21:25:27Z
---

# Always On Silver

The Always On Silver architecture includes the following:

- Three BDR data nodes
- Two HARP-Proxy nodes
- Barman offsite (offsite is optional but recommended)

BDR and HARP nodes should be spread across AZs. Barman can be located in location A.

![Always On Silver architecture](https://media.githubusercontent.com/media/EnterpriseDB/docs/94e1d6fca8a15d45815f1bfe995bae8749b0b597/product_docs/docs/pgd/4.4/images/silver.png)

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
