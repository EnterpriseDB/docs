---
title: Installing CHEM
description: Install Enterprise Manager for ClickHouse (CHEM), connect it to a ClickHouse server or cluster, and sign in to the web console.
product: Enterprise Manager for ClickHouse®
url: https://www.enterprisedb.com/docs/chem/installing/chem/
lastModified: 2026-12-16T11:16:45Z
---

# Installing CHEM

Install Enterprise Manager for ClickHouse® (CHEM) on a dedicated host that can reach your ClickHouse server or cluster, configure the connection, and sign in to the web console.

## Prerequisites

- An [EDB subscription token](https://www.enterprisedb.com/docs/repos/getting_started/get_your_token/) to download the package.
- A host on a [supported platform](https://www.enterprisedb.com/docs/chem/overview/compatibility/) to run CHEM.
- A [ClickHouse server or cluster](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/) to monitor. If the server requires credentials, also a ClickHouse user that CHEM connects as.
- Network access from your browser to CHEM, and from the CHEM host to your ClickHouse server or cluster. See [Network ports](https://www.enterprisedb.com/docs/chem/overview/compatibility/#network-ports).

## Installing the package

On a dedicated host, set up the EDB analytics repository and install the package:

```bash
export EDB_SUBSCRIPTION_TOKEN=<your-token>
export EDB_SUBSCRIPTION_PLAN=analytics
curl -1sSLf "https://downloads.enterprisedb.com/$EDB_SUBSCRIPTION_TOKEN/$EDB_SUBSCRIPTION_PLAN/setup.rpm.sh" | sudo -E bash
sudo dnf install -y edb-clickhouse-enterprise-manager
```

Where `<your-token>` is your EDB subscription token.

The package installs the following files:

- `/usr/edb/chem/bin/chem`: The CHEM binary.
- `/etc/edb/chem/chem.conf`: The configuration file.
- `/var/lib/edb/chem/chem.db`: The SQLite database that holds the application data of CHEM.
- `/var/log/edb/chem/chem.log`: The log file, rotated daily.
- `/usr/edb/chem/bin/alertmanager`: The bundled Alertmanager, which CHEM runs on `127.0.0.1`, starting from port `9093`.
- `/var/lib/edb/chem/alertmanager.yml`: The Alertmanager configuration.

## Configuring CHEM

Configure CHEM by editing the settings in `/etc/edb/chem/chem.conf`.

Set `CLICKHOUSE_URL` to the connection string of the ClickHouse server or cluster node that CHEM connects to, in the form `clickhouse://<user>:<password>@<host>:<port>`. To monitor a cluster, see [Monitoring a multi-node cluster](#monitoring-a-multi-node-cluster). The connection string has the following fields:

- `<user>` and `<password>`: The ClickHouse user that CHEM connects as, and its password. Omit both if the server doesn't require credentials.
- `<host>`: The hostname or IP address of the ClickHouse server.
- `<port>`: The native protocol port of the server. Use `9000` for a connection without TLS, or `9440` for a connection with TLS. For TLS, also add `?secure=true` to the end of the string.

You can also set the following optional parameters to values other than their defaults:

| Parameter             | Description                                                                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CHEM_LISTEN_ADDR`    | The address that the web console and API listen on. The default is `:8080`.                                                                                                                                   |
| `CHEM_ADMIN_PASSWORD` | The initial password for the `admin` user. If you leave it empty, the installation generates one and writes it to this file.                                                                                  |
| `CHEM_SECURE_COOKIES` | Set to `0` only if you serve the web console over plain HTTP. Otherwise, sign-in fails without an error message. To use HTTPS instead, see [Serving the console over HTTPS](#serving-the-console-over-https). |

For the complete list of parameters, including the metrics store and host agent settings, see [Configuration parameters](https://www.enterprisedb.com/docs/chem/reference/).

### Monitoring a multi-node cluster

To monitor a cluster, set `CLICKHOUSE_URL` to the hostname or IP address of one node of the cluster. CHEM reads the topology from `system.clusters` on that server and queries the other replicas through it. To make the cluster available in CHEM, complete the following steps:

1. On the CHEM host, in `/etc/edb/chem/chem.conf`, set `CLICKHOUSE_URL` to one node of the cluster, or to a load balancer in front of it.
2. On the ClickHouse node that you chose for `CLICKHOUSE_URL`, define the cluster in the `remote_servers` section of the ClickHouse configuration, if it isn't defined already. For the shard and replica settings, see [Configuring the servers](https://www.enterprisedb.com/docs/supported-open-source/clickhouse/clickhouse/install_guide/rhel_compatible/#configuring-the-servers) in the ClickHouse documentation.

   If the ClickHouse user that the nodes use to query each other has a password, also add a `<user>` and `<password>` to each `<replica>`. Without them, the nodes can't query each other, and CHEM fails with an `Authentication failed` error from one of the other nodes as soon as you select the cluster. For example:

   ```xml
   <replica>
       <host>server-01</host>
       <port>9000</port>
       <user>default</user>
       <password>PASSWORD</password>
   </replica>
   ```

## Starting CHEM

1. Enable and start the service:

   ```bash
   sudo systemctl enable --now chem
   ```

2. Open `http://<chem-host>:8080` in your browser, replacing `<chem-host>` with the hostname or IP address of the CHEM host. If you changed `CHEM_LISTEN_ADDR`, use that port.

3. Sign in as `admin`, with the password from `CHEM_ADMIN_PASSWORD` in `/etc/edb/chem/chem.conf`. The first start creates this user.

### Changing the admin password

After you sign in, change the `admin` password. In the web console, go to **Management**, select the `admin` user, and under **Actions**, select **Reset password**.

If you lose the `admin` password, generate a single-use reset token on the CHEM host:

```bash
sudo /usr/edb/chem/bin/chem reset-password
```

On the sign-in page, select **Forgot Password?** and paste the token.

## Serving the console over HTTPS

To serve the CHEM web console over HTTPS, place a reverse proxy such as nginx in front of CHEM. The proxy handles TLS with your certificate and forwards requests to the CHEM port, where the console listens for HTTP.

1. Install nginx on the host where the proxy runs. For example, on RHEL-compatible systems:

   ```bash
   sudo dnf install -y nginx
   ```

2. Leave `CHEM_SECURE_COOKIES` unset in `/etc/edb/chem/chem.conf`, and remove the `CHEM_SECURE_COOKIES=0` setting if you added it. Session cookies are then marked secure, and browsers send them only over HTTPS. See [`CHEM_SECURE_COOKIES`](https://www.enterprisedb.com/docs/chem/reference/#sign-in-and-storage).

3. Get a TLS certificate and its private key for the CHEM host from your organization's certificate authority. Copy them to the host where the proxy runs, for example to `/etc/nginx/certs`, and restrict access to the private key with `chmod 600`.

   If you don't have a certificate from a certificate authority, create a self-signed certificate. Browsers show a warning for a certificate that users haven't chosen to trust:

   ```bash
   sudo mkdir -p /etc/nginx/certs
   sudo openssl req -x509 -nodes -days 30 -newkey rsa:2048 \
     -keyout /etc/nginx/certs/<chem-host>.key -out /etc/nginx/certs/<chem-host>.crt \
     -subj "/CN=<chem-host>" -addext "subjectAltName=DNS:<chem-host>"
   ```

   The `-addext` option needs OpenSSL 1.1.1 or later.

4. Configure the proxy to listen on port 443 with your certificate and forward requests to the port where CHEM listens. For example, save the following nginx configuration as `/etc/nginx/conf.d/chem.conf`:

   ```nginx
   server {
       listen 443 ssl;
       server_name <chem-host>;

       ssl_certificate     <path-to-certificate>;
       ssl_certificate_key <path-to-private-key>;

       location / {
           proxy_pass http://127.0.0.1:<chem-port>;
           proxy_set_header Host $http_host;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

   Where:

   - `<chem-host>` is the host name of the CHEM host.
   - `<path-to-certificate>` is the path to the certificate file for the CHEM host.
   - `<path-to-private-key>` is the path to the certificate's private key.
   - `<chem-port>` is the port in `CHEM_LISTEN_ADDR`, which is `8080` by default.

   The `X-Forwarded-Proto` header is required. CHEM uses it to detect that the request arrived over HTTPS.

   The `Host` header must keep the port that browsers use, which the built-in nginx variable `$http_host` does. If the proxy drops a non-default port, CHEM answers requests that carry an `Origin` header, such as sign-in, with a `403` error and no message.

5. On RHEL-compatible systems where SELinux is enforcing, allow nginx to connect to CHEM. Otherwise, the proxy returns a `502` error:

   ```bash
   sudo setsebool -P httpd_can_network_connect 1
   ```

6. Check the nginx configuration and start nginx:

   ```bash
   sudo nginx -t
   sudo systemctl enable --now nginx
   ```

7. Allow inbound connections to port 443 on the proxy host in your firewall or cloud security group.

8. Browse to `https://<chem-host>`.

> **Note**
>
> The proxy only handles browser traffic to the web console. Host agents connect directly to CHEM on the agent relay port, `8081` by default, using mutual TLS. Don't route that connection through the proxy. See [Enabling host metrics](https://www.enterprisedb.com/docs/chem/installing/host_metrics/).
>
> CHEM keeps listening for HTTP on its port on all network interfaces. To allow only HTTPS, block that port from outside the CHEM host with a firewall.
>
> The connection between the proxy and CHEM is plain HTTP. Run the proxy on the CHEM host so this traffic stays on the host.

## Next steps

Optionally, [install the host agent](https://www.enterprisedb.com/docs/chem/installing/host_metrics/) on your ClickHouse hosts to add the **Host CPU** and **Host Memory** charts.

To sign in, learn the user roles, and find your way around the console, see [Getting started](https://www.enterprisedb.com/docs/chem/get-started/).

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
