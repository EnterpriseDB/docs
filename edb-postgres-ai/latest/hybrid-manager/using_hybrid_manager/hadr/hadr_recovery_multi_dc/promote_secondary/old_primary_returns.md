---
title: When the old primary comes back after a promotion
description: Decommission the old primary or demote it and rejoin it as a standby secondary after a promotion, and fail back by promoting it again when the current primary is lost.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/old_primary_returns/
lastModified: 2026-12-18T15:30:47-05:00
---

# When the old primary comes back after a promotion

After a promotion, the old primary can come back, for example when the location was only cut off by a network partition. It still believes it's the primary. Because the promotion claimed its backup folder, it fences itself, and it stays fenced until you decide what happens to it.

## Before you start

Make yourself familiar with:

- [Promoting a standby secondary after the primary is lost](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/)
- [Promote a standby secondary](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/promote/)

## The old primary fences itself

The old primary fences itself within a minute of reading the claim in its own backup folder, or of hearing about the new primary from another location. A fenced primary stops acting as the primary: it pauses its backups, fences its internal databases and scales down its beacon server. The `Fenced` condition of its `HybridControlPlane` resource is `True` while it's fenced.

To check the fence, run `edbctl multi-dc status` on the old primary. It shows `Fenced: superseded by ...` and the fence actions.

> **Warning**
>
> If the operator and the federation mesh of the old primary have run for a few minutes and it's still not fenced, find out why before you go on. Don't demote it with `--force`: forcing skips the cleanup that the demotion of a fenced primary runs, and the old primary keeps the Postgres management resources that it held.

Only an explicit action ends a fence. Choose one:

- [Decommission it](#decommissioning-the-old-primary), when you don't need the location any more. After this, there's no way back for the old primary.
- [Demote it and rejoin it](#demoting-the-old-primary-and-rejoining-it), to use it as a standby secondary again. [Failing back](#failing-back) to it later is only possible after you demote it.

## Decommissioning the old primary

> **Warning**
>
> Decommissioning can't be undone. After you uninstall HM from the old primary, you can't demote it, rejoin it or fail back to it. To use its location again, install HM there again and join it as a new location.

If you want to use the old primary as a standby secondary, [demote it](#demoting-the-old-primary-and-rejoining-it) instead.

1. Uninstall HM from the old primary. Delete its `HybridControlPlane` resource, and the operator removes HM:

   ```bash
   kubectl delete hybridcontrolplanes.edbpgai.edb.com edbpgai
   ```

2. On each surviving location, find the pairings with the old primary. The new primary has already removed its own, so only the other surviving locations still hold them. The `OrphanedPairings` condition on each surviving location names them:

   ```bash
   kubectl get hcp edbpgai \
     -o jsonpath='{.status.conditions[?(@.type=="OrphanedPairings")].message}{"\n"}'
   ```

3. Remove the old primary's trust from each surviving location. The way depends on how your locations established trust.

### Shared object storage

Delete the old primary's trust bundle from the shared bucket first. It's one small file that the old primary published there, not the bucket or any backups: `.multilocations/spiffe/federations/<portal domain>`, with the dots of its portal domain replaced by dashes, such as `portal-a-example-com`. Otherwise the bucket sync applies its trust domain again, and the pairing is adopted again.

Then, on each surviving location, revoke each pairing that the condition names:

```bash
edbctl multi-dc revoke-pairing <name>
```

### Pairing tokens

On each surviving location, revoke each pairing that the condition names:

```bash
edbctl multi-dc revoke-pairing <name>
```

## Demoting the old primary and rejoining it

Keep the old primary and demote it if you want to use it as a standby secondary again. If you don't need it any more, [decommission it](#decommissioning-the-old-primary) instead. Don't do both.

1. On the old primary, demote it:

   ```bash
   edbctl multi-dc demote
   ```

   The fence ends, and the old primary follows the new one. A cleanup then removes the Postgres management resources that it held from before the demotion. You can't promote it while the cleanup runs. `edbctl multi-dc status` lists the fence actions as they revert, and stops listing them once the cleanup has finished.

2. Rejoin it with a pairing token. It never rejoins through the bucket. On the new primary, create a token, and on the old primary, join with it:

   ```bash
   edbctl multi-dc create-token
   edbctl multi-dc join --wait
   ```

   The join can warn that another pairing already pairs the old primary with the new one, such as the pairing that was adopted when the locations share object storage, and that it adds another. That's expected: the new primary counts the old one again only after a token join. Leave both pairings.

   Before you revoke the older pairing after the join, check which pairing owns the trust domain toward the new primary:

   ```bash
   kubectl get clusterfederatedtrustdomains.spire.spiffe.io \
     -o custom-columns='NAME:.metadata.name,DOMAIN:.spec.trustDomain,OWNER:.metadata.ownerReferences[*].name'
   ```

   A pairing that was adopted never owns it, so it's safe to revoke. If the older pairing owns it, revoking it deletes that trust domain, and with separate buckets only a new join creates it again.

   If the join stops because a pairing already has the name it uses, run the `edbctl multi-dc revoke-pairing` command that the join gives, then join again.

3. Re-enable streaming on the old primary's location, which the takeover restored with streaming disabled. Until then, no HM manages the Postgres clusters that still run there. As after a promotion, edbctl needs an access key from the old primary. See [Validating the promotion](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/promote/#5-validating-the-promotion).

   ```bash
   edbctl disaster-recovery set-location-streaming --id managed-<old-primary-beacon-location-id> --enable
   edbctl location list
   ```

   The Streaming column of the old primary's location reads `Enabled`. The command needs organization-level permission.

   The clusters come back under management, except one that was deleted while the location was cut off. That cluster keeps running there as a plain CloudNativePG cluster that HM no longer manages, so you change or delete it manually in Kubernetes.

### Failing back

Once you've demoted the old primary and it holds trust with every location again, it's a standby secondary like any other. Check its trust as described in [Checking the trust with every location](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/hadr_recovery_multi_dc/promote_secondary/prepare_standby/#2-checking-the-trust-with-every-location).

You can promote it when the current primary is lost. The current primary's backup folder already holds a backup of the state that its promotion restored, so a failback soon after the promotion restores that state, not the older backups that the current primary took while it was a secondary.

Moving the primary back to the old primary while the current primary runs isn't supported, because it's a planned move of the HM primary between healthy locations.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
