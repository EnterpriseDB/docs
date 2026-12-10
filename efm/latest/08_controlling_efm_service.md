---
title: Controlling the Failover Manager service
product: Failover Manager
version: "5.6"
url: https://www.enterprisedb.com/docs/efm/latest/08_controlling_efm_service/
lastModified: 2026-12-08T20:08:38+05:30
---

# Controlling the Failover Manager service

<div id="controlling_efm_service" class="registered_link"></div>

Each node in a Failover Manager cluster hosts a Failover Manager agent that is controlled by a service script. By default, the service script expects to find:

- A configuration file named `efm.properties` that contains the properties used by the Failover Manager service. Each node of a replication scenario must contain a properties file that provides information about the node.
- A cluster members file named `efm.nodes` that contains a list of the cluster members. Each node of a replication scenario must contain a cluster members list.

If you're running multiple clusters on a single node, you need to manually create configuration files with cluster-specific names and modify the service script for the corresponding clusters.

The commands that control the Failover Manager service are platform specific.

<div id="service_utility" class="registered_link"></div>

## Using the systemctl utility on RHEL/Rocky Linux/AlmaLinux 8.x or later

On RHEL/Rocky Linux/AlmaLinux 8.x or later, Failover Manager runs as a Linux service named (by default) `edb-efm-5.<x>.service` that is located in `/usr/lib/systemd/system`. Each database cluster monitored by Failover Manager runs a copy of the service on each node of the replication cluster.

Use the following systemctl commands to control a Failover Manager agent that resides on a RHEL/Rocky Linux/AlmaLinux 8.x or later host:

`systemctl start edb-efm-5.<x>`

The `start` command starts the Failover Manager agent on the current node. The local Failover Manager agent monitors the local database and communicates with Failover Manager on the other nodes. You can start the nodes in a Failover Manager cluster in any order. This command must be invoked by root.

`systemctl stop edb-efm-5.<x>`

Stop the Failover Manager on the current node. This command must be invoked by root.

`systemctl status edb-efm-5.<x>`

The `status` command returns the status of the Failover Manager agent on which it is invoked. You can invoke the status command on any node to instruct Failover Manager to return status and server startup information.

```text
[root@ONE ~]}> systemctl status edb-efm-5.6
● edb-efm-5.6.service - EnterpriseDB Failover Manager 5.6
     Loaded: loaded (/usr/lib/systemd/system/edb-efm-5.6.service; disabled; preset: disabled)
     Active: active (running) since Mon 2026-11-30 18:16:34 UTC; 9s ago
    Process: 11750 ExecStart=/bin/bash -c /usr/edb/efm-5.6/bin/runefm.sh start ${CLUSTER} (code=exited, status=0/SUCCESS)
   Main PID: 11840 (java)
      Tasks: 65 (limit: 205284)
     Memory: 167.3M (peak: 233.0M)
        CPU: 3.224s
     CGroup: /docker/b3e5070f5040384944f8e1f6e2a34a50c8d80ecc74a6e0eaba0e1658a6ed05b7/system.slice/edb-efm-5.6.service
             └─11840 /usr/lib/jvm/java-21-openjdk-21.0.13.1.2-1.2.el9.aarch64/bin/java -cp /usr/edb/efm-5.6/lib/EFM-5.6.jar -Xmx128m com.enterprisedb.efm.main.ServiceCommand __int_start /etc/edb/efm-5.6/efm.properties

Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 -------------------------------------------------------------------
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Checking shared properties with node2-53615(node2)
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Getting remote database addresses to check.
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Addresses to check after adding standbys: [node2-53615(node2), node3-10781(node3), node4-12670(node4)]
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Testing remote database connections.
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Checking host node2 for address: node2-53615(node2)
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Checking host node3 for address: node3-10781(node3)
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Checking host node4 for address: node4-12670(node4)
Nov 30 18:16:33 node1 bash[11817]: 2026-11-30 18:16:33 Now monitoring database.
Nov 30 18:16:34 node1 systemd[1]: Started EnterpriseDB Failover Manager 5.6.
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
