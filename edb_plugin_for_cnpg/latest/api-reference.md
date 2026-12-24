---
title: API Reference
product: EDB Postgres® AI Plugin for CloudNativePG™
version: 0.1.0
url: https://www.enterprisedb.com/docs/edb_plugin_for_cnpg/latest/api-reference/
lastModified: 2026-12-16T05:35:39Z
---

# API Reference

## Packages

- [cnpg.enterprisedb.io/v1](#cnpgenterprisedbiov1)

## cnpg.enterprisedb.io/v1

Package v1 contains API Schema definitions for the EDB Postgres® AI Plugin for CloudNativePG™ v1 API group

### Resource Types

- [TransparentDataEncryption](#transparentdataencryption)

#### KeyLength

_Underlying type:_ _integer_

KeyLength is the AES key length used to encrypt the database files.

_Appears in:_

- [TransparentDataEncryptionSpec](#transparentdataencryptionspec)

#### TransparentDataEncryption

TransparentDataEncryption is the Schema for the transparentdataencryptions API

| Field                                                                                                              | Description                                                     | Required | Default | Validation |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | -------- | ------- | ---------- |
| `apiVersion` _string_                                                                                              | `cnpg.enterprisedb.io/v1`                                       | True     |         |            |
| `kind` _string_                                                                                                    | `TransparentDataEncryption`                                     | True     |         |            |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. | True     |         |            |
| `spec` _[TransparentDataEncryptionSpec](#transparentdataencryptionspec)_                                           |                                                                 | True     |         |            |

#### TransparentDataEncryptionSpec

TransparentDataEncryptionSpec contains the Transparent Data Encryption configuration.

_Appears in:_

- [TransparentDataEncryption](#transparentdataencryption)

| Field                                                                                                                                     | Description                                                                                                                                                                                                                                          | Required | Default | Validation              |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------- | ----------------------- |
| `keyLength` _[KeyLength](#keylength)_                                                                                                     | KeyLength is the AES key length, in bits, used to encrypt the database<br />files. It is applied only when initializing a new Postgres cluster.<br />AES-256 requires EDB Postgres Advanced Server or EDB Postgres Extended<br />Server 16 or newer. |          | 128     | Enum: \[128 256] <br /> |
| `secretKeyRef` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_      | Reference to the secret that contains the encryption key                                                                                                                                                                                             |          |         |                         |
| `wrapCommand` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_       | WrapCommand is the encrypt command provided by the user                                                                                                                                                                                              |          |         |                         |
| `unwrapCommand` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_     | UnwrapCommand is the decryption command provided by the user                                                                                                                                                                                         |          |         |                         |
| `passphraseCommand` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_ | PassphraseCommand is the command executed to get the passphrase that will be<br />passed to the OpenSSL command to encrypt and decrypt                                                                                                               |          |         |                         |

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
