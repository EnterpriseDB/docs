---
title: Identifier functions
product: EDB Postgres Advanced Server
version: "18"
url: https://www.enterprisedb.com/docs/epas/latest/reference/sql_reference/03_functions_and_operators/13_identifier_functions/
lastModified: 2025-11-25T20:39:04+05:30
---

# Identifier functions

<div id="identifier_functions" class="registered_link"></div>

Identifier functions that information about the instance and session.

## SYS\_GUID

The `SYS_GUID` function generates and returns a globally unique identifier. The identifier takes the form of 16 bytes of `RAW` data. The `SYS_GUID` function is based on the `uuid-ossp` module to generate universally unique identifiers. The signature is:

```sql
SYS_GUID()
```

### Example

This example adds a column to the table `EMP`, inserts a unique identifier, and returns a `16-byte RAW` value:

```sql
edb=# CREATE TABLE EMP(C1 RAW (16) DEFAULT SYS_GUID() PRIMARY KEY, C2 INT);
CREATE TABLE
edb=# INSERT INTO EMP(C2) VALUES (1);
INSERT 0 1
edb=# SELECT * FROM EMP;
```

```output title="Output"
                 c1                 | c2
------------------------------------+----
 \xb944970d3a1b42a7a2119265c49cbb7f |  1
(1 row)
```

## USERENV

The `USERENV` function retrieves information about the current session. The signature is:

```sql
USERENV(<parameter>)
```

The `parameter` specifies a value to return from the current session. The table shows the possible `parameter` values.

| Parameter  | Description                                                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `ISDBA`    | Returns `TRUE` if the current user has DBA privileges, otherwise `FALSE`.                                                    |
| `LANGUAGE` | The language, territory, and character set of the current session in the following format: `language_territory.characterset` |
| `LANG`     | The ISO abbreviation for the language name, a short name for the existing `LANGUAGE` parameter.                              |
| `SID`      | The current session identifier.                                                                                              |
| `TERMINAL` | The current session's operating system terminal identifier.                                                                  |

### Examples

This example returns the `ISDBA` parameter of the current session:

```sql
edb=# SELECT USERENV('ISDBA') FROM DUAL;   
```

```output title="Output"
 userenv 
---------
 TRUE
(1 row)
```

This example returns the `LANG` parameter of the current session:

```sql
edb=# SELECT USERENV('LANG') FROM DUAL; 
```

```output title="Output"
 userenv 
---------
 en
(1 row)
```

This example returns the `LANGUAGE` parameter of the current session:

```sql
edb=# SELECT USERENV('LANGUAGE') FROM DUAL;
```

```output title="Output"
      userenv      
-------------------
 English_USA.UTF-8
(1 row)
```

This example returns the `TERMINAL` identifier:

```sql
edb=# SELECT USERENV('TERMINAL') FROM DUAL; 
```

```output title="Output"
 userenv 
---------
 [local]
(1 row)
```

This example returns the `SID` number of the current session:

```sql
edb=# SELECT USERENV('SID') FROM DUAL;  
```

```output title="Output"
 userenv 
---------
 56867
(1 row)
```

## SYS\_CONTEXT

The `SYS_CONTEXT` function returns the value of a `parameter` associated with the context `namespace` in the current session. The signature is:

```sql
SYS_CONTEXT(<namespace>, <parameter>)
```

Or

```sql
SYS_CONTEXT(<userenv>, <parameter>)
```

### Parameters

`namespace`

`namespace` can be any named context. `USERENV` is a built-in context that shows information about the current session.

`parameter`

The `parameter` is a defined attribute of a namespace. The following table lists predefined attributes of the `USERENV` namespace.

| Parameter  | Description                                                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `ISDBA`    | Returns `TRUE` if the current user has DBA privileges, otherwise `FALSE`.                                                    |
| `LANGUAGE` | The language, territory, and character set of the current session in the following format: `language_territory.characterset` |
| `LANG`     | The ISO abbreviation for the language name, a short name for the existing `LANGUAGE` parameter.                              |
| `SID`      | The current session identifier.                                                                                              |
| `TERMINAL` | The current session's operating system terminal identifier.                                                                  |

### Examples

In these examples, the built-in `USERENV` namespace is used with the `SYS_CONTEXT` function.

This example returns the `ISDBA` parameter of the current session:

```sql
edb=# SELECT SYS_CONTEXT('USERENV','ISDBA') AS ISDBA FROM DUAL;
```

```output title="Output"
 isdba 
-------
 TRUE
(1 row)
```

This example returns the `LANG` parameter of the current session:

```sql
edb=# SELECT SYS_CONTEXT('USERENV','LANG') AS LANG FROM DUAL;
```

```output title="Output"
 lang 
------
 en
(1 row)
```

This example returns the `LANGUAGE` parameter of the current session:

```sql
edb=# SELECT SYS_CONTEXT('USERENV','LANGUAGE') AS LANGUAGE FROM DUAL;
```

```output title="Output"
     language      
-------------------
 English_USA.UTF-8
(1 row)
```

This example returns the `TERMINAL` identifier:

```sql
edb=# SELECT SYS_CONTEXT('USERENV','TERMINAL') AS TERMINAL FROM DUAL;
```

```output title="Output"
 terminal 
----------
 [local]
(1 row)
```

This example returns the `SID` number of the current session:

```sql
edb=# SELECT SYS_CONTEXT('USERENV','SID') AS SID FROM DUAL;
```

```output title="Output"
  sid  
-------
 56867
(1 row)
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
