---
title: WarehousePG Backup DD Boost plugin release notes
description: Release notes for the WarehousePG Backup DD Boost plugin (whpg-backup-ddboost-plugin).
product: WarehousePG Backup and Restore
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-backup/release_notes/ddboost-plugin_rel_notes/
lastModified: 2026-12-14T16:55:22Z
---

# WarehousePG Backup DD Boost plugin release notes

The WarehousePG Backup DD Boost plugin (`whpg-backup-ddboost-plugin`) is versioned separately from WarehousePG Backup and Restore. The documentation describes the latest version of the plugin.

| Version                       | Release date     |
| ----------------------------- | ---------------- |
| [1.0.1](#dd-boost-plugin-101) | 10 December 2026 |
| [1.0.0](#dd-boost-plugin-100) | 1 October 2026   |

## DD Boost plugin 1.0.1

Released: 10 December 2026

DD Boost plugin 1.0.1 includes enhancements, changes, and bug fixes.

### Enhancements

- Added the `backups_subdir` option to the plugin configuration file, which determines whether the `backups/` directory is part of the directory path for backup sets. See [Choosing the backup set layout](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-backup/ddboost-plugin/#choosing-the-backup-set-layout).

### Changes

- `delete_backup` now fails, without deleting anything, when the backup set exists but the `backups_subdir` value doesn't match how it's stored, with or without the `backups/` directory level. The error names the value to use. Previously, it reported `already deleted`.

### Bug fixes

- You can now restore backup sets stored without the `backups/` directory level, for example sets created by a different DD Boost plugin, by setting `backups_subdir: "off"`. See [Choosing the backup set layout](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-backup/ddboost-plugin/#choosing-the-backup-set-layout).

## DD Boost plugin 1.0.0

Released: 1 October 2026

Initial release of the DD Boost plugin. It lets `gpbackup` and `gprestore` back up and restore WarehousePG tables directly to a Dell PowerProtect Data Domain appliance over DD Boost. See [Backing up to Dell Data Domain](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-backup/ddboost-plugin/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
