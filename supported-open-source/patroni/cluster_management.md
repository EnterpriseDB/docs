---
title: Managing a cluster
description: Cluster management with patronictl
product: Patroni
url: https://www.enterprisedb.com/docs/supported-open-source/patroni/cluster_management/
lastModified: 2023-06-01T09:09:05+01:00
---

# Managing a cluster

### Cluster information

To get information about the cluster, use the `list` or `topology` endpoints:

```bash
patronictl -c /etc/patroni.yml list
```

```output title="Output"
+ Cluster: demo-cluster-1 (7106835957012965359) ----+----+-----------+
| Member      | Host            | Role    | State   | TL | Lag in MB |
+-------------+-----------------+---------+---------+----+-----------+
| pg-patroni1 | xxx.xxx.xxx.xxx | Leader  | running |  1 |           |
| pg-patroni2 | xxx.xxx.xxx.xxx | Replica | running |  1 |         0 |
+-------------+-----------------+---------+---------+----+-----------+
```

```bash
patronictl -c /etc/patroni.yml topology
```

```output title="Output"
+ Cluster: demo-cluster-1 (7106835957012965359) ------+----+-----------+
| Member        | Host            | Role    | State   | TL | Lag in MB |
+---------------+-----------------+---------+---------+----+-----------+
| pg-patroni1   | xxx.xxx.xxx.xxx | Leader  | running |  1 |           |
| + pg-patroni2 | xxx.xxx.xxx.xxx | Replica | running |  1 |         0 |
+---------------+-----------------+---------+---------+----+-----------+
```

### Patroni logs

Patroni logs are sent to system logs by systemd. Use the `journalctl` system utility to fetch it:

```bash
sudo journalctl -u patroni.service -n 100 -f
```

```output title="Output"
Jun 08 12:26:29 pg-patroni1 patroni[26589]: 2022-06-08 12:26:29,000 INFO: no action. I am (pg-patroni1), a secondary, and following a leader (pg-patroni2)
...
```

### Maintenance mode

To pause or resume cluster management, use:

```bash
patronictl -c /etc/patroni.yml pause
```

```output title="Output"
Success: cluster management is paused
```

```bash
patronictl -c /etc/patroni.yml list
```

```output title="Output"
+ Cluster: demo-cluster-1 (7106835957012965359) ----+----+-----------+
| Member      | Host            | Role    | State   | TL | Lag in MB |
+-------------+-----------------+---------+---------+----+-----------+
| pg-patroni1 | xxx.xxx.xxx.xxx | Leader  | running |  1 |           |
| pg-patroni2 | xxx.xxx.xxx.xxx | Replica | running |  1 |         0 |
+-------------+-----------------+---------+---------+----+-----------+
 Maintenance mode: on
```

```bash
patronictl -c /etc/patroni.yml resume
```

```output title="Output"
Success: cluster management is resumed
```

### Manual failover or switchover

The failover endpoint allows you to perform a manual failover when there are no healthy nodes. It doesn't allow you to schedule a switchover.

```text
Usage: patronictl failover [OPTIONS] [CLUSTER_NAME]

  Failover to a replica

Options:
  --master TEXT     The name of the current master
  --candidate TEXT  The name of the candidate
  --force           Do not ask for confirmation at any point
  --help            Show this message and exit.
```

The switchover endpoint works only when the cluster is healthy, that is, there's a leader. It allows you to schedule a switchover.

```text
Usage: patronictl switchover [OPTIONS] [CLUSTER_NAME]

  Switchover to a replica

Options:
  --master TEXT     The name of the current master
  --candidate TEXT  The name of the candidate
  --scheduled TEXT  Timestamp of a scheduled switchover in unambiguous format
                    (e.g. ISO 8601)
  --force           Do not ask for confirmation at any point
  --help            Show this message and exit.
```

Example:

```bash
patronictl -c /etc/patroni.yml switchover --candidate pg-patroni2
```

```output title="Output"
Master [pg-patroni1]: 
When should the switchover take place (e.g. 2022-06-08T13:14 )  [now]: 
Current cluster topology
+ Cluster: demo-cluster-1 (7106835957012965359) ----+----+-----------+
| Member      | Host            | Role    | State   | TL | Lag in MB |
+-------------+-----------------+---------+---------+----+-----------+
| pg-patroni1 | xxx.xxx.xxx.xxx | Leader  | running |  1 |           |
| pg-patroni2 | xxx.xxx.xxx.xxx | Replica | running |  1 |         0 |
+-------------+-----------------+---------+---------+----+-----------+
Are you sure you want to switchover cluster demo-cluster-1, demoting current master pg-patroni1? [y/N]: y
2022-06-08 12:14:48.01625 Successfully switched over to "pg-patroni2"
+ Cluster: demo-cluster-1 (7106835957012965359) ----+----+-----------+
| Member      | Host            | Role    | State   | TL | Lag in MB |
+-------------+-----------------+---------+---------+----+-----------+
| pg-patroni1 | xxx.xxx.xxx.xxx | Replica | stopped |    |   unknown |
| pg-patroni2 | xxx.xxx.xxx.xxx | Leader  | running |  1 |           |
+-------------+-----------------+---------+---------+----+-----------+
```

```bash
patronictl -c /etc/patroni.yml list
```

```output title="Output"
+ Cluster: demo-cluster-1 (7106835957012965359) ----+----+-----------+
| Member      | Host            | Role    | State   | TL | Lag in MB |
+-------------+-----------------+---------+---------+----+-----------+
| pg-patroni1 | xxx.xxx.xxx.xxx | Replica | running |  2 |         0 |
| pg-patroni2 | xxx.xxx.xxx.xxx | Leader  | running |  2 |           |
+-------------+-----------------+---------+---------+----+-----------+
```

```bash
patronictl -c /etc/patroni.yml history
```

```output title="Output"
+----+----------+------------------------------+----------------------------------+-------------+
| TL |      LSN | Reason                       | Timestamp                        | New Leader  |
+----+----------+------------------------------+----------------------------------+-------------+
|  1 | 67109024 | no recovery target specified | 2022-06-08T12:14:47.785857+00:00 | pg-patroni2 |
+----+----------+------------------------------+----------------------------------+-------------+
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
