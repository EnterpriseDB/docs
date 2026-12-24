---
title: Adding an AWS KMS key
description: Learn about using AWS Key Management Service (KMS) with Hybrid Manager.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/kms_for_tde/aws_kms/
lastModified: 2026-12-18T15:37:45-05:00
---

# Adding an AWS KMS key

Before you can create TDE-enabled clusters with an AWS Key Management Service key, an administrator must install and configure AWS KMS for the Hybrid Manager instance.

This example creates a symmetric customer-managed key in AWS, configures the KMS provider in the Hybrid Manager, and then uses the key to enable TDE for provisioning a new database cluster with encryption enabled.

If you are running the Hybrid Manager on Amazon Elastic Kubernetes Service (EKS), it can be practical to use AWS KMS for key management, as it provides a native integration and alignment with the AWS ecosystem's best practices.

## Prerequisites

Ensure you have set the parameter for AWS KMS in the `HybridControlPlane` CR of the Hybrid Manager. See [Adding KMS support](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/kms_for_tde/adding_kms_support/) to enable it.

## Creating the AWS KMS key

[Create a symmetric customer-managed key](https://docs.aws.amazon.com/kms/latest/developerguide/create-symmetric-cmk.html) using AWS Console, AWS CLI or AWS API in the same AWS account and region where the Hybrid Manager is installed.

Use the following configuration for the new key:

- **Key type**: Symmetric

- **Key usage**: Encrypt and decrypt

- **Alias**: Assign a user-friendly alias for the key (do not enter sensitive information)

- **Key policy**: Ensure the main IAM user or role configured for the Hybrid Manager in the Kubernetes cluster has permissions to encrypt and decrypt keys.

  ```
  {
      "Sid": "Allow HM identity to use this KMS key",
      "Effect": "Allow",
      "Principal": {
          "AWS": "<IAM-user-or-role-arn>"
      },
      "Action": [
          "kms:Encrypt",
          "kms:Decrypt"
      ],
      "Resource": "*"
  }
  ```

Now that you have created a customer-managed KMS key, add it to a project in the Console.

## Assigning the AWS KMS key to a project

Add the created key to a project:

1. On the Console, go to the project under which you'll create TDE-enabled clusters.
   Each cluster is assigned to a specific key at creation time. You can register multiple keys in a project — see [Deciding on a key-per-cluster or key-per-project strategy](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/install/configuration/kms_for_tde/#deciding-on-a-key-per-cluster-or-key-per-project-strategy) for guidance on choosing one key per project versus one key per cluster.

2. On the left-side navigation, select **Settings** ► **Security**, and then **+ Add a key**.

3. Select a location to configure the key.

4. Select **AWS** under **Select key management system provider**.

5. In **Enter AWS Key Management System ARN**, enter the AWS KMS key ARN. See [Find the key ID and key ARN](https://docs.aws.amazon.com/kms/latest/developerguide/find-cmk-id-arn.html) in AWS KMS documentation.

6. If desired, you can enter an alternative key name that is easy to remember in **(Optional) Enter a friendly name for your key**.

7. Select **Add Key**.

You can now use this key if you want to enable encryption when you create clusters. The added key will appear as an option when you [enable TDE during cluster creation](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/cluster_management/create-clusters/additional-settings/#security).

## Production hardening

For production deployments, harden your AWS KMS configuration before relying on it for TDE-enabled clusters:

- Scope the key policy to the specific IAM role or user used by each cluster's workload identity, rather than a shared principal used by every cluster.
- Enable [key deletion protection](https://docs.aws.amazon.com/kms/latest/developerguide/deleting-keys.html) (the mandatory waiting period) so a key can't be destroyed immediately by mistake.
- For disaster recovery across regions, consider [multi-Region keys](https://docs.aws.amazon.com/kms/latest/developerguide/multi-region-keys-overview.html) so a replica key is available if you need to restore in another region.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
