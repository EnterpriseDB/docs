---
title: Product compatibility
product: .NET Connector
version: 11.0.0.1
url: https://www.enterprisedb.com/docs/net_connector/latest/02_requirements_overview/
lastModified: 2026-12-17T14:35:09+05:30
---

# Product compatibility

The following sections detail the supported platforms and database versions for the EDB .NET Connector.

## Supported .NET versions

The .NET Connector supports the following runtime environments:

- .NET Framework 4.7.2, 4.8 and 4.8.1
- .NET 10 and .NET 11
- .NET Standard 2.0 and .NET Standard 2.1

Version compatibility for Entity Framework Core is strictly mapped to the EDB .NET Connector major version. Make sure that both components share the same major version (11.x, etc.) for supported operation.

> **Note**
>
> Unlike the upstream Npgsql community driver, the EDB .NET Connector retains support for .NET Framework 4.7.2+.

## Supported platforms

The EDB .NET Connector graphical installers are supported on the following Windows platforms:

64-bit Windows:

- Windows Server 2019 and 2022
- Windows 10 and 11

32-bit Windows:

- Windows 10

## Supported database server versions

This table lists the latest EDB .NET Connector versions and their supported corresponding EDB Postgres Advanced Server (EPAS) versions.

| EDB .NET Connector                                                                                   | EPAS 18 | EPAS 17 | EPAS 16 | EPAS 15 | EPAS 14 | EPAS 13 |
| ---------------------------------------------------------------------------------------------------- | ------- | ------- | ------- | ------- | ------- | ------- |
| [11.0.0.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/11.0.0.1_rel_notes/) | Y       | Y       | Y       | Y       | Y       | Y       |
| [10.0.1.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/10.0.1.1_rel_notes/) | Y       | Y       | Y       | Y       | Y       | Y       |
| [9.0.3.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/9.0.3.1_rel_notes/)   | Y       | Y       | Y       | Y       | Y       | Y       |
| [8.0.5.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/8.0.5.1_rel_notes/)   | N       | Y       | Y       | Y       | Y       | Y       |
| [8.0.2.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/8.0.2.1_rel_notes/)   | N       | N       | Y       | Y       | Y       | Y       |
| [7.0.6.2](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/7.0.6.2_rel_notes/)   | N       | N       | Y       | Y       | Y       | Y       |
| [7.0.6.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/7.0.6.1_rel_notes/)   | N       | N       | Y       | Y       | Y       | Y       |
| [7.0.4.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/7.0.4.1_rel_notes/)   | N       | N       | N       | Y       | Y       | Y       |
| [6.0.2.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/6.0.2.1_rel_notes/)   | N       | N       | N       | N       | Y       | Y       |
| [5.0.7.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/5.0.7.1_rel_notes/)   | N       | N       | N       | N       | N       | Y       |
| [4.1.6.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/4.1.6.1_rel_notes/)   | N       | N       | N       | N       | N       | Y       |
| [4.1.5.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/4.1.5.1_rel_notes/)   | N       | N       | N       | N       | N       | Y       |
| [4.1.3.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/4.1.3.1_rel_notes/)   | N       | N       | N       | N       | N       | Y       |
| [4.0.10.2](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/4.0.10.2_rel_notes/) | N       | N       | N       | N       | N       | N       |
| [4.0.10.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/4.0.10.1_rel_notes/) | N       | N       | N       | N       | N       | N       |
| [4.0.6.1](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/4.0.6.1_rel_notes/)   | N       | N       | N       | N       | N       | N       |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
