---
title: Configuring proxies for the WarehousePG interconnect
product: WarehousePG
version: "7.7"
url: https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/managing/proxy-ic/
lastModified: 2026-12-18T14:48:23Z
---

# Configuring proxies for the WarehousePG interconnect

You can configure a WarehousePG cluster to use proxies for interconnect communication to reduce the use of connections and ports during query processing.

The WarehousePG interconnect (the networking layer) refers to the inter-process communication between segments and the network infrastructure on which this communication relies. For information about the WarehousePG architecture and interconnect, see [About the WarehousePG Architecture](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/intro/arch_overview/).

In general, when running a query, a QD (query dispatcher) on the WarehousePG coordinator creates connections to one or more QE (query executor) processes on segments, and a QE can create connections to other QEs. For a description of WarehousePG query processing and parallel query processing, see [About WarehousePG Query Processing](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/query/parallel-proc/).

By default, connections between the QD on the coordinator and QEs on segment instances and between QEs on different segment instances require a separate network port. You can configure a WarehousePG cluster to use proxies when WarehousePG communicates between the QD and QEs and between QEs on different segment instances. The interconnect proxies require only one network connection for WarehousePG internal communication between two segment instances, so it consumes fewer connections and ports than `TCP` mode, and has better performance than `UDPIFC` mode in a high-latency network.

To enable interconnect proxies for the WarehousePG cluster, set these system configuration parameters:

- Set the parameter [gp\_interconnect\_proxy\_addresses](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#gp_interconnect_proxy_addresses) with one entry for the coordinator, the standby coordinator, and each segment instance. See [Setting the interconnect proxy addresses](#set_proxy_address) for the format. If you set `PROXY_PORT_BASE` in the [cluster configuration file](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpinitsystem/#initialization-configuration-file-format) when you initialized the cluster with `gpinitsystem`, the utility already set this parameter.
- Set the parameter [gp\_interconnect\_type](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#gp_interconnect_type) to `proxy`.

Setting `gp_interconnect_proxy_addresses` starts the proxy processes of the coordinator and the primary segment instances, and they bind their ports even when `gp_interconnect_type` isn't set to `proxy`. Queries use the proxies only when `gp_interconnect_type` is `proxy`.

When you run [`gpinitsystem`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpinitsystem/), [`gpexpand`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpexpand/), or [`gpinitstandby`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpinitstandby/), the utility updates [`gp_interconnect_proxy_addresses`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#gp_interconnect_proxy_addresses) for you:

- `gpinitsystem` writes the parameter when you set the proxy ports in the cluster configuration file.

- `gpexpand` adds an entry for every new segment instance, derived from the existing entries of the same role. `gpexpand -r` removes the entries of the segment instances that it rolls back. You don't need to deactivate interconnect proxies before expanding the cluster.

  `gpexpand` stops with an error if a derived proxy port is already in use on the host, or if the existing segment instances of a role don't all use the same offset between their data port and their proxy port. In that case, set the parameter yourself as described in [Setting the interconnect proxy addresses](#set_proxy_address) and run `gpexpand` again.

- `gpinitstandby` adds or removes the entry of the standby coordinator and reloads the configuration.

  If the standby coordinator runs on the coordinator host, set its proxy port with the `--standby-proxy-port` option. Without the option, `gpinitstandby` reports the port conflict and leaves the standby coordinator out of the interconnect proxies.

No utility updates the parameter in the following cases. Set it yourself as described in [Setting the interconnect proxy addresses](#set_proxy_address):

- After you run [`gpaddmirrors`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpaddmirrors/).
- After [`gpmovemirrors`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpmovemirrors/) or [`gprecoverseg -p`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gprecoverseg/) moves an instance to another host.
- After you change the proxy port of an instance.
- After you run [`gpactivatestandby`](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpactivatestandby/), to remove the entry of the old coordinator.

**Parent topic:** [Managing a WarehousePG cluster](https://www.enterprisedb.com/docs/warehousepg/latest/admin_guide/managing/)

<a id="topic_z4l_lcg_4mb"></a>

## Setting up the interconnect proxies

Set up the interconnect proxies in three steps. Set the [gp\_interconnect\_proxy\_addresses](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#gp_interconnect_proxy_addresses) parameter, test the proxies, and then set the [gp\_interconnect\_type](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#gp_interconnect_type) parameter so that queries use them:

- [Setting the interconnect proxy addresses](#set_proxy_address)
- [Testing the interconnect proxies](#test_proxy)
- [Setting interconnect proxies for the system](#set_gpdb_proxy)

<a id="set_proxy_address"></a>

### Setting the interconnect proxy addresses

Set the `gp_interconnect_proxy_addresses` parameter if you didn't set `PROXY_PORT_BASE` in the [cluster configuration file](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpinitsystem/#initialization-configuration-file-format) when you initialized the cluster, or if you need to update the value after a change to the cluster. The value specifies the proxy ports for the coordinator and segment instances.

WarehousePG validates the value when you set it. Every entry must have all four fields, and no dbid or host and port can appear twice. Separate the entries with commas, using the following format.

```
<db_id>:<cont_id>:<seg_address>:<port>,<db_id>:<cont_id>:<seg_address>:<port>,...
```

Each entry describes one instance, which is the coordinator, the standby coordinator, or a segment instance, and has these fields:

- `db_id` is the unique ID of the instance. It's the `dbid` column of the [gp\_segment\_configuration](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/system_catalogs/system_catalogs_definitions/gp_segment_configuration/) catalog table.
- `cont_id` is the content ID of the instance, which is `-1` for the coordinator and standby coordinator. It's the `content` column of the [gp\_segment\_configuration](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/system_catalogs/system_catalogs_definitions/gp_segment_configuration/) catalog table.
- `seg_address` is the IP address or hostname of the instance. It's the `address` column of the [gp\_segment\_configuration](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/system_catalogs/system_catalogs_definitions/gp_segment_configuration/) catalog table.
- `port` is the TCP/IP port of the instance's interconnect proxy, which you choose.

> **Warning: Important**
>
> If a hostname in `seg_address` starts resolving to a different IP address, run `gpstop -u` to reload `gp_interconnect_proxy_addresses` so that the proxies use the new address.

Set the parameter with the [gpconfig](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/utility_guide/reference/gpconfig/) utility. For example, for a cluster that consists of a coordinator, a standby coordinator on another host, and four primary segment instances with their mirrors on two hosts, run:

```
gpconfig -c gp_interconnect_proxy_addresses -v "1:-1:192.168.180.50:35432,2:0:192.168.180.54:36000,3:1:192.168.180.54:36001,4:2:192.168.180.55:36000,5:3:192.168.180.55:36001,6:0:192.168.180.55:37000,7:1:192.168.180.55:37001,8:2:192.168.180.54:37000,9:3:192.168.180.54:37001,10:-1:192.168.180.51:35432"
```

The value has an entry for every instance, including each mirror and the standby coordinator.

> **Note**
>
> If you run `gpactivatestandby`, the value of `gp_interconnect_proxy_addresses` still holds the entry of the old coordinator. Remove that entry, and then reload the configuration with `gpstop -u`.

Don't use `ALTER SYSTEM` to set the parameter. A value in `postgresql.auto.conf` overrides the one that the utilities write, and `gpexpand` and `gpinitstandby` stop when they find the parameter set that way.

After setting the `gp_interconnect_proxy_addresses` parameter, reload the `postgresql.conf` file with the `gpstop -u` command. This command does not stop and restart the WarehousePG cluster.

<a id="test_proxy"></a>

### Testing the interconnect proxies

To test the proxy ports configured for the system, you can set the `PGOPTIONS` environment variable when you start a `psql` session in a command shell. This command sets the environment variable to enable interconnect proxies, starts `psql`, and logs into the database `mytest`.

```
PGOPTIONS="-c gp_interconnect_type=proxy" psql -d mytest
```

You can run queries in the shell to test the system. For example, you can run a query that accesses all the primary segment instances. This query displays the segment IDs and number of rows on the segment instance from the table `sales`.

```
SELECT gp_segment_id, COUNT(*) FROM sales GROUP BY gp_segment_id;
```

The test succeeds when the query returns without an error and lists one row for each primary segment instance. The row counts depend on your data. For a cluster with four primary segment instances, the output looks like this.

```
 gp_segment_id |  count
---------------+---------
             0 | 250214
             1 | 249871
             2 | 250306
             3 | 249609
(4 rows)
```

<a id="set_gpdb_proxy"></a>

### Setting interconnect proxies for the system

After the test query succeeds, set the [gp\_interconnect\_type](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#gp_interconnect_type) parameter to `proxy` for the whole cluster with the `gpconfig` utility.

```
gpconfig -c  gp_interconnect_type -v proxy
```

Reload the `postgresql.conf` file with the `gpstop -u` command. This command does not stop and restart the WarehousePG cluster.

<a id="proxy_tls"></a>

## Encrypting the proxy connections with TLS

You can encrypt the connections between the interconnect proxies of the coordinator, the standby coordinator, and the segment instances with TLS 1.3. The traffic between a query process and the proxy that serves it stays on the same host, over a local socket, and isn't encrypted. All traffic between proxies is encrypted, including between segment instances on the same host. The protocol version and the cipher suite are fixed to TLS 1.3 and `TLS_AES_256_GCM_SHA384`.

> **Note: Version availability**
>
> Encrypting the proxy connections with TLS is available starting with WarehousePG 7.7.0.

To turn encryption on, set [whpg\_interconnect\_proxy\_tls\_enable](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_interconnect_proxy_tls_enable) and restart the cluster:

```
gpconfig -c whpg_interconnect_proxy_tls_enable -v on
gpstop -ar
```

The setting applies to the whole cluster. A proxy that uses TLS can't connect to a proxy that doesn't, so `gpconfig` sets the parameter on the coordinator, the standby coordinator, and every segment instance, and `gpstop -ar` restarts them all together. If the values ever differ, the proxy that uses TLS logs the failed connection attempts with a hint to check the setting on the other instance.

Encryption makes the proxy processes use more CPU. Query run times aren't affected unless the proxies are the bottleneck.

Choose one of three levels of protection by setting the other TLS parameters:

- **Encryption only.** With only `whpg_interconnect_proxy_tls_enable` set, each proxy generates a self-signed certificate when it starts. The traffic is encrypted, but a proxy doesn't verify which proxy it is connected to.
- **A configured certificate.** Each proxy presents a certificate that you provide instead of generating one. Set both [whpg\_interconnect\_proxy\_tls\_cert\_file](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_interconnect_proxy_tls_cert_file) and [whpg\_interconnect\_proxy\_tls\_key\_file](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_interconnect_proxy_tls_key_file) to the paths of the certificate file and its private key. The certificate file can also hold the intermediate CA certificates after the certificate. The private key mustn't have a passphrase, and its file mustn't be readable by the group or by other users. The proxies still don't verify each other.
- **Mutual verification.** Besides the certificate and key parameters, set [whpg\_interconnect\_proxy\_tls\_ca\_file](https://www.enterprisedb.com/docs/warehousepg/latest/ref_guide/config_params/guc-list/#whpg_interconnect_proxy_tls_ca_file) to a file with the CA certificates. Both ends of every connection require a certificate that one of these CAs issued, and they refuse a proxy that can't present one. Only mutual verification keeps a host without a certificate from joining the interconnect.

The files must exist on every host, at the path the parameter names. The following commands configure mutual verification:

```
gpconfig -c whpg_interconnect_proxy_tls_cert_file -v /etc/whpg/tls/ic-proxy.crt
gpconfig -c whpg_interconnect_proxy_tls_key_file -v /etc/whpg/tls/ic-proxy.key
gpconfig -c whpg_interconnect_proxy_tls_ca_file -v /etc/whpg/tls/ca.crt
gpstop -u
```

Mutual verification checks only that the certificate was issued by one of the configured CAs. The certificate isn't matched against the host name or the instance, so a certificate issued by the CA is accepted from any proxy, and no certificate revocation list is consulted. Use a CA that issues certificates for this cluster only.

> **Warning: Important**
>
> TLS doesn't make the proxy ports safe to expose outside the cluster network. Anyone who can reach a proxy port can make the proxy spend CPU on TLS handshakes. Keep the ports reachable from the cluster hosts only.

### Renewing certificates

The certificate, key and CA files are read again each time the configuration is reloaded with `gpstop -u`, also when the parameters still name the same paths. To renew a certificate, replace the files on every host and reload. No restart is needed. New connections use the new files, and connections that are already established keep using the old ones.

To replace the CA without an interruption, reload in three steps:

1. Install a CA file that contains both the old and the new CA certificates.
2. Install the certificates and keys issued by the new CA.
3. Install a CA file that contains only the new CA certificate.

If the files can't be used after a reload, for example because the key doesn't match the certificate, the proxy logs the error and keeps using the previous ones. If they can't be used when an instance starts, there are no previous ones to keep. The proxy of that instance logs the error and doesn't serve, and queries that use interconnect proxies on that instance fail with the reason. Correct the files and reload with `gpstop -u`.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
