---
title: Rotating IdP connector encryption keys
description: Rotate the Fernet key that HM uses to encrypt sensitive identity provider connector configuration.
product: EDB Postgres AI
version: Innovation Release
url: https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/idp_management/rotate_dex_fernet_key/
lastModified: 2026-12-18T15:37:45-05:00
---

# Rotating IdP connector encryption keys

Hybrid Manager (HM) encrypts the sensitive fields of your identity provider (IdP) connector configuration — values such as client secrets and bind passwords — using a Fernet key stored in the `fernet-key` field of the `hm-portal-bootstrap` Kubernetes secret. Rotate this key periodically as part of your security posture, or immediately if you suspect a key has been exposed.

Because `fernet-key` accepts a comma-separated list of keys, you can rotate without downtime. HM always encrypts with the first key in the list but can decrypt data protected by any key in the list. This means you can add a new key to the front, let HM start using it, re-encrypt your existing connectors, and only then remove the old key — keeping the service running throughout.

## Before you begin

- You need `kubectl` access to the cluster running HM, with permission to read and edit secrets in the `edb-system` namespace.
- You need `openssl` installed on the machine you use to generate the new key.
- Perform a backup of the current Fernet key, and store it somewhere secure. An example is provided, but you can use any method you prefer.
- Because rotation requires you to re-save each connector and restarts HM's identity service, perform it during a maintenance window.

> **Important**
>
> A Fernet-encrypted value can only be read with the key that produced it. Keep a key in the list for as long as any data is still protected by it — removing a key before re-encrypting all connectors makes those connector secrets permanently unrecoverable.

## Rotating the key

1. Read and back up the current key. Copy this value into your secrets manager — it's both your backup and the "current key" referenced in the next steps:

   ```shell
   kubectl get secret hm-portal-bootstrap -n edb-system \
     -o jsonpath='{.data.fernet-key}' | base64 -d
   ```

2. Generate a new key. A Fernet key is a URL-safe, base64-encoded, 32-byte value. Copy the output:

   ```shell
   openssl rand -base64 32 | tr '+/' '-_'
   ```

3. Add the new key while keeping the current one. Open the secret for editing:

   ```shell
   kubectl edit secret hm-portal-bootstrap -n edb-system
   ```

   When the editor opens, you'll see `fernet-key` listed under `data:` as a base64-encoded value. To supply plain-text keys without manually encoding them, remove the `fernet-key` line from the `data:` block and add a top-level `stringData:` block instead, listing the new key **first** and the current key second:

   ```yaml
   apiVersion: v1
   kind: Secret
   metadata:
     name: hm-portal-bootstrap
     # …
   data:
     static-passwords.yaml: <unchanged>
   stringData:
     fernet-key: "<new-key>,<current-key>"
   ```

   Save and close the editor. HM uses the new key (first in the list) to encrypt and still reads existing data with the current key.

   > **Note**
   >
   > `stringData` overrides only `fernet-key`, so the rest of the secret — including `static-passwords.yaml` — is unchanged. The API server moves `stringData` into `data` and encodes it, so the next time you edit the secret you'll again see `fernet-key` under `data:` (now holding the updated value), not `stringData`.

4. HM's identity service restarts automatically once the change is replicated to the `upm-dex` namespace. Verify the pods have restarted and are running:

   ```shell
   kubectl get pods -n upm-dex -l app.kubernetes.io/name=dex
   ```

   Authentication continues to work uninterrupted.

5. Re-encrypt your existing connector secrets with the new key. In the HM console, open each configured IdP connector and save it again. (See [Configuring your IdP in the HM console](https://www.enterprisedb.com/docs/edb-postgres-ai/innovation-release/hybrid-manager/using_hybrid_manager/idp_management/config_idp_hm/).) Saving a connector re-encrypts its sensitive fields with the current (new) key.

   > **Note**
   >
   > Until you re-save a connector, its secret is still protected by the old key. Re-save every connector before continuing to the next step.

6. Remove the old key. Once every connector has been re-saved, edit the secret again:

   ```shell
   kubectl edit secret hm-portal-bootstrap -n edb-system
   ```

   Remove the `fernet-key` line from the `data:` block and add a `stringData:` block containing only the new key:

   ```yaml
   stringData:
     fernet-key: "<new-key>"
   ```

   Save and close the editor.

   > **Warning**
   >
   > Don't remove the old key until you've re-saved every connector. Removing it while a connector's secret is still protected by the old key prevents HM from reading that secret, and the affected IdP login stops working.

## Verifying the rotation

After HM's identity service restarts, confirm the pods are running:

```shell
kubectl get pods -n upm-dex -l app.kubernetes.io/name=dex
```

Then sign in through each configured IdP to confirm authentication succeeds.

If a login fails after you removed the old key, that connector wasn't re-encrypted in time. To recover, edit the secret again and set `stringData.fernet-key` back to `"<new-key>,<old-key>"` (new key first), using your backed-up old key. HM's identity service restarts automatically. Sign in to confirm the login works, re-save the affected connector in the HM console, then remove the old key again.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
