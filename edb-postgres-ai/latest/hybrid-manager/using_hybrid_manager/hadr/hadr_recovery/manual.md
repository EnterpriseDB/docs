---
title: Recovering a single Hybrid Manager installation manually with Velero
description: Provides a step-by-step guide to manually recover a single Hybrid Manager installation and its Postgres clusters using Velero.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/manual/
lastModified: 2026-12-18T15:28:22-05:00
---

# Recovering a single Hybrid Manager installation manually with Velero

Use this procedure when you recover into a bucket of your own, for example from the replica of a bucket that was lost with its region. Operator-driven recovery can't do this yet. Otherwise, use [operator-driven recovery](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery/operator_driven/).

The Disaster Recovery (DR) procedure is defined as the series of manual steps that you need to take to recover your HM installation and your HM-managed Postgres clusters.

> **Warning**
>
> You must constantly test and update your organization's DR procedure for it to remain valid.

## Before you start

Before starting the DR procedure, ensure you have made yourself familiar with:

- [Overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/overview/)
- [Configuring backups](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/backup_considerations/)

## Prerequisites

- A new HM instance deployed and running. It must be running the same version as the old instance that failed or became unavailable.

- The container images used to build the clusters in the old, unavailable HM instance are available to the new one.

## Required tools

Ensure the following tools are available on your workstation environment or [Bastion host](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/sys_reqs/#1-management-workstation-bastion-host):

- [Velero CLI](https://velero.io/docs/latest/velero-install/)

- `edbctl` version 1.7.0 or later (see [EDB Hybrid Manager CLI](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/edbctl/) documentation). The `edbctl disaster-recovery` commands used in this procedure aren't available in earlier versions.

- `jq` (Command-line JSON processor)

- `yq` (Command-line YAML processor)

## 1. Make backups available in the new HM instance

The first step ensures the backups of the unavailable HM instance (“old backups”) are reachable from the new HM instance by copying the backups of the damaged HM instance to the linked storage (new bucket) of the new HM instance.

1. Obtain the bucket names, the backup ID, and the region of the new bucket. Store these as environment variables:

   > **Important**
   >
   > These variables are session-specific. If you open a new terminal tab or your session times out, the variables will be lost, and subsequent commands will fail.
   > To avoid re-typing these values, you could save these export commands into a small shell script (e.g., `dr-env.sh`). You can then run `source dr-env.sh` in any new terminal window to reload your environment

   ```shell
   export OLD_BUCKET=<old-bucket-name>
   export OLD_BACKUP_ID=<old-environment-internal-backup-id>
   export NEW_BUCKET=<new-bucket-name>
   export NEW_REGION=<region-of-the-new-bucket>
   ```

   <details>
   <summary><p>How do I obtain the old bucket values?</p></summary>

   To obtain the old bucket values:

   1. Go to the console/dashboard of your CSP > buckets.
   2. Find and select the bucket linked to the backups of your old HM instance.
   3. Browse through to the `edb-internal-backups` folder. Inside that folder you will find a subfolder with the backup ID, e.g. 4be7a1c8c9f0.

   </details>

   <br>

   <details>
   <summary><p>EKS Example</p></summary>

   This is an example for setting the environment variables for an HM instance deployed on EKS:

   ```shell
   export OLD_BUCKET=eks-1105143903-2511-edb-postgres
   export OLD_BACKUP_ID=a7462dbc7106
   export NEW_BUCKET=eks-1105155418-2511-edb-postgres
   export NEW_REGION=eu-west-3
   ```

   </details>

   <br>

2. To copy the data from the old bucket to the new bucket, you first need to locate and note the names of the source and target folders. You need to copy the following folders and their content:

   - **Internal EDB backups folder**: The internal backups folder in the old bucket `edb-internal-backups/<random-string>` is different in the new HM instance, as it will have a different `<random-string>`.

   - **Postgres clusters backups folder**: `customer-pg-backups`.

   - **Folder corresponding to any defined custom storage locations**: If you utilize **Managed Storage Locations** in the HM console (e.g., for offloading Postgres queries), you must ensure the corresponding folders are copied from the old bucket to the new one. While the definitions are restored via Velero, the actual data inside those custom folders must be manually migrated to the new target bucket.

3. Copy the old backups to the new bucket using your preferred tools. Here are some examples using cloud service provider CLIs to move data between buckets:

   ### AWS

   ```shell
   aws s3 cp --recursive s3://${OLD_BUCKET}/edb-internal-backups/${OLD_BACKUP_ID} s3://${NEW_BUCKET}/edb-internal-backups
   aws s3 cp --recursive s3://${OLD_BUCKET}/customer-pg-backups s3://${NEW_BUCKET}/customer-pg-backups
   ```

   If you have configured additional **Managed Storage Locations**, use the same method to copy those folders.

   ### GCP

   ```shell
   gcloud storage cp gs://${OLD_BUCKET}/edb-internal-backups/${OLD_BACKUP_ID} gs://${NEW_BUCKET}/edb-internal-backups --recursive
   gcloud storage cp gs://${OLD_BUCKET}/customer-pg-backups gs://${NEW_BUCKET}/customer-pg-backups --recursive
   ```

   If you have configured additional **Managed Storage Locations**, use the same method to copy those folders.

4. Load the backups you just copied to your new HM instance by creating a new custom resource definition and applying it to the new HM instance:

   ### AWS

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: BackupStorageLocation
   metadata:
     annotations:
       appliance.enterprisedb.com/s3-prefixes: edb-internal-backups/velero
     labels:
       appliance.enterprisedb.com/storage-credentials: bound
     name: recovery
     namespace: velero
   spec:
     accessMode: ReadOnly
     config:
       insecureSkipTLSVerify: "false"
       region: ${NEW_REGION}
       s3ForcePathStyle: "true"
     default: false
     objectStorage:
       bucket: ${NEW_BUCKET}
       prefix: edb-internal-backups/velero
     provider: aws
   EOF
   ```

   ### GCP

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: BackupStorageLocation
   metadata:
     annotations:
       appliance.enterprisedb.com/s3-prefixes: edb-internal-backups/velero
     labels:
       appliance.enterprisedb.com/storage-credentials: bound
     name: recovery
     namespace: velero
   spec:
     accessMode: ReadOnly
     credential:
       key: gcp
       name: gcs-credentials
     default: false
     objectStorage:
       bucket: ${NEW_BUCKET}
       prefix: edb-internal-backups/velero
     provider: gcp
   EOF
   ```

5. Confirm that the new storage location is available:

   ```shell
   velero get backup-locations
   ```

   If the status is not `Available`, check the Velero pod logs for permission errors on the S3 bucket.

6. Confirm that the backups are available as well:

   ```shell
   velero get backups --selector velero.io/storage-location=recovery
   ```

7. Choose the backup you want to restore from. You can have multiple backups available, so choose the one that best suits your needs, e.g. the most recent backup before the disaster happened. Note the Velero backup name, as well as the date and time (UTC), as both are required for a restore, for example:

   ```shell
   NAME                                      STATUS      ERRORS   WARNINGS   CREATED                         EXPIRES   STORAGE LOCATION   SELECTOR
   velero-backup-kube-state-**20241216154403**   Completed   0        0          2024-12-16 16:44:03 \+0100 CET   5d        recovery           \<none\>
   ```

   > **Note**
   >
   > The timestamp value is referred to as the _recovery date_ in the instructions that follow.

## 2. Recovery steps

### Restore HM-internal databases

After the old backups are available in the new bucket, you can restore the HM-internal databases. These are back-end services used by HM and are required to fully restore the HM instance. Depending on the HM version you are using and on the installation scenario you have deployed, the list of databases may vary.

1. With your kubeconfig pointing to your new HM installation, use the [`edbctl disaster-recovery`](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_disaster_recovery/) (`edbctl dr`) commands to prepare the HM-internal database clusters for recovery:

   1. Create the restore ObjectStore resources for the HM-internal database clusters. Optionally, run the command with `--dry-run` first to preview the resources without applying them:

      ```shell
      # Optional: preview the resources
      edbctl dr create-restore-objectstores --dry-run

      # Create the resources
      edbctl dr create-restore-objectstores
      ```

   2. Generate the cluster configurations for recovery, using the backup ID you stored in `OLD_BACKUP_ID`:

      ```shell
      edbctl dr prepare-cluster-configs --old-backup-id "${OLD_BACKUP_ID}"
      ```

      This command saves the HM-internal database cluster manifests to YAML files and generates two directories:

      - `old-cluster-configs`: The current state of the database clusters in the new HM installation (default configuration after installation).
      - `new-cluster-configs`: The same files, patched so the HM-internal databases start using the data from the backups.

2. Suspend the reconciliation of all HM-internal database clusters, so that you can safely remove the old Custom Resource Definitions (CRDs) of the database clusters without having the operator recreating them by default:

   ```shell
   for CLUSTER in $(kubectl get clusters.postgresql.k8s.enterprisedb.io -A -o json | jq -rc '.items[].metadata | select(.name | test("^p-") | not) | {namespace: .namespace}' | uniq)
   do
     NAMESPACE=$(echo "${CLUSTER}" | jq -rc '.namespace')
     if [[ "${NAMESPACE}" == "upm-system-db" ]]
     then
       COMPONENT="upm-app-db"
     else
       COMPONENT="${NAMESPACE}"
     fi
     edbctl hm suspend-component "${COMPONENT}"
   done
   ```

3. Verify that the components have been suspended correctly:

   ```shell
   edbctl hm status
   ```

4. Delete the HM-internal database clusters that were created during installation of the new HM instance to make room for the HM-internal database clusters that will be recovered from the backup:

   ```shell
   for CONFIG in $(find new-cluster-configs -type f)
   do
       kubectl delete -f $CONFIG
   done
   ```

5. Clean the backup area that was created during the installation of the new HM instance to avoid confusion with the old backups that you want to restore:

   #### AWS

   ```shell
   for CONFIG in $(find new-cluster-configs -type f)
   do
       NAME=$(yq '.metadata.name' $CONFIG)
       NAMESPACE=$(yq '.metadata.namespace' $CONFIG)
       # Try to get PREFIX from cluster config first, fallback to ObjectStore if it fails
       PREFIX=$(yq '.spec.backup.barmanObjectStore.destinationPath | downcase' $CONFIG 2>/dev/null)
       if [ -z "$PREFIX" ] || [ "$PREFIX" = "null" ]; then
         # destinationPath doesn't exist in the cluster config (after CNPG-I barman plugin migration)
         # Get it from the ObjectStore resource instead
         PREFIX=$(kubectl -n $NAMESPACE get objectstores.barmancloud.cnpg.io $NAME -o yaml | yq '.spec.configuration.destinationPath | downcase')
       fi
       aws s3 rm --recursive ${PREFIX}/${NAME}
   done
   ```

   #### GCP

   ```shell
   for CONFIG in $(find new-cluster-configs -type f)
   do
       NAME=$(yq '.metadata.name' $CONFIG)
       NAMESPACE=$(yq '.metadata.namespace' $CONFIG)
       # Try to get PREFIX from cluster config first, fallback to ObjectStore if it fails
       PREFIX=$(yq '.spec.backup.barmanObjectStore.destinationPath | downcase' $CONFIG 2>/dev/null)
       if [ -z "$PREFIX" ] || [ "$PREFIX" = "null" ]; then
         # destinationPath doesn't exist in the cluster config (after CNPG-I barman plugin migration)
         # Get it from the ObjectStore resource instead
         PREFIX=$(kubectl -n $NAMESPACE get objectstores.barmancloud.cnpg.io $NAME -o yaml | yq '.spec.configuration.destinationPath | downcase')
       fi
       gsutil -m rm -r ${PREFIX}/${NAME}
   done
   ```

6. Replace the `hm-portal-bootstrap` secret with the version from backup.

   The `hm-portal-bootstrap` secret on the new HM instance needs to be replaced with the version that was on the old HM instance.
   This secret contains a Fernet key used for encrypting sensitive configuration data, and the static passwords used for initial bootstrap access.
   Without the correct Fernet key from the old environment, it isn't possible for HM to decrypt some of the data restored in the next step.

   This step involves restoring a single secret found in the `edb-system` namespace.
   Velero doesn't support this well, as it is typically used to restore all resources of a given type for a given namespace.
   Therefore, the only way to perform this restoration is to download the entire Velero backup and pull out a specific file.

   To select a specific file, you first need to select a backup to use.
   Start by listing out all the available backups with the following command:

   ```shell
   velero get backups -o json --selector velero.io/storage-location=recovery \
   | jq -rc '(["Name", "Timestamp"]), (.items // [.] | .[] | [.metadata.name, .metadata.creationTimestamp]) | @tsv' \
   | column -t -s "$(printf '\t')"
   ```

   Select a backup from this list, typically the latest, and export the following variable pointing to the file's selected name.

   ```shell
   export BACKUP_NAME=<selected-name>
   ```

   Now download and extract the full backup:

   ```shell
   mkdir "${BACKUP_NAME}"
   velero backup download "${BACKUP_NAME}" -o "${BACKUP_NAME}/backup.tar.gz"
   tar -xzf "${BACKUP_NAME}/backup.tar.gz" -C "${BACKUP_NAME}"
   ```

   Confirm that the file `${BACKUP_NAME}/resources/secrets/namespaces/edb-system/hm-portal-bootstrap.json` exists.  Now
   delete the existing `hm-portal-boostrap` secret, and replace it with the one from the backup you just downloaded:

   ```shell
   kubectl delete secret hm-portal-bootstrap -n edb-system
   kubectl apply -f "${BACKUP_NAME}/resources/secrets/namespaces/edb-system/hm-portal-bootstrap.json"
   ```

   Confirm the secret is there using the following command:

   ```shell
   kubectl get secret hm-portal-bootstrap -n edb-system
   ```

   And you can now remove the local copy of the backup you downloaded, as you will not be needing these files again:

   ```shell
   rm -rf "${BACKUP_NAME}"
   ```

7. Apply the YAML file for all the HM-internal database clusters to be re-created with the backup data:

   ```shell
   for CONFIG in $(find new-cluster-configs -type f)
   do
       kubectl apply -f $CONFIG
   done
   ```

   You can monitor the restore progress using `kubectl get clusters -A`.

### Restart HM services

After all HM-internal database clusters are successfully restored and reporting a healthy state, perform this one-time restart of the management server to refresh the HM console:

```shell
kubectl delete pods $(kubectl get pods -n upm-beaco-ff-base | grep '^accm-server' | awk '{print $1}') -n upm-beaco-ff-base
```

Wait for the new pod to reach the **Running** state. At this point, the HM console is available, though it won't yet show your HM-managed Postgres clusters.

### Configure the Velero plugin

The Velero plugin handles the transformation of Kubernetes resources during the restore. Most importantly, it ensures Postgres clusters are restored in a state that allows you to manually trigger their data recovery.

1. List the available backups and note the **Name** and **Timestamp** of your preferred recovery point:

   ```shell
   velero get backups -o json --selector velero.io/storage-location=recovery \
   | jq -rc '(["Name", "Timestamp"]), (.items // [.] | .[] | [.metadata.name, .metadata.creationTimestamp]) | @tsv' \
   | column -t -s "$(printf '\t')"
   ```

2. Export the environment variables:

   ```shell
   export BACKUP_TIMESTAMP=<recovery-date in YYYY-MM-DDTHH:MM:SSZ format>
   # The BACKUP_NAME may already be available in your terminal from an earlier step.
   export BACKUP_NAME=<selected-name>

   # These environment variables should already be available in your terminal:
   export OLD_BUCKET=<old-bucket-name>
   export NEW_BUCKET=<new-bucket-name>
   ```

   > **Important**
   >
   > The `BACKUP_TIMESTAMP` must be the exact ISO timestamp found in the previous step.
   >
   > For example: `2024-12-16T15:44:03Z`.

3. Create and apply a `ConfigMap` to configure the Velero plugin:

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: v1
   kind: ConfigMap
   metadata:
     name: velero-plugin-for-edbpgai
     namespace: velero
     labels:
       velero.io/plugin-config: ""
       enterprisedb.io/velero-plugin-for-edbpgai: RestoreItemAction
   data:
     # configure disaster recovery mode, so restored items are transformed as needed
     drMode: "true"
     # configure a date corresponding to the velero backup date. Note the format!
     drDate: "${BACKUP_TIMESTAMP}"
     # old and new buckets for internal custom storage locations
     oldBucket: ${OLD_BUCKET}
     newBucket: ${NEW_BUCKET}
   EOF
   ```

### Restore resources

1. Restore **Managed Storage Locations** by applying the following Velero restore. This includes the default `managed-devspatcher` location as well as any additional custom-defined locations.

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-1-storagelocations
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     includedResources:
      - storagelocations.biganimal.enterprisedb.com
     includeClusterResources: true
     labelSelector:
       matchLabels:
         biganimal.enterprisedb.io/reserved-by-biganimal: "false"
   EOF
   ```

2. Configure and apply the following Velero restore resource manifest to restore the cluster wrappers:

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-2-clusterwrappers
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     includedResources:
      - clusterwrappers.beacon.enterprisedb.com
     restoreStatus:
       includedResources:
        - clusterwrappers.beacon.enterprisedb.com
   EOF
   ```

3. Monitor the restore progress. You must wait until `clusterwrappers` is restored first, because the following custom resources (CR) depend on it. If the corresponding `clusterwrapper` isn't found, HM could delete the other CRs.

   ```shell
   velero get restore restore-2-clusterwrappers
   ```

4. After the cluster wrappers are restored, configure and apply the following Velero resource manifest to restore the other PG management resources:

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-3-beaconcrs
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     includedResources:
      - backupwrappers.beacon.enterprisedb.com
      - remotepgs.beacon.enterprisedb.com
      - clusterresources.beacon.enterprisedb.com
     restoreStatus:
       includedResources:
        - backupwrappers.beacon.enterprisedb.com
        - remotepgs.beacon.enterprisedb.com
        - clusterresources.beacon.enterprisedb.com
   EOF
   ```

5. Configure and apply the following Velero resource manifest to restore Lakekeeper and Dex secrets:

   ```shell
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-4-required-secrets
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     includedNamespaces:
     - upm-lakekeeper
     - upm-dex
     includedResources:
     - secrets
     includeClusterResources: false
   EOF
   ```

6. (Optional) If you are running AI workloads, configure and apply the following Velero restore resource manifest to restore kserve resources:

   ```shell
   kubectl apply -f - <<EOF
   apiVersion: velero.io/v1
   kind: Restore
   metadata:
     name: restore-5-kservecrs
     namespace: velero
   spec:
     backupName: "${BACKUP_NAME}"
     includedResources:
     - clusterservingruntimes.serving.kserve.io
     - inferenceservices.serving.kserve.io
   EOF
   ```

7. Monitor all restores and wait for them to be completed:

   ```shell
   velero get restores
   ```

The cluster records this procedure restores carry the `beacon.enterprisedb.com/velero-restore` label. If you later recover this installation with the HM operator, the operator doesn't restore records that carry it.

## 3. Restore Postgres clusters

The cluster metadata has been restored, but the HM-managed Postgres clusters must be re-provisioned to link back to your data. Restore each cluster from its most recent backup, as described in [Restoring clusters](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/cluster_management/manage-clusters/restore-clusters/). The restored cluster is a new cluster, so you give it a new name and password.

## 4. Validate the restore

The restoration procedure is now complete. To ensure a successful recovery, we recommend checking for data integrity. Log in to the newly provisioned Postgres cluster and run a few test queries to confirm your data is current and accessible.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
