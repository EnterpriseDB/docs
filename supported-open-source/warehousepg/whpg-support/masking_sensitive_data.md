---
title: Masking sensitive data
description: Learn how to mask passwords, IP addresses, personal data, statement values, and object names in a WarehousePG Support bundle, and how to write your own masking rules.
product: Supported Open Source
url: https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/masking_sensitive_data/
lastModified: 2026-12-15T14:27:59Z
---

# Masking sensitive data

WarehousePG Support can replace sensitive values in a bundle before you send it to EDB Support. Masking can't recognize every sensitive value, so review a masked bundle before you send it.

> **Note**
>
> Compressed logs, such as `.gz`, `.bz2`, `.xz`, and `.zst` files, aren't masked, and the utility warns you when it adds one to the bundle. Unpack them before the run so the utility can mask them.

## Choosing what to mask

- **No `-mask` option.** WarehousePG Support always masks passwords and other secrets that follow a known key, such as `password=`, in configuration files, command output, the `pg_settings` output, and the logs of the cluster management utilities. [Server logs are collected unchanged](#collecting-without-masking).
- **`-mask ip`.** Masks [IP addresses and ports](#masking-ip-addresses), in every file.
- **`-mask pii`.** Masks [personal data](#masking-personal-data) with a recognizable format, such as email addresses, card numbers, identity numbers, phone numbers, and AWS access key IDs, in every file.
- **`-mask all`.** Masks everything `ip` and `pii` mask, [the string values in logged SQL statements, and the names you gave to databases, tables, columns, roles, hosts, and other objects](#masking-everything).
- **`-mask all,./rules`.** Masks the same data, and the values that your own [rules file](#writing-masking-rules) names.

You can combine options, as in [`-mask ip,pii`](#masking-ip-addresses-and-personal-data). For the `-mask` syntax, see the [`whpg-support` reference](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/whpg-support/#options).

A masked value becomes a masked name such as `msk-3fa91c20`. The same value always gets the same masked name, in every file, so you can still follow one host or one table through the logs. The utility writes what the masked names stand for to a [map file](#inspecting-the-masked-output), `<bundle name>.mask-map.txt`, next to the bundle and never inside it. Two different values can share a masked name, which becomes likely above about 80,000 different values. The [map file](#inspecting-the-masked-output) lists two names or addresses that share a masked name together.

## Masking server logs

Mask the logs you collect to replace sensitive values before you share the bundle. For example, a server log on the host holds the following statement, which contains a table name, a number, a person's name, an email address, a phone number, and an IP address:

```text
statement: insert into hr.staff values (1042, 'Alice Chen', 'alice@example.com', '415-555-1234', '10.9.8.7')
```

### Collecting without masking

Collect without `-mask` to keep server logs unchanged, so the line in the bundle matches the line on the host.

```bash
whpg-support log_collector
```

The line in the bundle reads as follows:

```text
insert into hr.staff values (1042, 'Alice Chen', 'alice@example.com', '415-555-1234', '10.9.8.7')
```

WarehousePG Support still masks passwords in other files. For example, a cluster management utility logs the line `plugin config: password=Sup3rS3cret`. Without any `-mask` option, the line in the bundle reads as follows:

```text
plugin config: password=********
```

### Masking IP addresses

Use `-mask ip` to mask the IP address, `10.9.8.7`.

```bash
whpg-support log_collector -mask ip
```

The line in the bundle reads as follows:

```text
insert into hr.staff values (1042, 'Alice Chen', 'alice@example.com', '415-555-1234', 'msk-2b5b985c')
```

### Masking personal data

Use `-mask pii` to mask the email address and the phone number, because each has a recognizable format. The person's name has no format, so it stays, and so does the IP address.

```bash
whpg-support log_collector -mask pii
```

The line in the bundle reads as follows:

```text
insert into hr.staff values (1042, 'Alice Chen', 'msk-de9a664d', 'msk-197003f6', '10.9.8.7')
```

### Masking IP addresses and personal data

Use `-mask ip,pii` to mask the IP address, the email address, and the phone number.

```bash
whpg-support log_collector -mask ip,pii
```

The line in the bundle reads as follows:

```text
insert into hr.staff values (1042, 'Alice Chen', 'msk-de9a664d', 'msk-197003f6', 'msk-2b5b985c')
```

### Masking everything

Use `-mask all` to mask the table name, because it's a name in the catalog, and the person's name, because it's a string in a statement. It masks the email address, the phone number, and the IP address too. The number stays, because numbers stay unmasked. The schema `hr` stays too, because the server uses `hr` as a word of its own.

```bash
whpg-support log_collector -mask all
```

The line in the bundle reads as follows:

```text
insert into hr.msk-003d0a83 values (1042, 'msk-87e33c64', 'msk-8bdd2034', 'msk-f0bf9031', 'msk-56507bab')
```

With `-mask all`, host names are masked outside the collected files too. The [bundle's name and each host's folder](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/), [`manifest.json`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/#manifest-file), and the run log show the host's masked name.

### Limiting the names to read

Limit the names that `-mask all` reads when reading the catalog takes too long.

Use `-fast` to skip the catalog. The utility still masks host names, and a role and a database that a log record names, along with everything else `-mask all` masks except catalog names. Tables, columns, schemas, and similar objects stay readable, in statements too.

```bash
whpg-support log_collector -mask all -fast
```

Use `-names-in` to read the names of schemas, tables, columns, and similar objects only in the databases you name. The utility still masks every database name, every role name, and host names. Objects in the other databases stay readable, unless a named database has the same name.

```bash
whpg-support log_collector -mask all -names-in db1,db2
```

Neither option changes anything without `-mask all`, and `-names-in` changes nothing with `-fast` or when the coordinator is stopped. A dry run shows the effect in its `Masking:` line.

## Writing masking rules

Use a rules file to mask [data the utility doesn't recognize](#data-that-stays-unmasked) or to exclude specific values from masking. Give the path of the file to `-mask`, alone or with other masks. Write the path with a slash, such as `./rules`, so the utility doesn't read it as a mask name. For example, run the following command:

```bash
whpg-support log_collector -mask all,./rules
```

The file `./rules` can hold the following rules:

```text
# never mask this
unmask: etl_batch
# always mask these
mask: acme
mask: /CUST-[0-9]{6}/
```

The `unmask: etl_batch` rule keeps the word `etl_batch` readable. The `mask: acme` rule masks the word `acme`, in upper or lower case. The `mask: /CUST-[0-9]{6}/` rule masks `CUST-` followed by six digits, such as `CUST-104233`.

A rules file works as follows:

- A rules file holds one rule on each line. The utility reads the file only when you give its path to `-mask`.
- A rule is a word or a regular expression between two slashes. A word matches as a whole word in any case. An expression matches as written, in the [syntax of the Rust `regex` crate](https://docs.rs/regex/latest/regex/#syntax).
- `mask:` replaces every match with a masked name, in every collected text.
- `unmask:` keeps a value that a mask is about to replace. When a `mask:` rule and an `unmask:` rule apply to the same text, the utility doesn't mask it.
- To replace only part of a match, name that part with a group called `mask`. For example, `mask: /token=(?<mask>\S+)/` keeps `token=` and replaces what follows.
- Look-around and back-references aren't supported. To ignore case, start the expression with `(?i)`.

If the utility can't read the file, or a line isn't a rule, the run stops with exit code 2 before it collects anything. To check your rules first, add [`-dryrun`](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/#previewing-a-collection), which prints the rules as the utility read them.

### Rule examples

**Mask a word.** With `-mask all`, the schema `hr` and the column `status` stay, because the server uses both words itself. Two word rules mask them:

```text
mask: hr
mask: status
```

```text
-mask all:           select id, name, status, msk-6b97e407 from hr.msk-83dbdc88
-mask all,./rules:   select id, name, msk-e68b0c73, msk-6b97e407 from msk-cf843688.msk-83dbdc88
```

**Mask a format of your own.** `-mask pii` doesn't know a Korean resident registration number or a Korean mobile number. Two expressions describe them:

```text
mask: /\b[0-9]{6}-[1-4][0-9]{6}\b/
mask: /\b01[016789]-[0-9]{3,4}-[0-9]{4}\b/
```

```text
-mask ip,pii:           Report sent to msk-a54bbe0c, id 900101-1234567, tel 010-1234-5678
-mask ip,pii,./rules:   Report sent to msk-a54bbe0c, id msk-880d792a, tel msk-4ee3fac3
```

**Mask only part of a match.** The group called `mask` is the part that is replaced, so the key stays readable:

```text
mask: /(?i)(?:token|api_key|pwd)=(?<mask>\S+)/
```

```text
no -mask:        plugin config: token=Sup3rS3cret api_key=Sup3rS3cret pwd=Sup3rS3cret
-mask ./rules:   plugin config: token=msk-a6cefa0f api_key=msk-a6cefa0f pwd=msk-a6cefa0f
```

**Keep a value readable.** With `-mask all`, a date in a string is a value and gets a masked name. An `unmask:` rule keeps such dates:

```text
unmask: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/
```

```text
-mask all:           select 'msk-d277ac3b'::date, 'msk-7938dbb1'
-mask all,./rules:   select '2026-12-05'::date, 'msk-7938dbb1'
```

### Data that stays unmasked

`-mask all` can't recognize every sensitive value, so some data stays unmasked in the bundle. To mask it, add a rule to your rules file.

| What stays                                                                                          | With `-mask all`                                  | Rule to add to the rules file                 | With `-mask all,./rules`                            |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------- | --------------------------------------------------- |
| A name that isn't in the catalog, such as a dropped table.                                          | `select * from hr.stg_20261130`                   | `mask: stg_20261130`                          | `select * from hr.msk-f2941023`                     |
| A name that's also a word the server uses, such as `id`, `name`, `status`, or a schema called `hr`. | `select name from hr.msk-003d0a83`                | `mask: hr`                                    | `select name from msk-85a09959.msk-003d0a83`        |
| A name that's also a plain word, outside a statement.                                               | `permission denied for table users`               | `mask: users`                                 | `permission denied for table msk-f0bc67d4`          |
| A number.                                                                                           | `where msk-124478cb = 4155551234`                 | `mask: /\b[0-9]{10}\b/`                       | `where msk-124478cb = msk-b1bef23b`                 |
| A value outside a statement, such as a person's name in a utility's log.                            | `Backing up table hr.msk-003d0a83 for Alice Chen` | `mask: /Alice Chen/`                          | `Backing up table hr.msk-003d0a83 for msk-38a0cdd0` |
| A host that isn't in the cluster.                                                                   | `host dev etl ldap.corp.example.com md5`          | `mask: /[a-z0-9.-]+\.corp\.example\.com/`     | `host dev etl msk-20a55a6e md5`                     |
| A secret after a key the utility doesn't know, with any `-mask` option or without.                  | `plugin config: token=Sup3rS3cret`                | `mask: /(?i)(?:token\|api_key)=(?<mask>\S+)/` | `plugin config: token=msk-fcd2c414`                 |

The exceptions to the first row are a role and a database that a log record names. `-mask all` masks them in every file, even when the catalog doesn't hold them, such as a dropped role or the user of a failed login.

The utility also leaves the following names readable, and a rule can mask each one.

- A name with no letter in it, such as a database called `7-6-1`. Masking it would change the same digits in every number, date, and version.
- A name inside a longer word.
- A name that comes with an extension.

Loopback addresses, `0.0.0.0`, and netmasks, such as `127.0.0.1` and `255.255.255.0`, stay unmasked, because they name no host. They need no rule.

A word rule masks the word wherever it stands, not only where it's a name. For example, `mask: hr` masks `hr` in messages and in other files too.

To keep statements out of the bundle entirely, [leave out the server logs](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/collecting_diagnostics/#leaving-items-out) with `-exclude server_logs`.

When the [coordinator is stopped](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/advanced_scenarios/#collecting-when-the-coordinator-is-stopped), the utility can't read names from the catalog. In this scenario, `-mask all` masks the strings in statements, the names of hosts, and a role and a database that a log record names, and no other name. The utility prints a warning, and `masked` in `manifest.json` lists `host_names` where it otherwise lists `names`. To mask the other names, collect again when the coordinator is running, or name them in a [rules file](#writing-masking-rules).

## Inspecting the masked output

Review the bundle before you attach it to your support case.

- **Logs.** Open a log from the bundle and look for masked names where the original values were.

- **Manifest.** `manifest.json` counts what masking replaced in `mask_hits`. With `-mask all`, `mask_check` reports how many names that should be masked are still readable, and its `leftover` count should be 0. See [Bundle contents](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/whpg-support/reference/bundle/#manifest-file).

  To print the fields without unpacking the bundle, run the following command:

  ```bash
  tar xzOf whpg-support_msk-1f7318db_20261205_063216.tar.gz --wildcards "*/manifest.json"
  ```

  ```output title="Output"
  ...
    "mask_check": {
      "leftover": 0
    },
    "mask_hits": {
      "col": 5,
      "db": 13,
      "host": 2333,
      "idx": 1,
      "ip": 49,
      "port": 79,
      "role": 1,
      "str": 1135,
      "tbl": 6
    },
  ...
  ```

  A `leftover` of 0 means the utility found no name that should be masked still readable. The `mask_hits` field counts the replacements for each kind of value, repeats included. In the example, `str` counts masked strings in statements, and `db`, `tbl`, and `col` count masked database, table, and column names.

- **Map file.** `<bundle name>.mask-map.txt` lists the addresses, ports, names, hosts, and rule matches that the masked names stand for. It never lists personal data or statement values. When two names or addresses share a masked name, the file lists them together. Send it only if EDB Support needs the real values. If your rules mask secrets, the file holds those secrets, so never send it.

- **Salt file.** The utility computes every masked name from `~/.whpg-support/salt`, which it creates the first time you use `-mask`. Keep the file, and keep it private. With the same salt, a value gets the same masked name in every bundle. To share masked names between hosts or users, copy the file by hand.

Masking never stops a collection, except when the rules file or the salt file can't be used. For anything else that masking couldn't do, the utility prints a warning and records it in `manifest.json`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
