---
title: Transparent Data Encryption (TDE)
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/tde/
lastModified: 2026-12-16T06:04:43Z
---

# Transparent Data Encryption (TDE)

Transparent Data Encryption (TDE) is an EDB Enterprise Postgres (Oracle Compatible) and
EDB Enterprise Postgres feature that encrypts data at rest, protecting database files from
unauthorized access at the file system level. TDE automatically encrypts data before writing
to disk and decrypts it when reading, with no application changes required.

For detailed information about TDE capabilities and concepts, refer to the [EDB TDE documentation](https://www.enterprisedb.com/docs/edb-postgres-ai/platforms-and-tools/security/tde/).

## TransparentDataEncryption CRD

The EDB plugin provides a `TransparentDataEncryption` custom resource to configure TDE encryption
for your Postgres clusters. The CRD has a short name `tde` for convenience.

The fields of the resource, with their validation, are in the [API reference](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/api-reference/#transparentdataencryption).

### CRD Structure

```yaml
apiVersion: cnpg.enterprisedb.io/v1
kind: TransparentDataEncryption
metadata:
  name: my-tde
spec:
  # Optional. AES key length in bits. Supported values are 128 and 256, default 128
  keyLength: 256

  # Choose ONE of the following methods:

  # Method 1: Direct passphrase from a secret
  secretKeyRef:
    name: <secret-name>
    key: <secret-key>

  # Method 2: Command that generates the passphrase
  passphraseCommand:
    name: <secret-name>
    key: <secret-key>

  # Method 3: Custom encryption/decryption commands (both required together)
  wrapCommand:
    name: <secret-name>
    key: <secret-key>
  unwrapCommand:
    name: <secret-name>
    key: <secret-key>
```

**Important constraints:**

- At least one encryption method must be specified
- If using `wrapCommand` or `unwrapCommand`, both must be set together
- The TransparentDataEncryption object is immutable and cannot be changed after creation
- TDE is only supported on EDB Enterprise Postgres (Oracle Compatible) and EDB Enterprise Postgres 15 or newer
- The supported `keyLength` values are `128` and `256`, with `256` being AES-256 which
  requires EDB Enterprise Postgres (Oracle Compatible) or EDB Enterprise Postgres 16 or newer

## Encryption Methods

### Method 1: Direct Passphrase (secretKeyRef)

The simplest method where the passphrase is stored directly in a Kubernetes Secret. The plugin automatically
generates OpenSSL encryption/decryption commands using the passphrase.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: tde-passphrase-secret
type: Opaque
stringData:
  passphrase: "my-secret-passphrase"
---
apiVersion: cnpg.enterprisedb.io/v1
kind: TransparentDataEncryption
metadata:
  name: tde-passphrase
spec:
  keyLength: 128
  secretKeyRef:
    name: tde-passphrase-secret
    key: passphrase
---
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-tde-passphrase
spec:
  instances: 1

  plugins:
  - name: cnpg.enterprisedb.io
    parameters:
      tdeObjectName: "tde-passphrase"

  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ClusterImageCatalog
    name: pge-minimal-ubi9
    major: 18

  storage:
    size: 1Gi
```

### Method 2: Passphrase Command (passphraseCommand)

Use a command that dynamically generates the passphrase. This is useful for integrating with external
secret management systems or key generation tools.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: tde-passphrase-cmd-secret
type: Opaque
stringData:
  passphraseCmd: "echo my-secret-passphrase"
---
apiVersion: cnpg.enterprisedb.io/v1
kind: TransparentDataEncryption
metadata:
  name: tde-passphrase-cmd
spec:
  keyLength: 128
  passphraseCommand:
    name: tde-passphrase-cmd-secret
    key: passphraseCmd
---
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-tde-passphrase-cmd
spec:
  instances: 1

  plugins:
  - name: cnpg.enterprisedb.io
    parameters:
      tdeObjectName: "tde-passphrase-cmd"

  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ClusterImageCatalog
    name: pge-minimal-ubi9
    major: 18

  storage:
    size: 1Gi
```

### Method 3: Custom Wrap/Unwrap Commands

For advanced scenarios, provide your own custom encryption and decryption commands. This gives you full control over
the encryption mechanism, allowing integration with hardware security modules (HSMs), key management services, or custom encryption algorithms.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: tde-wrap-unwrap-cmd-secret
type: Opaque
stringData:
  wrapCmd: "openssl enc -e -aes-128-cbc -pass pass:'my-pass-phrase' -pbkdf2 -out \"%p\""
  unwrapCmd: "openssl enc -d -aes-128-cbc -pass pass:'my-pass-phrase' -pbkdf2 -in \"%p\""
---
apiVersion: cnpg.enterprisedb.io/v1
kind: TransparentDataEncryption
metadata:
  name: tde-wrap-unwrap-cmd
spec:
  keyLength: 128
  wrapCommand:
    name: tde-wrap-unwrap-cmd-secret
    key: wrapCmd
  unwrapCommand:
    name: tde-wrap-unwrap-cmd-secret
    key: unwrapCmd
---
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: cluster-tde-wrap-cmd
spec:
  instances: 1

  plugins:
  - name: cnpg.enterprisedb.io
    parameters:
      tdeObjectName: "tde-wrap-unwrap-cmd"

  imageCatalogRef:
    apiGroup: postgresql.cnpg.io
    kind: ClusterImageCatalog
    name: pge-minimal-ubi9
    major: 18

  storage:
    size: 1Gi
```

**Note**: The `imageCatalogRef` section specifies the `ClusterImageCatalog` of EDB Enterprise Postgres (PGE) to
use for the cluster.
You need to create the `pge-minimal-ubi9` `ClusterImageCatalog` in your Kubernetes cluster before creating the
CloudNativePG cluster.
See [Image Catalogs](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#image-catalogs), which also explains how to use a catalog in a namespace.
The images are pulled with the `cnpg-pull-secret` of the operator namespace, as described in
[Create Cluster](https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/installation/#create-cluster).

```bash
kubectl apply -f https://get.enterprisedb.io/image-catalogs/pge-minimal-ubi9.yaml
```

## Physical Backup Restores

When restoring a TDE-enabled cluster from a physical backup, configure the
`TransparentDataEncryption` object referenced by the target cluster with the
same `keyLength` used by the source cluster.

The restored data directory keeps the key of the source cluster, so a different
`keyLength` is neither applied nor validated. The plugin does not read the key
length from the data directory either: a later major upgrade creates the new
data directory with the `keyLength` of the `TransparentDataEncryption` object, so
a mismatch makes the upgrade fail.

See [`cluster-restore-pgbasebackup.yaml`](https://raw.githubusercontent.com/EnterpriseDB/docs/7ab14a0f80659bf7d41d866dd876906b1c715059/product_docs/docs/edb_plugin_for_cnpg/0/examples/cluster-restore-pgbasebackup.yaml) for an
example.

## Verification

To verify that TDE is enabled on your cluster, connect to the database and check the data encryption version:

```sql
SELECT data_encryption_version FROM pg_control_init();
```

If TDE is enabled, `data_encryption_version` will return `1`.

**Note**: Parameter `tdeObjectName` is only applicable for EDB Enterprise Postgres (Oracle Compatible) and EDB Enterprise Postgres (15 and above) , other PostgreSQL distributions will encounter errors if this parameter is used.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
