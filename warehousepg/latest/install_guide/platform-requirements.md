---
title: Platform Requirements
product: WarehousePG
version: "7.7"
url: https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/platform-requirements/
lastModified: 2026-12-18T14:48:23Z
---

# Platform Requirements

This topic describes the WarehousePG 7 platform and operating system software requirements for deploying the software to on-premise hardware, or to public cloud services such as AWS, GCP, or Azure.

<a id="operating-systems"></a>

## Operating System Requirements

WarehousePG 7 is supported on the following operating system platforms, for major versions 8 and 9 only:

- Red Hat Enterprise Linux 64-bit 8.7 or later in the 8.x and 9.x release series
- Oracle Linux 64-bit 8.7 or later in the 8.x and 9.x release series, using the Red Hat Compatible Kernel (RHCK)
- Rocky Linux 8.7 or later in the 8.x and 9.x release series

> **Note**
>
> Starting with WarehousePG 7.6.0, WarehousePG also supports the ppc64le (64-bit little-endian PowerPC) architecture.

> **Note**
>
> If you use endpoint security software on your WarehousePG hosts, it may affect your database performance and stability. See [About Endpoint Security Software](https://www.enterprisedb.com/docs/warehousepg/latest/security_guide/#endpoint_security) for more information.

> **Warning**
>
> A kernel issue in Red Hat Enterprise Linux 8.5 and 8.6 can cause I/O freezes and synchronization problems with XFS filesystems. This issue is fixed in RHEL 8.7. See [RHEL8: xfs\_buf deadlock between inode deletion and block allocation](https://access.redhat.com/solutions/6984334).

WarehousePG server supports TLS version 1.2 and TLS version 1.3 on RHEL/CentOS systems.

<a id="topic_i4k_nlx_zgb"></a>

### Software Dependencies

WarehousePG 7 requires the following software packages on RHEL systems. The packages are installed automatically as dependencies when you install the WarehousePG RPM package):

- apr
- apr-util
- bash
- bzip2
- curl
- iproute
- krb5-devel
- libcgroup-tools
- libcurl
- libevent
- libuuid
- libuv
- libxml2
- libyaml
- libzstd
- openldap
- openssh
- openssh-client
- openssh-server
- openssl
- openssl-libs
- perl
- python3
- python3-psycopg2
- python3-psutil
- python3-pyyaml
- python3.11
- python3.11-devel
- readline
- rsync
- sed
- tar
- which
- zip
- zlib

WarehousePG 7 client software requires these operating system packages:

- apr
- bzip2
- libedit
- libyaml
- libevent
- libzstd
- openssh
- python3
- python3-psycopg2
- python3-psutil
- python3-pyyaml
- zlib

> **Important** SSL is supported only on the WarehousePG coordinator host system. It cannot be used on the segment host systems.

> **Important** For all WarehousePG host systems, if SELinux is enabled in `Enforcing` mode then the WarehousePG process and users can operate successfully in the default `Unconfined` context. If increased confinement is required, then you must configure SELinux contexts, policies, and domains based on your security requirements, and test your configuration to ensure there is no functionality or performance impact to WarehousePG. Similarly, you should either deactivate or configure firewall software as needed to allow communication between WarehousePG hosts. See [Deactivate or Configure SELinux](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/config_os/).

<a id="topic_xbl_mkx_zgb"></a>

### Java

WarehousePG 7 supports these Java versions for PL/Java:

- Open JDK 8, Open JDK 11, or Open JDK 17, available from [Eclipse Adoptium](https://adoptium.net)
- Oracle JDK 8, Oracle JDK 11, or Oracle JDK 17

PXF supports Java 8 and Java 11 only.

<a id="topic_xbl_mkx_python"></a>

### Python

WarehousePG uses the system default `python3` for the WarehousePG management utilities, and `python3.11` for the [PL/Python module](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/analytics/procedural_languages/pl_python/). For most of the supported OS versions, the system default `python3` is `python3.9`. If you are installing WarehousePG on Rocky Linux 8, the default `python3` version included is `python3.6`. You may want to unify the `python3` versions to `python3.11` by running the following commands:

```
sudo yum install python3.11 python3.11-devel python3.11-psycopg2 python3.11-pyyaml python3.11-psutil
sudo update-alternatives set python3 /usr/bin/python3.11
sudo update-alternatives set python /usr/bin/python3.11
```

<a id="topic31"></a>

## WarehousePG Tools and Extensions Compatibility

<a id="topic32"></a>

### Client Tools

The WarehousePG 7 Clients tool package is supported on the following platforms:

- Red Hat Enterprise Linux x86\_64 8.x and 9.x
- Oracle Linux 64-bit 8.x and 9.x, using the Red Hat Compatible Kernel (RHCK)
- Rocky Linux 8.x and 9.x
- Windows 10 (64-bit)
- Windows 8 (64-bit)
- Windows Server 2012 (64-bit)
- Windows Server 2012 R2 (64-bit)
- Windows Server 2008 R2 (64-bit)

The WarehousePG 7 Clients package includes the client and loader programs plus database/role/language commands. Refer to WarehousePG Client and Loader Tools Package  for installation and usage details of the WarehousePG 7 Client tools.

<a id="topic_eyc_l2h_zz"></a>

### Extensions

This table lists the versions of the WarehousePG Extensions that are compatible with this release of WarehousePG 7.

| Component                                                                                                                                                                  | Package Version | Additional Information                                                                                                                                           |   |   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | - | - |
| [PL/Java](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/analytics/procedural_languages/pl_java/)                                                        | 1.5.0           | Supports Java 8, 11, and 17.                                                                                                                                     |   |   |
| [PL/R](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/analytics/procedural_languages/pl_r/)                                                              | 8.3.0.16        | R 4.5.1                                                                                                                                                          |   |   |
| [MADlib Machine Learning](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/additional/madlib/)                                               | 2.1.0           | Support matrix at [MADlib FAQ](https://cwiki.apache.org/confluence/display/MADLIB/FAQ#FAQ-Q1-2WhatdatabaseplatformsdoesMADlibsupportandwhatistheupgradematrix?). |   |   |
| [PostGIS Spatial and Geographic Objects](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/analytics/postGIS/)                                              | 3.3.2           |                                                                                                                                                                  |   |   |
| [Python 3.11 Data Science Module Package](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/additional_modules/external_components/install_python_dsmod/) | 1.2             |                                                                                                                                                                  |   |   |
| [R Data Science Library Package](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/additional_modules/external_components/install_r_dslib/)               | 2.0.2           |                                                                                                                                                                  |   |   |

For information about the Oracle Compatibility Functions, see [Oracle Compatibility Functions](https://www.enterprisedb.com/docs/supported-open-source/warehousepg/extensions/bundled/orafce_ref/).

These WarehousePG extensions are installed with WarehousePG

- Fuzzy String Match Extension
- PL/Python Extension
- pgcrypto Extension

<a id="topic_tnl_3mx_zgb"></a>

## Hardware Requirements

The following table lists minimum recommended specifications for hardware servers intended to support WarehousePG on Linux systems in a production environment. All host servers in your WarehousePG cluster must have the same hardware and software configuration. WarehousePG also provides hardware build guides for its certified hardware platforms. Work with a WarehousePG clusters Engineer to review your anticipated environment to ensure an appropriate hardware configuration for WarehousePG.

| Requirement             | Specification                                                                                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Minimum CPU             | Any x86\_64 compatible CPU                                                                                                                                                                                                           |
| Minimum Memory          | 16 GB RAM per server                                                                                                                                                                                                                 |
| Disk Space Requirements | <ul><li>150MB per host for WarehousePG installation</li><li>Approximately 300MB per segment instance for metadata</li><li>Cap disk capacity at 70% full to accommodate temporary files and prevent performance degradation</li></ul> |
| Network Requirements    | <ul><li>10 Gigabit Ethernet within the array</li><li>NIC bonding is recommended when multiple interfaces are present</li><li>WarehousePG can use either IPV4 or IPV6 protocols.</li></ul>                                            |

### Hyperthreading

Resource Groups - one of the key WarehousePG features - can control transaction concurrency, CPU and memory resources, workload isolation, and dynamic bursting.

When using resource groups to control resource allocation on Intel based systems, consider switching off Hyper-Threading (HT) in the server BIOS (for Intel cores the default is ON). Switching off HT might cause a small throughput reduction (less than 15%), but can achieve greater isolation between resource groups, and higher query performance with lower concurrency workloads.

<a id="topic_pnz_5zd_xs"></a>

## Storage

The only file system supported for running WarehousePG is the XFS file system. All other file systems are explicitly _not_ supported by WarehousePG.

WarehousePG is supported on network or shared storage if the shared storage is presented as a block device to the servers running WarehousePG and the XFS file system is mounted on the block device. Network file systems are _not_ supported. When using network or shared storage, WarehousePG mirroring must be used in the same way as with local storage, and no modifications may be made to the mirroring scheme or the recovery scheme of the segments.

Other features of the shared storage such as de-duplication and/or replication are not directly supported by WarehousePG, but may be used with support of the storage vendor as long as they do not interfere with the expected operation of WarehousePG.

WarehousePG can be deployed to virtualized systems only if the storage is presented as block devices and the XFS file system is mounted for the storage of the segment directories.

WarehousePG is supported on Amazon Web Services (AWS) servers using either Amazon instance store (Amazon uses the volume names `ephemeral[0-23]`) or Amazon Elastic Block Store (Amazon EBS) storage. If using Amazon EBS storage the storage should be RAID of Amazon EBS volumes and mounted with the XFS file system for it to be a supported configuration.

<a id="topic36"></a>

## Hadoop Distributions

WarehousePG provides access to HDFS with the WarehousePG Platform Extension Framework PXF

PXF can use Cloudera and generic Apache Hadoop distributions. PXF bundles all of the JAR files on which it depends, including the following Hadoop libraries:

| PXF Version                                         | Hadoop Version | Hive Server Version | HBase Server Version |
| --------------------------------------------------- | -------------- | ------------------- | -------------------- |
| 6.x, 5.15.x, 5.14.0, 5.13.0, 5.12.0, 5.11.1, 5.10.1 | 2.x, 3.1+      | 1.x, 2.x, 3.1+      | 1.3.2                |
| 5.8.2                                               | 2.x            | 1.x                 | 1.3.2                |
| 5.8.1                                               | 2.x            | 1.x                 | 1.3.2                |

> **Note** If you plan to access JSON format data stored in a Cloudera Hadoop cluster, PXF requires a Cloudera version 5.8 or later Hadoop distribution.

<a id="public-cloud"></a>

## Public Cloud Requirements

<a id="cd-os"></a>

### Operating System

The operating system parameters for cloud deployments are the same as on-premise with a few modifications.  Use the [WarehousePG Installation Guide](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/) for reference. Additional changes are as follows:

Add the following line to `sysctl.conf`:

```
net.ipv4.ip_local_reserved_ports=65330
```

AWS requires loading network drivers and also altering the Amazon Machine Image (AMI) to use the faster networking capabilities.  More information on this is provided in the AWS documentation.

<a id="cd-storage"></a>

### Storage

The disk settings for cloud deployments are the same as on-premise with a few modifications.  Use the [WarehousePG Installation Guide](https://www.enterprisedb.com/docs/warehousepg/latest/install_guide/) for reference. Additional changes are as follows:

- Mount options:
  ```
  rw,noatime,nobarrier,nodev,inode64
  ```
  > **Note** The `nobarrier` option is not supported on RHEL 8 nodes.
- Use mq-deadline instead of the deadline scheduler for the R5 series instance type in AWS
- Use a swap disk per VM (32GB size works well)

<a id="aws"></a>

### Amazon Web Services (AWS)

#### Networking and Security Groups

Deploy all coordinator, standby coordinator, and segment instances in the same virtual private cloud (VPC), and use each instance's private IP address, not its public IP address, for inter-node communication and connectivity tests. A security group that only allows inbound SSH from a jump host isn't enough for the WarehousePG interconnect traffic between instances. Add a dedicated security group with a self-referencing inbound rule that allows all traffic from other instances in the same group, and apply it to every coordinator, standby coordinator, and segment instance.

<a id="aws-vm-type"></a>

#### Virtual Machine Type

AWS provides a wide variety of virtual machine types and sizes to address virtually every use case.  Testing in AWS has found that the optimal instance types for WarehousePG are "Memory Optimized".  These provide the ideal balance of Price, Memory, Network, and Storage throughput, and Compute capabilities.

Price, Memory, and number of cores typically increase in a linear fashion, but the network speed and disk throughput limits do not.  You may be tempted to use the largest instance type to get the highest network and disk speed possible per VM, but better overall performance for the same spend on compute resources can be obtained by using more VMs that are smaller in size.

<a id="aws-compute"></a>

##### Compute

AWS uses Hyperthreading when reporting the number of vCPUs, therefore 2 vCPUs equate to 1 core.  The processor types are frequently getting faster so using the latest instance type will be not only faster, but usually less expensive.  For example, the R5 series provides faster cores at a lower cost compared to R4.

<a id="aws-memory"></a>

##### Memory

This variable is pretty simple.  WarehousePG needs at least 8GB of RAM per segment process to work optimally.  More RAM per segment helps with concurrency and also helps hide disk performance deficiencies.

<a id="aws-network"></a>

##### Network

AWS provides 25Gbit network performance on the largest instance types, but the network is typically not the bottleneck in AWS. The "up to 10Gbit" network is sufficient in AWS.

Installing network drivers in the VM is also required in AWS, and depends on the instance type.  Some instance types use an Intel driver while others use an Amazon ENA driver.  Loading the driver requires modifying the machine image (AMI) to take advantage of the driver.

<a id="storage"></a>

#### Storage

<a id="aws-ebs"></a>

##### Elastic Block Storage (EBS)

The AWS default disk type is General Performance (GP2) which is ideal for IOP dependent applications. GP2 uses SSD disks and relative to other disk types in AWS, is expensive.  The operating system and swap volumes are ideal for GP2 disks because of the size and higher random I/O needs.

Throughput Optimized Disks (ST1) are a disk type designed for high throughput needs such as WarehousePG.  These disks are based on HDD rather than SSD, and are less expensive than GP2.  Use this disk type for the optimal performance of loading and SQL: Querying Data in AWS.

Cold Storage (SC1) provides the best value for EBS storage in AWS.  Using multiple 2TB or larger disks provides enough disk throughput to reach the throughput limit of many different instance types. Therefore, it is possible to reach the throughput limit of a VM by using SC1 disks.

EBS storage is durable so data is not lost when a virtual machine is stopped.  EBS also provides infrastructure snapshot capabilities that can be used to create volume backups.  These snapshots can be copied to different regions to provide a disaster recovery solution.  The WarehousePG Cloud utility `gpsnap`, available in the AWS Cloud Marketplace, automates backup, restore, delete, and copy functions using EBS snapshots.

Storage can be grown in AWS with "gpgrow".  This tool is included with the WarehousePG on AWS deployment and allows you to grow the storage independently of compute.  This is an online operation in AWS too.

<a id="aws-ephemeral"></a>

##### Ephemeral

Ephemeral Storage is directly attached to VMs, but has many drawbacks:

- Data loss when stopping a VM with ephemeral storage
- Encryption is not supported
- No Snapshots
- Same speed can be achieved with EBS storage
- Not recommended

<a id="aws-recommend"></a>

##### AWS Recommendations

###### Coordinator

| Instance Type | Memory | vCPUs | Data Disks |
| ------------- | ------ | ----- | ---------- |
| r5.xlarge     | 32     | 4     | 1          |
| r5.2xlarge    | 64     | 8     | 1          |
| r5.4xlarge    | 128    | 16    | 1          |

###### Segments

| Instance Type | Memory | vCPUs | Data Disks |
| ------------- | ------ | ----- | ---------- |
| r5.4xlarge    | 128    | 16    | 3          |

Performance testing has indicated that the Coordinator node can be deployed on the smallest r5.xlarge instance type to save money without a measurable difference in performance.  Testing was performed using the TPC-DS benchmark.

The Segment instances run optimally on the r5.4xlarge instance type.  This provides the highest performance given the cost of the AWS resources.

<a id="gcp"></a>

### Google Compute Platform (GCP)

<a id="gcp-vm-type"></a>

#### Virtual Machine Type

The two most common instance types in GCP are "Standard" or "HighMem" instance types. The only difference is the ratio of Memory to Cores.  Each offer 1 to 64 vCPUs per VM.

<a id="gcp-compute"></a>

##### Compute

Like AWS, GCP uses Hyperthreading, so 2 vCPUs equate to 1 core.  The CPU clock speed is determined by the region in which you deploy.

<a id="gcp-memory"></a>

##### Memory

Instance type n1-standard-8 has 8 vCPUs with 30GB of RAM while n1-highmem-8 also has 8 vCPUs with 52GB of RAM.  There is also a HighCPU instance type that generally isn't ideal for WarehousePG.  Like AWS and Azure, the machines with more vCPUs will have more RAM.

<a id="gcp-network"></a>

##### Network

GCP network speeds are dependent on the instance type but the maximum network performance is possible (10Gbit) with a virtual machine as small as only 8 vCPUs.

<a id="gcp-storage"></a>

#### Storage

Standard (HDD) and SSD disks are available in GCP.  SSD is slightly faster in terms of throughput but comes at a premium.  The size of the disk does not impact performance.

The biggest obstacle to maximizing storage performance is the throughput limit placed on every virtual machine.  Unlike AWS and Azure, the storage throughput limit is relatively low, consistent across all instance types, and only a single disk is needed to reach the VM limit.

<a id="gcp-recommend"></a>

#### GCP Recommendations

Testing has revealed that _while using the same number of vCPUs_, a cluster using a large instance type like n1-highmem-64 (64 vCPUs) will have lower performance than a cluster using more of the smaller instance types like n1-highmem-8 (8 vCPUs).  In general, use 8x more nodes in GCP than you would in another environment like AWS while using the 8 vCPU instance types.

The HighMem instance type is slightly faster for higher concurrency.  Furthermore, SSD disks are slightly faster also but come at a cost.

###### Coordinator and Segment Instances

| Instance Type | Memory | vCPUs | Data Disks |
| ------------- | ------ | ----- | ---------- |
| n1-standard-8 | 30     | 8     | 1          |
| n1-highmem-8  | 52     | 8     | 1          |

<a id="azure"></a>

### Azure

> **Note** On the Azure platform, in addition to bandwidth, the number of network connections present on a VM at any given moment can affect the VM's network performance. The Azure networking stack maintains the state for each direction of a TCP/UDP connection in a data structures called a _flow_. A typical TCP/UDP connection will have 2 flows created: one for the inbound direction and another for the outbound direction. The number of network flows on Azure is limited to an upper bound.  See [Virtual machine network bandwidth](https://docs.microsoft.com/bs-latn-ba/azure/virtual-network/virtual-machine-network-throughput) in the Azure documentation for more details.  In practice this can present scalability challenges for workloads based on the number of concurrent queries, and on the complexity of those queries.  Always test your workload on Azure to validate that you are within the Azure limits, and be advised that if your workload increases you may hit Azure flow count boundaries at which point your workload may fail.  It is recomended to use the UDP interconnect, and not the TCP interconnect, when using Azure.  A connection pooler and resource group settings can also be used to help keep flow counts at a lower level.

<a id="az-vm-type"></a>

#### Virtual Machine Type

Each VM type has limits on disk throughput so picking a VM that doesn't have a limit that is too low is essential.  Most of Azure is designed for OLTP or Application workloads, which limits the choices for databases like WarehousePG where throughput is more important.  Disk type also plays a part in the throughput cap, so that needs to be considered too.

<a id="az-compute"></a>

#### Compute

Most instance types in Azure have hyperthreading enabled, which means 2 vCPUs equate to 1 core.  However, not all instance types have this feature, so for these others, 1 vCPU equates to 1 core.

The High Performance Compute (HPC) instance types have the fastest cores in Azure.

<a id="az-memory"></a>

#### Memory

In general, the larger the virtual machine type, the more memory the VM will have.

<a id="az-network"></a>

#### Network

The Accelerated Networking option offloads CPU cycles for networking to "FPGA-based SmartNICs".  Virtual machine types either support this or do not, but most do support it.  Testing of WarehousePG hasn't shown much difference and this is probably because of Azure's preference for TCP over UDP.  Despite this, UDPIFC interconnect is the ideal protocol to use in Azure.

There is an undocumented process in Azure that periodically runs on the host machines on UDP port 65330.  When a query runs using UDP port 65330 and this undocumented process runs, the query will fail after one hour with an interconnect timeout error.  This is fixed by reserving port 65330 so that WarehousePG doesn't use it.

<a id="az-storage"></a>

#### Storage

Storage in Azure is either Premium (SSD) or Regular Storage (HDD).  The available sizes are the same and max out at 4TB.  Instance types either do or do not support Premium but, interestingly, the instance types that do support Premium storage, have a _lower_ throughput limit.  For example:

- Standard\_E32s\_v3 has a limit of 768 MB/s.
- Standard\_E32\_v3 was tested with `gpcheckperf` to have 1424 write and 1557 read MB/s performance.

To get the maximum throughput from a VM in Azure, you have to use multiple disks.  For larger instance types, you have to use upwards of 32 disks to reach the limit of a VM.  Unfortunately, the memory and CPU constraints on these machines means that you have to run fewer segments than you have disks, so you have to use software RAID to utilize all of these disks.  Performance takes a hit with software RAID, too, so you have to try multiple configurations to optimize.

The size of the disk also impacts performance, but not by much.

Software RAID not only is a little bit slower, but it also requires `umount` to take a snapshot. This greatly lengthens the time it takes to take a snapshot backup.

Disks use the same network as the VMs so you start running into the Azure limits in bigger clusters when using big virtual machines with 32 disks on each one.  The overall throughput drops as you hit this limit and is most noticeable during concurrency testing.

<a id="az-recommend"></a>

#### Azure Recommendations

The best instance type to use in Azure is "Standard\_H8" which is one of the High Performance Compute instance types.  This instance series is the only one utilizing InfiniBand, but this does not include IP traffic. Because this instance type is n0t available in all regions, the "Standard\_D13\_v2" is also available.

###### Coordinator

| Instance Type | Memory | vCPUs | Data Disks |
| ------------- | ------ | ----- | ---------- |
| D13\_v2       | 56     | 8     | 1          |
| H8            | 56     | 8     | 1          |

###### Segments

| Instance Type | Memory | vCPUs | Data Disks |
| ------------- | ------ | ----- | ---------- |
| D13\_v2       | 56     | 8     | 2          |
| H8            | 56     | 8     | 2          |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
