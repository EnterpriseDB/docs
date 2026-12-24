---
title: Known limitations
description: Lists the known limitations of WarehousePG Support.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/overview/known_limitations/
lastModified: 2026-12-15T14:27:59Z
---

# Known limitations

- **A changed `log_directory` isn't followed.** The utility reads logs only from the directory that the `log_directory` configuration parameter is set to when you run it. If you changed the parameter, it doesn't collect logs written to the previous directory.
- **`-mask all` can't recognize every sensitive value.** See [Data that stays unmasked](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#data-that-stays-unmasked).
- **With `-mask ip` or `-mask pii`, `manifest.json`, the run log, and file and folder names aren't masked.** Host names, and addresses given with `-h`, stay readable in all of them. [`-mask all`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/#masking-everything) masks host names and addresses in `manifest.json`, the run log, and file and folder names. Values you type on the command line, such as the one for `-cluster-name`, stay readable in `manifest.json` and the run log.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
