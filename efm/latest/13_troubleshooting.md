---
title: Troubleshooting
product: Failover Manager
version: "5.6"
url: https://www.enterprisedb.com/docs/efm/latest/13_troubleshooting/
lastModified: 2026-12-08T20:08:38+05:30
---

# Troubleshooting

<div id="troubleshooting" class="registered_link"></div>

## The Failover Manager agent fails to start

If a version 5.x agent fails to start, see the systemctl/journalctl output as directed. If the agent is on version 4.x, see the startup log `/var/log/efm-<version>/startup-<cluster>.log` for more information.

## Authorization file not found. Is the local agent running?

If you invoke an Failover Manager cluster management command and Failover Manager isn't running on the node, the `efm` command displays an error:

```text
Authorization file not found. Is the local agent running?
```

## Not authorized to run this command. User `'<os user>'` is not a member of the \`efm\` group.

You must have special privileges to invoke some of the `efm` commands documented in [Using the efm utility](https://www.enterprisedb.com/docs/efm/latest/07_using_efm_utility/#using_efm_utility). If these commands are invoked by a user who isn't authorized to run them, the `efm` command displays an error:

```text
Not authorized to run this command. User '<os user>' is not a member of the `efm` group.
```

## Notification; Unexpected error message

If you receive a notification message about an unexpected error message, check the [Failover Manager log file](https://www.enterprisedb.com/docs/efm/latest/09_controlling_logging/#controlling_logging) for an `OutOfMemory` message. Failover Manager runs with the default memory value set by this property:

```text
# Extra information that will be passed to the JVM when starting the agent.
jvm.options=-Xmx128m
```

If you're running with less than 128 megabytes allocated, increase the value and restart the Failover Manager agent.

## Confirming the OpenJDK version

Failover Manager is tested with OpenJDK. We strongly recommend using OpenJDK. You can use the following command to check the type of your Java installation:

Before updating or modifying the version of Java that a Failover Manager agent is using, you should stop the agent and start it again after the update. This applies to OS upgrades as well, which could change the Java installation that the agent is using. Stopping an agent does not affect the running database server unless [eager failover](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/06_configuring_for_eager_failover/) is being used.

```shell
# java -version
openjdk version "17.0.21" 2026-10-20 LTS
OpenJDK Runtime Environment (Red_Hat-17.0.21.0.9-2) (build 17.0.21+9-LTS)
OpenJDK 64-Bit Server VM (Red_Hat-17.0.21.0.9-2) (build 17.0.21+9-LTS, mixed mode, sharing)
```

## Having multiple versions of Java installed

The Failover Manager agent and `efm` command locate Java using `which java`. If multiple Java versions are installed, different environments may resolve to different versions depending on who runs the command or starts the agent. To ensure a specific version is always used, edit the  `JAVA_EXECUTABLE_PATH`  setting in Failover Manager's sysconfig file to point directly to the desired Java executable instead of using the `which` command:

```shell
# cat /etc/sysconfig/efm-<version>
#!/bin/bash

JAVA_EXECUTABLE_PATH=`which java`
JAVA_MINIMUM_VERSION=17
JAVA_BITNESS_REQUIRED=64
```

To verify which version of Java that the `efm` command is using, run it with the `--version` option:

```shell
# /usr/edb/efm-<version>/bin/efm --version
Failover Manager, version <version>
JRE: /usr/lib/jvm/java-21-openjdk
```

The Java version used by a running Failover Manager agent is logged at the start of an agent log file:

```
<timestamp> com.enterprisedb.efm.Environment doInit INFO: Properties loaded from /etc/edb/efm-<version>/efm.properties
<timestamp> com.enterprisedb.efm.Environment doInit INFO: Starting Failover Manager, version <version> using /usr/lib/jvm/java-21-openjdk
```

## Unexpected connection attempts from outside the cluster

If an external process tries to connect to an agent on the `bind.address` port, Failover Manager logs a warning containing the source of the connection attempt. These warnings don't affect the Failover Manager cluster. However, you can use the source address to stop or configure the outside process to not try to connect to a Failover Manager agent. The following is an example of the message that appears when something outside of the cluster attempts to connect to the agent process from `<source_address>`:

```text
org.jgroups.protocols.TCP warn WARN: JGRP000006: failed accepting connection from peer Socket[addr=/<source_address>,port=56046,localport=7800]: java.net.SocketTimeoutException: Read timed out
```

If you're running an agent with an address that used to be part of a different cluster, the original cluster might still be trying to connect to this address to re-form the cluster. In this example, the cluster `oldcluster` is still trying to connect to an address that's now part of `newcluster`:

```text
org.jgroups.protocols.TCP warn WARN: JGRP000012: discarded message from different cluster oldcluster (our cluster is newcluster). Sender was 93cb99c7-bf3f-4243-b582-faf25aced49e(<source_address>)
```

The cluster name and `<source_address>` information can be used to find the original cluster. Using the [efm reset-members](https://www.enterprisedb.com/docs/efm/latest/07_using_efm_utility/#efm-reset-members) command with that cluster should clear the address from its cache.

## The network service is down, preventing connection to the local database

In older versions of Failover Manager, an agent would check the status of the network service when it could no longer connect to the local database. By default, this was a simple check of `systemctl status network`, and the check was made to collect more information only. It had no effect on the agent's behavior during a failure situation. In more recent operating systems, a service with this name no longer exists. This causes the check to always fail and the warning below is logged:

```
<timestamp> com.enterprisedb.efm.utils.ClusterUtilscheckNetwork INFO: Starting network check after no longer able to ping database.
<timestamp> com.enterprisedb.efm.utils.ClusterUtilscheckNetwork WARN: ProcessResult{id=14, exitValue=4, errorOut='Unit network.service could not be found.', stdOut=''}
<timestamp> com.enterprisedb.efm.utils.ClusterUtilscheckNetwork ERROR: The network service is down, preventing connection to the local database.
```

The warning can be ignored. The check has been removed starting with Failover Manager version 5.0.

## Failover Manager creates a recovery.conf file

During [a primary database server failure](https://www.enterprisedb.com/docs/efm/latest/11_supported_scenarios/#primary-database-is-down), the primary agent will write a recovery.conf file to the directory specified by the [db.data.dir](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/01_cluster_properties/#db_data_dir) property:

```
<timestamp> com.enterprisedb.efm.nodes.EfmAgent otherNodesCanPingDB INFO: No other nodes able to reach database
<timestamp> com.enterprisedb.efm.nodes.EfmAgent startMonitoring WARN: Attempting to run stop command on database that has failed before proceeding with failover.
<timestamp> com.enterprisedb.efm.nodes.EfmAgent stopDatabase WARN: Stopping local database.
[...]
<timestamp> com.enterprisedb.efm.utils.RecoveryUtils writeRecoveryConf INFO: Writing recovery.conf file to: /opt/postgres/data/recovery.conf
<timestamp> com.enterprisedb.efm.exec.ExecUtil performExec INFO: 31:[sudo /usr/edb/efm-5.6/bin/efm_address del eth0 172.17.0.10/16]
<timestamp> com.enterprisedb.efm.exec.ExecUtil performExec INFO: 32:[sudo -u postgres /usr/edb/efm-5.6/bin/efm_db_functions writerecoveryconf /etc/edb/efm-5.6/efm.properties]
<timestamp> com.enterprisedb.efm.exec.ExecUtil performExec INFO: ProcessResult{id=31, exitValue=0, errorOut='', stdOut=''}
```

This file is created to prevent the database server from starting again, which could lead to having two primary databases in the cluster. With database versions 12 and later, the existence of this file prevents startup. In earlier versions of PostgreSQL, the contents of the file would prevent startup. From a PostgreSQL version 18 log:

```
<timestamp> FATAL:  using recovery command file "recovery.conf" is not supported
<timestamp> LOG:  startup process (PID 10886) exited with exit code 1
<timestamp> LOG:  terminating any other active server processes
<timestamp> LOG:  shutting down due to startup process failure
<timestamp> LOG:  database system is shut down
```

To start the database server again, remove this file. However, if another node has been promoted to primary, this database should be reconfigured as a standby before starting.

## Standby priority changed after a promotion

Using the [promotable](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/01_cluster_properties/#promotable) property, a standby agent can be started as eligible for promotion or not. This can be overridden by using the [efm set-priority](https://www.enterprisedb.com/docs/efm/latest/07_using_efm_utility/#efm-set-priority) command and the [priority.standbys](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/01_cluster_properties/#priority_standbys) property. It's suggested to check the standby priority list after any promotion in the cluster. See [Reviewing the cluster status report](https://www.enterprisedb.com/docs/efm/latest/06_monitoring_efm_cluster/#monitoring_efm_cluster) for more information on checking the standby priority.

## The Failover Manager service times out but agents are running

Due to a misconfiguration in the Failover Manager service file, a service start may appear to fail even though the agent is running. The following example shows a systemctl timeout while starting an agent:

```
[root@node1 /]# systemctl start edb-efm-5.6
Job for edb-efm-5.6.service failed because a timeout was exceeded.
See "systemctl status edb-efm-5.6.service" and "journalctl -xeu edb-efm-5.6.service" for details.
```

The journalctl output shows that the expected pid file was not found:

```
<timestamp> node1 systemd[1]: edb-efm-5.6.service: Can't open PID file /run/efm-5.6/nonmatching.pid (yet?) after start: Operation not permitted
<timestamp> node1 systemd[1]: edb-efm-5.6.service: start operation timed out. Terminating.
<timestamp> node1 systemd[1]: edb-efm-5.6.service: Failed with result 'timeout'.
<timestamp> node1 systemd[1]: edb-efm-5.6.service: Unit process 13006 (java) remains running after unit stopped.
```

This is due to a mismatch between the cluster name and the pid file. From the service file, it can be seen that the pid file name and the cluster name don't match. A Failover Manager agent will use the cluster name and the directory specified by the [pid.dir](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/01_cluster_properties/#pid_dir) value (if any) to create this file:

```
[Service]
TimeoutSec=120
Environment=CLUSTER=efm
PIDFile=/run/efm-5.6/nonmatching.pid
[...]
```

See the [Running multiple agents on a single node](https://www.enterprisedb.com/docs/efm/latest/05_using_efm/#running-multiple-agents-on-a-single-node) section for examples of using different cluster names in a service file.

> **Note**
>
> Besides the journalctl output showing that the agent is running, this can be determined by reading the agent log or by running an [efm cluster-status](https://www.enterprisedb.com/docs/efm/latest/07_using_efm_utility/#efm-cluster-status) command.

## Physical replication slots cannot be advanced

The primary Failover Manager agent can send slot information to the standby agents in order for them to create and advance slots in case they're promoted. See the [update.physical.slots.period](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/01_cluster_properties/#update_physical_slots_period) property for more information. If slots already exist on a standby that cannot be advanced for any reason, the agent will log a warning and send a notification:

```
<timestamp> com.enterprisedb.efm.nodes.EfmAgent advancePhysicalReplicationSlots INFO: slot info to advance: {slot_node2=0/8015CE8, slot_node3=0/8015CE8, slot_node4=0/8015CE8}
<timestamp> com.enterprisedb.efm.DBMonitor advancePhysicalReplicationSlots WARN: Could not advance replication slot slot_node3. Error: org.postgresql.util.PSQLException: ERROR: replication slot "slot_node3" cannot be advanced
  Detail: This slot has never previously reserved WAL, or it has been invalidated.
[A warning level notification is sent.]
```

These slots can then be dropped. Failover Manager will recreate them the next time the primary agent sends slot information, or when the standby agent is restarted:

```
<timestamp> com.enterprisedb.efm.nodes.EfmAgent advancePhysicalReplicationSlots INFO: slot info to advance: {slot_node2=0/8015F18, slot_node3=0/8015F18, slot_node4=0/8015F18}
<timestamp> com.enterprisedb.efm.DBMonitor createPhysicalSlotIfNeeded INFO: Physical replication slot slot_node3 created.
```

## Agent starts but does not connect to cluster

If an agent fails to start when there is an existing cluster, the error should be explained in the output (see above). It may be because the agent's address was not in the allowed host list. See [Adding nodes to a cluster](https://www.enterprisedb.com/docs/efm/latest/05_using_efm/#adding-nodes-to-a-cluster). If the agent starts, but doesn't connect to other running agents, it will appear as its own cluster with one node. This could be because:

1. The agent's [cluster member file](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/03_cluster_members/) didn't contain the address of the cluster membership coordinator.
2. A network issue prevents reaching the rest of the cluster.

For the first case, checking the cluster members file after startup may not help because it may have been rewritten at startup. See the [stable.nodes.file](https://www.enterprisedb.com/docs/efm/latest/04_configuring_efm/01_cluster_properties/#stable_nodes_file) property for more information. Instead, the agent log will include the list of hosts that were used during startup to discover the members of the cluster. In this log file, an agent running on 172.17.0.5 was started without any other addresses in the membership file, and did not try to connect to any other nodes. If other addresses had been listed in the file, they would be included in the "Host list:" line of the log:

```
<timestamp> com.enterprisedb.efm.nodes.EfmNode doStartup INFO: Starting
<timestamp> com.enterprisedb.efm.Environment parseHostList INFO: Host list: [172.17.0.5:7800]
```

In the second case, if there are no errors in the agent log, it may be that this agent cannot reach the host or port of an existing agent. In this case, it's easier to debug the network connectivity with another tool such as `telnet` or `netcat`.

> **Note**
>
> If a test does connect to the running agent successfully, the connection will still be closed by the remote Failover Manager agent.

For example, this is a successful check that node1:7800 is accessible:

```
[root@node3 /]# nc -zv node1 7800
Connection to node1 (172.17.0.2) 7800 port [tcp/asr] succeeded!
```

The agent running on node1 logs:

```
<timestamp> org.jgroups.protocols.TCP warn WARN: JGRP000006: 172.17.0.2:7800: failed accepting connection from peer Socket[addr=/172.17.0.4,port=33540,localport=7800]: java.io.EOFException
java.io.EOFException
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
