---
title: Installing and configuring the .NET Connector
product: .NET Connector
version: 11.0.0.1
url: https://www.enterprisedb.com/docs/net_connector/latest/04_installing_and_configuring_the_net_connector/
lastModified: 2026-12-17T14:35:09+05:30
---

# Installing and configuring the .NET Connector

<div id="installing_and_configuring_the_net_connector" class="registered_link"></div>

## Installing the .NET Connector

You can install the EDB .NET Connector using either the EDB installer or the installer from NuGet.org.

### Installing and configuring the .NET Connector from NuGet.org

#### Install NuGet package via command line

Launch a terminal from your solution folder and run:

```shell
dotnet add package EnterpriseDB.EDBClient
```

This command downloads and installs the EDB .NET Connector matching your .NET version. Your project is then ready to import the EDB .NET Connector namespace:

```shell
using EnterpriseDB.EDBClient;
```

You can find all the EDB .NET Connector satellite packages at [NuGet.org](https://www.nuget.org/profiles/EnterpriseDB).

For more information, see the [EDB .NET Connector Now Published on NuGet](https://www.enterprisedb.com/blog/improving-developer-experience-updated-edb-net-connector-now-published-nuget) blog post.

#### Install NuGet package via Visual Studio interface

1. Right-click your project or solution and select **Manage NuGet package**.
2. Search the package using `enterprisedb.edbclient` as the search text.
3. Select the EnterpriseDB.EDBClient package.
4. Select **Install** to proceed to package download and installation.

This command downloads and installs the EDB .NET Connector matching your .NET version. Your project is then ready to import the EDB .NET Connector namespace:

```text
using EnterpriseDB.EDBClient;
```

For more information, see the [EDB .NET Connector Now Published on NuGet](https://www.enterprisedb.com/blog/improving-developer-experience-updated-edb-net-connector-now-published-nuget) blog post.

### Installing the .NET Connector using EDB installer

You can use the EDB .NET Connector installer to add the .NET Connector to your system. The installer is available from [the EDB website](https://www.enterprisedb.com/software-downloads-postgres).

1. After downloading the installer, right-click the installer icon, and select **Run As Administrator**. When prompted, select an installation language and select **OK** to continue to the Setup window.

   ![The .NET Connector Installation wizard](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/net_connector/11.0.0.1/images/dotnet_installation_wizard.png)

2. Select **Next**.

   ![The Installation dialog box](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/net_connector/11.0.0.1/images/dotnet_installation_dialog.png)

3. Use the Installation Directory dialog box to specify the directory in which to install the connector. Select **Next**.

   ![The Ready to Install dialog box](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/net_connector/11.0.0.1/images/ready_to_install.png)

4. To start the installation, on the Ready to Install dialog box, select **Next**. Popups confirm the progress of the installation wizard.

   ![The installation is complete](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/net_connector/11.0.0.1/images/dotnet_installation_complete.png)

5. When the wizard informs you that it has completed the setup, select **Finish**.

You can also use StackBuilder Plus to add or update the connector on an existing EDB Postgres Advanced Server installation.

1. To open StackBuilder Plus, from the Windows **Apps** menu, select **StackBuilder Plus**.

   ![Starting StackBuilder Plus](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/net_connector/11.0.0.1/images/starting_stackbuilder_plus.png)

2. When StackBuilder Plus opens, follow the onscreen instructions.

3. From the Database Drivers node of the tree control, select the **EnterpriseDB.Net Connector** option.

   ![Selecting the Connectors installer](https://media.githubusercontent.com/media/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/net_connector/11.0.0.1/images/selecting_the_connectors_installer.png)

4. Follow the directions of the onscreen wizard to add or update an installation of an EDB Connector.

### Configuring the .NET Connector

For information about configuring the .NET Connector in each environment, see:

- **Referencing the Library Files.** [General configuration information](#referencing_the_library_files) applicable to all components.
- **.NET 10** and **.NET 11** Instructions for configuring for use with [.NET 10+](#setup_10).
- **.NET Framework 4.7.2** Instructions for configuring for use with [.NET framework 4.7.2](#net-framework-472).
- **.NET Framework 4.8** Instructions for configuring for use with [.NET Framework 4.8](#net-framework-48).
- **.NET Framework 4.8.1** Instructions for configuring for use with [.NET Framework 4.8.1](#net-framework-481).
- **.NET Standard 2.0** Instructions for configuring for use with [.NET Standard 2.0](#standard_setup_2_0).
- **.NET Standard 2.1** Instructions for configuring for use with [.NET Standard 2.1](#standard_setup_2_1).
- **.NET EntityFramework Core** Instructions for configuring for use with [.NET EntityFramework Core](#entity_setup).

#### Referencing the library files

<div id="referencing_the_library_files" class="registered_link"></div>

To reference library files with Microsoft Visual Studio:

1. In the Solution Explorer, select the project.
2. Select **Project > Add Reference**.
3. In the Add Reference dialog box, browse to select the appropriate library files.

Optionally, you can copy the library files to the specified location.

Before you can use an EDB .NET class, you must import the namespace into your program. Importing a namespace makes the compiler aware of the classes available in the namespace. The namespace is `EnterpriseDB.EDBClient`.

The method you use to include the namespace varies by the type of application you're writing. For example, the following command imports a namespace into an `ASP.NET` page:

```text
 <% import namespace="EnterpriseDB.EDBClient" %>
```

To import a namespace into a C# application, use:

```csharp
 using EnterpriseDB.EDBClient;
```

#### .NET framework setup

Each .NET version has specific setup instructions.

<div id="setup_10" class="registered_link"></div>

##### .NET 10

For .NET 10, the data provider installation path is:

`C:\Program Files\edb\dotnet\net10.0\`

You must add the following dependencies to your project:

`EnterpriseDB.EDBClient.dll`

Depending upon the type of application you use, you may be required to import the namespace into the source code. See [Referencing the library files](#referencing_the_library_files) for this and other information about referencing library files.

##### .NET Framework 4.7.2

For .NET Framework 4.7.2, the data provider installation path is:

`C:\Program Files\edb\dotnet\net472\`.

You must add the following dependency to your project. You may also need to add other dependencies from the same directory:

- `EnterpriseDB.EDBClient.dll`

Depending on your application type, you might need to import the namespace into the source code. See [Referencing the library files](#referencing_the_library_files) for this and the other information about referencing the library files.

##### .NET Framework 4.8

For .NET Framework 4.8, the data provider installation path is:

`C:\Program Files\edb\dotnet\net48\`.

You must add the following dependency to your project. You may also need to add other dependencies from the same directory:

- `EnterpriseDB.EDBClient.dll`

Depending on your application type, you might need to import the namespace into the source code. See [Referencing the library files](#referencing_the_library_files) for this and the other information about referencing the library files.

##### .NET Framework 4.8.1

For .NET Framework 4.8.1, the data provider installation path is:

`C:\Program Files\edb\dotnet\net481\`.

You must add the following dependency to your project. You may also need to add other dependencies from the same directory:

- `EnterpriseDB.EDBClient.dll`

Depending on your application type, you might need to import the namespace into the source code. See [Referencing the library files](#referencing_the_library_files) for this and the other information about referencing the library files.

<div id="standard_setup_2_0" class="registered_link"></div>

##### .NET Standard 2.0

For .NET Standard Framework 2.0, the data provider installation path is:

`C:\Program Files\edb\dotnet\netstandard2.0\`.

You must add the following dependencies to your project:

- `EnterpriseDB.EDBClient.dll`

- `System.Threading.Tasks.Extensions.dll`

- `System.Runtime.CompilerServices.Unsafe.dll`

- `System.ValueTuple.dll`

Depending on your application type, you might need to import the namespace into the source code. See [Referencing the library files](#referencing_the_library_files) for this and the other information about referencing the library files.

<div id="standard_setup_2_1" class="registered_link"></div>

##### .NET Standard 2.1

For .NET Standard Framework 2.1, the data provider installation path is `C:\Program Files\edb\dotnet\netstandard2.1\`.

The following shared library files are required:

- `EnterpriseDB.EDBClient.dll`

- `System.Memory.dll`

- `System.Runtime.CompilerServices.Unsafe.dll`

- `System.Text.Json.dll`

- `System.Threading.Tasks.Extensions.dll`

- `System.ValueTuple.dll`

Depending on your application type, you might need to import the namespace into the source code. See [Referencing the library files](#referencing_the_library_files) for this and the other information about referencing the library files.

<div id="entity_setup" class="registered_link"></div>

##### .NET Entity Framework Core

To configure the .NET Connector for use with Entity Framework Core, the data provider installation path is:

`C:\Program Files\edb\dotnet\EF.Core\EFCore.PG\net11.0`
The following shared library file is required:

- `EnterpriseDB.EDBClient.EntityFrameworkCore.PostgreSQL.dll`

See [Referencing the library files](#referencing_the_library_files) for information about referencing the library files.

The following NuGet packages are required:

- `Microsoft.EntityFrameworkCore.Design`

- `Microsoft.EntityFrameworkCore.Relational`

- `Microsoft.EntityFrameworkCore.Abstractions`

For usage information about Entity Framework Core, see the [Microsoft documentation](https://learn.microsoft.com/en-us/ef/core/).

**Prerequisite**

To open a command prompt:

Select **Tools > Command Line > Developer Command Prompt**.

Install dotnet-ef (using the command prompt),

`dotnet tool install --global dotnet-ef`

**Sample project**

Create a new Console Application based on .NET 11.0.

Add Reference to the following EDB assemblies:

- `EnterpriseDB.EDBClient.EntityFrameworkCore.PostgreSQL.dll`

- `EnterpriseDB.EDBClient.dll`

Add the following NuGet packages:

- `Microsoft.EntityFrameworkCore.Design`

- `Microsoft.EntityFrameworkCore.Relational`

- `Microsoft.EntityFrameworkCore.Abstractions`

**Database-first scenario**

Issue the following command to create model classes corresponding to all objects in the specified database:

```text
dotnet ef dbcontext scaffold Host=<HOST>;Database=<DATABASE>;Username=<USER>;Password=<PASSWORD>;Port=<PORT> EnterpriseDB.EDBClient.EntityFrameworkCore.PostgreSQL -o Models
```

**Code-first scenario**

Add code for defining a DbContext and create, read, update, and delete operations.

For more details, see the Microsoft documentation.

Issue the following commands to create the initial database and tables:

```text
  dotnet ef migrations add InitialCreate --context BloggingContext

  dotnet ef database update --context BloggingContext
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
