---
title: API reference
product: .NET Connector
version: 11.0.0.1
url: https://www.enterprisedb.com/docs/net_connector/latest/18_api_reference/
lastModified: 2026-12-17T14:35:09+05:30
---

# API reference

For information about using the API, see the [Npgsql documentation](http://www.npgsql.org/doc/api/Npgsql.html).

Usage notes:

- When using the API, replace references to `Npgsql` with `EnterpriseDB.EDBClient`.
- When referring to classes, replace `Npgsql` with `EDB`. For example, use the `EDBBinaryExporter` class instead of the `NpgsqlBinaryExporter` class.
- To find the Npgsql API version that was included with a specific EDB .NET release, see the [EDB .NET release notes](https://www.enterprisedb.com/docs/net_connector/latest/release_notes/). The release notes specify the upstream Npgsql version that was merged. The version information is important because the available API features can vary between versions.

## Transaction options

Starting with version 11.0.0.1, you can start a read-only or deferrable transaction by passing an `EDBTransactionOptions` value to `EDBConnection.BeginTransaction` or `EDBConnection.BeginTransactionAsync`. The options are sent as part of the `BEGIN` command, so no extra round trip to the server is needed.

| Option                             | Description                                                                                                                                                                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EDBTransactionOptions.None`       | No additional options. This is the default.                                                                                                                                                                                                 |
| `EDBTransactionOptions.ReadOnly`   | The transaction can't modify data. Corresponds to `READ ONLY`.                                                                                                                                                                              |
| `EDBTransactionOptions.Deferrable` | Lets the server wait for a point in time when no conflicts can occur before it starts the transaction. This has an effect only when the transaction is also `ReadOnly` and uses `IsolationLevel.Serializable`. Corresponds to `DEFERRABLE`. |

You can combine the options:

```csharp
await using var transaction = await connection.BeginTransactionAsync(
    IsolationLevel.Serializable,
    EDBTransactionOptions.ReadOnly | EDBTransactionOptions.Deferrable);

// your read-only queries here
await transaction.CommitAsync();
```

## Dependency injection

Starting with version 11.0.0.1, the dependency injection extension methods are part of the `EnterpriseDB.EDBClient` package. The separate `EnterpriseDB.EDBClient.DependencyInjection` package is no longer published. The methods stay in the `Microsoft.Extensions.DependencyInjection` namespace.

| Method                          | Description                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `AddEDBDataSource`              | Registers an `EDBDataSource` and an `EDBConnection` in the service collection.                            |
| `AddEDBSlimDataSource`          | Same as `AddEDBDataSource`, but without the plugins and type mappings that depend on reflection.          |
| `AddMultiHostEDBDataSource`     | Registers a multi-host data source.                                                                       |
| `AddMultiHostEDBSlimDataSource` | Same as `AddMultiHostEDBDataSource`, but without the plugins and type mappings that depend on reflection. |

By default, the data source is registered as a singleton and the connection as transient. Each method has overloads that let you configure the `EDBDataSourceBuilder`, change the lifetimes, or register the data source with a service key.

```csharp
using EnterpriseDB.EDBClient;
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddEDBDataSource(connectionString);

await using var provider = services.BuildServiceProvider();
await using var connection = provider.GetRequiredService<EDBConnection>();
await connection.OpenAsync();
```

If you referenced the `EnterpriseDB.EDBClient.DependencyInjection` package, remove that reference when upgrading.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
