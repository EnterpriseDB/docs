---
title: edbctl backup
description: Use the edbctl utility to manage backups for a Hybrid Manager cluster.
product: edbctl
version: "1"
url: https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_backup/
lastModified: 2026-12-04T10:22:59+01:00
---

# edbctl backup

This utility manages cluster backups. Use the commands to create, delete, and list backups for your clusters. Use the subcommands to perform specific backup operations.

## Commands

- [edbctl backup list](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_backup/#edbctl-backup-list) — Displays a list of all available backups.
- [edbctl backup create](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_backup/#edbctl-backup-create) — Creates a backup of a specified cluster.
- [edbctl backup delete](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_backup/#edbctl-backup-delete) — Deletes a backup of a specified cluster.
- [edbctl backup import](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_backup/#edbctl-backup-import) — Imports a backup from a bucket that HM doesn't manage, so that you can restore it.

### edbctl backup list

Lists all available backups for a specified cluster. Displays detailed information, including backup ID, name, start time, location, status, and tags.

```
edbctl backup list [options]
```

Where `options` are:

```
    --cluster-id string   Cluster ID (required). The immutable unique identifier for a cluster.
    --location string     Location ID.
-c, --credential string   The credential which you created via the `credential create` command. The default is fetched from 'context_credential'.
-P, --project string      The project that groups your clusters and other resources. The default is taken from 'context_project'.
-o, --output string       [table json yaml xml] (default "table")
-h, --help                Help for list.
```

This example shows how to list the backup of the clusters:

```
edbctl backup list
```

## edbctl backup create

Creates a backup for a specified cluster. Provide the cluster ID, backup name, location ID, and optional tags to start the backup.

```
edbctl backup create [options]
```

Where `options` are:

```
    --cluster-id string   Cluster ID (required). The unique identifier for the cluster to back up.
    --method string       Backup method (required). Specify the backup method: BARMAN_CLOUD or VOLUME_SNAPSHOT.
    --name string         Backup name (required). The name of the backup to create.
    --location string     Location ID (required).
    --group-id string     PGD cluster group ID to back up. Required for PGD clusters.
    --tags strings        Assign tags to the backup in the format name=color (color is optional).
-c, --credential string   The credential that you created via `credential create` command. The default is fetched from `context_credential`.
-P, --project string      The project that groups your clusters and other resources, the default is taken from `context_project`
-y, --yes                 auto-confirm all confirmations
-h, --help                help for create
```

These examples show how to create a backup of the cluster:

```
edbctl backup create --cluster-id p-8nllnskncq --name "My Backup" --method "BARMAN_CLOUD" --location "managed-devspatcher" 
edbctl backup create --cluster-id p-8nllnskncq --name "My Backup" --method "BARMAN_CLOUD" --location "managed-devspatcher"  --tags name2=blue
edbctl backup create --cluster-id p-8nllnskncq --name "My Backup" --method "VOLUME_SNAPSHOT" --location "managed-devspatcher"  --tags name2=#FF0000
```

## edbctl backup delete

Deletes a backup from a specified cluster using its backup ID. This action is irreversible, so ensure you have the correct backup ID before proceeding.

```
edbctl backup delete {--id} [options]
```

This example shows how to delete the backup:

```
edbctl backup delete --id my_backup_id --cluster-id p-8nllnskncq
```

Where `options` are:

```
-i, --id string           Backup ID (required). The immutable unique identifier for the cluster's backup.
    --cluster-id string   Cluster ID (required). The immutable unique identifier for a cluster.
-c, --credential string   The credential that you created via the `credential create` command. The default is fetched from `context_credential`.
-P, --project string      The project that groups your clusters and other resources. The default is taken from `context_project`.
-y, --yes                 auto-confirm all confirmations.
-h, --help                Help for delete.
```

## edbctl backup import

Makes HM aware of an existing barman-cloud backup stored in a bucket that HM doesn't manage, so that you can restore it from the HM console like any other backup. The command reads the backup's metadata (`backup.info`) directly from the bucket, without downloading the backup, and creates the records HM needs to offer it as a restore source. When you restore it, HM provisions a new cluster and copies the backup data the same way it does for any other backup.

The command works directly against the Kubernetes cluster in your current kubectl context, not through the HM API. Check that context before you run it, or run it with `--dry-run` first to see what it would create.

```
edbctl backup import [options]
```

Where `options` are:

```
    --provider string                         Bucket provider (required): s3, azure or gcs.
    --bucket-name string                      Name of the bucket/container the backup lives in (required).
    --bucket-path string                      Path prefix within the bucket, i.e. barman's destinationPath minus the server name (optional).
    --server-name string                      Barman server name the backup was taken under (required).
    --backup-id string                        The barman backup ID to import (required).
    --image string                            Container image reference the restored cluster will run (required). Give it as repo:tag (or repo@digest, in which case --image-digest is not needed).
    --image-digest string                     Digest of --image, e.g. sha256:<64 hex chars> (optional, but the UI shows an empty digest without it).
    --pg-major-version uint32                 Override the PostgreSQL major version detected from backup.info (optional; mismatches are only warned about).
    --pg-type string                          Image flavor of the source cluster: one of postgres, epas, pgextended. (default "postgres")
    --project-id string                       HM project ID the imported backup should belong to (required).
    --location-id string                      HM location ID to record for the imported cluster (required).
    --cluster-name string                     Display name for the fabricated cluster (required).
    --backup-name string                      Display name for the imported backup (optional; defaults to the backup ID).
    --namespace string                        Namespace in the beacon control-plane cluster to create the fabricated CRs in (optional; auto-detected from --location-id's Location object if omitted).
    --secret-name string                      Name for the fabricated credentials Secret (optional; derived from --server-name if omitted).
    --dry-run                                 Print the objects that would be created without applying them.
    --s3-access-key-id string                 S3 access key ID (required with --provider s3).
    --s3-secret-access-key-file string        Path to a file containing the S3 secret access key (required with --provider s3).
    --s3-region string                        S3 region (required with --provider s3).
    --s3-endpoint-url string                  S3 endpoint URL, for any S3-compatible store other than AWS itself (MinIO, Ceph RGW, Vultr Object Storage, ...).
    --s3-path-style                           Use path-style S3 addressing (usually required alongside --s3-endpoint-url).
    --azure-storage-account string            Azure storage account name (required with --provider azure).
    --azure-storage-account-key-file string   Path to a file containing the Azure storage account key (required with --provider azure).
    --gcp-credentials-file string             Path to a GCP service-account JSON key file (required with --provider gcs).
-y, --yes                                     auto-confirm all confirmations
-h, --help                                    help for import
```

This example imports a backup from an S3 bucket:

```
edbctl backup import \
  --provider s3 --bucket-name external-bucket --bucket-path org/backups --server-name main --backup-id 20240101T100000 \
  --s3-access-key-id AKIA... --s3-secret-access-key-file ./access-key --s3-region us-east-1 \
  --image quay.io/enterprisedb/edb-postgres-advanced:17.4 --image-digest sha256:0123abcd... --pg-type epas \
  --project-id proj_123 --location-id loc_abc --cluster-name "Imported cluster"
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
