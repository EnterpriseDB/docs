---
title: edbctl multi-dc
description: Use the edbctl utility to mint and exchange Hybrid Manager pairing tokens, inspect or revoke the resulting pairings, and promote or demote a location.
product: edbctl
version: "1"
url: https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_multi_dc/
lastModified: 2026-12-10T08:33:51-05:00
---

# edbctl multi-dc

The `edbctl multi-dc` command group mints and exchanges pairing tokens between Hybrid Manager (HM) instances, and inspects or revokes the resulting `HMFederationToken` and `HMFederationPairing` resources. It also promotes a secondary location to primary, demotes a former primary, and reports where either stands.

Pairing tokens link two instances that don't share object storage. Run `create-token` against the primary instance, then run `join` against the secondary instance with the token it printed. Each command acts on the instance your current `kubectl` context points at, so switch contexts between the two instances. You don't need API credentials. For the deployment context, see [Multi-datacenter deployments](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/).

## Prerequisites

- All commands except `promote`, `demote`, and `status` need HM 1.5.0 (LTS) or later, or HM 2026.9 (Innovation Release) or later.
- `promote`, `demote`, and `status` need HM 1.5.0 (LTS) or later, which includes the operator support for failover. On an earlier version, these commands stop with a message to upgrade the operator, and nothing changes.

> **Note: edbctl federation is deprecated**
>
> In edbctl 1.9.0 through 1.11, the pairing commands were named `edbctl federation`. That name still works as a deprecated alias, but EDB will remove it in a future release. Update any scripts to use `edbctl multi-dc`.

## Commands

The `edbctl multi-dc` command group includes the following commands:

- [edbctl multi-dc create-token](#edbctl-multi-dc-create-token) — Mint a pairing token on the primary HM instance.
- [edbctl multi-dc join](#edbctl-multi-dc-join) — Join a primary HM instance from the secondary using a pairing token.
- [edbctl multi-dc list-tokens](#edbctl-multi-dc-list-tokens) — List HM pairing tokens.
- [edbctl multi-dc get-token](#edbctl-multi-dc-get-token) — Show details of a HM pairing token.
- [edbctl multi-dc revoke-token](#edbctl-multi-dc-revoke-token) — Revoke a pairing token so it can no longer be used to join.
- [edbctl multi-dc list-pairings](#edbctl-multi-dc-list-pairings) — List HM pairings.
- [edbctl multi-dc get-pairing](#edbctl-multi-dc-get-pairing) — Show details of a HM pairing.
- [edbctl multi-dc revoke-pairing](#edbctl-multi-dc-revoke-pairing) — Revoke a pairing and tear down its local trust.
- [edbctl multi-dc status](#edbctl-multi-dc-status) — Report where a promotion or demotion of this HM instance stands.
- [edbctl multi-dc promote](#edbctl-multi-dc-promote) — Promote this secondary HM instance to primary after the primary is lost.
- [edbctl multi-dc demote](#edbctl-multi-dc-demote) — Demote this primary HM instance to secondary.

### edbctl multi-dc create-token

Mints a pairing token on the primary HM instance. The command resolves the portal domain and HTTPS port from the cluster's `HybridControlPlane`, generates the token, pins the portal certificate (unless `--no-pin` is set), and creates the backing `HMFederationToken` and `Secret` that the primary instance authorizes joiners against.

Share the printed (or, with `--output`, written) token with the secondary instance, and run `edbctl multi-dc join` there to complete the pairing.

```
edbctl multi-dc create-token [options]
```

Where `options` are:

```
      --ttl duration       Token lifetime (default 24h0m0s).
      --no-pin             Do not pin the portal certificate fingerprint into the token; use only when the portal serves a certificate the secondary already trusts.
  -o, --output string      Write the pairing token to a file instead of printing it to stdout.
  -h, --help               Help for create-token.
```

These examples show how to mint a pairing token:

```
# Mint a token, resolving the portal domain/port from the HybridControlPlane
edbctl multi-dc create-token --ttl 24h

# Mint a token without pinning the portal certificate
edbctl multi-dc create-token --no-pin

# Mint a token and write it to a file instead of stdout
edbctl multi-dc create-token --output token.txt
```

### edbctl multi-dc join

Records an `HMFederationPairing` on the secondary HM instance from a pairing token minted by the primary instance's `edbctl multi-dc create-token` command. The operator's pairing controller then dials the primary instance and completes the trust-domain exchange.

```
edbctl multi-dc join --token <token> [options]
```

Where `options` are:

```
      --token string            The pairing token (edbfed_v1.<blob>).
      --token-file string       Read the pairing token from a file ('-' for stdin).
      --wait                    Wait for the pairing to reach the Synced state.
      --wait-timeout duration   How long to wait when --wait is set (default 10m0s).
  -h, --help                    Help for join.
```

These examples show how to join a pairing:

```
# Join using a token passed on the command line
edbctl multi-dc join --token edbfed_v1.<blob>

# Join reading the token from stdin and wait until the pairing is Synced
cat token.txt | edbctl multi-dc join --token-file - --wait
```

### edbctl multi-dc list-tokens

Lists the `HMFederationToken` resources on this HM instance. Each one backs a pairing token minted by `edbctl multi-dc create-token`.

```
edbctl multi-dc list-tokens [options]
```

Where `options` are:

```
  -o, --output string   [table json yaml xml json-raw] (default "table").
  -h, --help            Help for list-tokens.
```

These examples show how to list pairing tokens:

```
# List all pairing tokens
edbctl multi-dc list-tokens

# List as JSON
edbctl multi-dc list-tokens -o json
```

### edbctl multi-dc get-token

Shows details of a HM pairing token.

```
edbctl multi-dc get-token <name> [options]
```

Where `options` are:

```
  -o, --output string   [table json yaml xml json-raw] (default "table").
  -h, --help            Help for get-token.
```

These examples show how to show details of a pairing token:

```
# Show details of a pairing token
edbctl multi-dc get-token fed-token-abc123

# Show as JSON
edbctl multi-dc get-token fed-token-abc123 -o json
```

### edbctl multi-dc revoke-token

Deletes the `HMFederationToken` and its backing `Secret`. This deletion immediately stops the primary instance from accepting the token: joins are authorized against live `HMFederationToken` resources, so any secondary instance that hasn't already joined with this token is rejected.

```
edbctl multi-dc revoke-token <name> [options]
```

Where `options` are:

```
  -y, --yes    Auto-confirm all confirmations.
  -h, --help   Help for revoke-token.
```

This example shows how to revoke a pairing token:

```
edbctl multi-dc revoke-token fed-token-abc123
```

### edbctl multi-dc list-pairings

Lists the `HMFederationPairing` resources on this HM instance, covering both pairings this instance joined as a secondary and pairings recorded here when a secondary instance joined this instance as the primary.

The `Source` column shows whether each pairing was created manually (`manual`) or adopted (`adopted`).

```
edbctl multi-dc list-pairings [options]
```

Where `options` are:

```
  -o, --output string   [table json yaml xml json-raw] (default "table").
  -h, --help            Help for list-pairings.
```

These examples show how to list pairings:

```
# List all pairings
edbctl multi-dc list-pairings

# List as JSON
edbctl multi-dc list-pairings -o json
```

### edbctl multi-dc get-pairing

Shows details of a HM pairing. The `Source` row shows how the pairing was created: `manual` or `adopted`.

```
edbctl multi-dc get-pairing <name> [options]
```

Where `options` are:

```
  -o, --output string   [table json yaml xml json-raw] (default "table").
  -h, --help            Help for get-pairing.
```

These examples show how to show details of a pairing:

```
# Show details of a pairing
edbctl multi-dc get-pairing fed-portal-example-com

# Show as JSON
edbctl multi-dc get-pairing fed-portal-example-com -o json
```

### edbctl multi-dc revoke-pairing

Deletes the `HMFederationPairing` and, for secondary-side pairings, the `Secret` holding the token used to dial the peer. This deletion is local-only: the peer cluster keeps its own pairing record until it's revoked there separately.

```
edbctl multi-dc revoke-pairing <name> [options]
```

Where `options` are:

```
  -y, --yes    Auto-confirm all confirmations.
  -h, --help   Help for revoke-pairing.
```

This example shows how to revoke a pairing:

```
edbctl multi-dc revoke-pairing fed-portal-example-com
```

### edbctl multi-dc status

Reports where a promotion or demotion of this HM instance stands, read from its `HybridControlPlane`. The command only reads and doesn't wait.

The state is one of:

- `idle` — nothing is recorded and nothing is in flight.
- `in-progress` — a takeover is running or being retried, or the operator is still reconciling a demotion.
- `completed` — the takeover finished and this location is the primary.
- `failed` — the takeover failed in a way the operator won't heal, such as a lost claim or a folder it refuses, and needs operator action.

The exit status is `0` when idle or completed, `2` while in progress, and `1` when failed or when the `HybridControlPlane` can't be read. Being fenced or in a topology conflict doesn't change the exit status. A takeover that the operator keeps retrying after a failed check, such as its preflight finding the old primary still claiming the primary role or no backup to restore, stays `in-progress`. Those retries need a person to fix the cause, so a script that polls should set a time limit rather than wait on exit status `2` alone.

The output also shows the primary, or the locations claiming it in a conflict, and a table of every location with its role (`primary` or `secondary`) and this location's trust with it. An asterisk (`*`) marks this location.

The `Pairing` line reports whether this location holds trust with every other location. The line never changes the exit status, so check it before promoting. Its value is one of:

- `complete` — this location holds trust with every other location.
- `incomplete` — trust with at least one location is missing. The location table shows which.
- `unverifiable` — this location hasn't received the location list yet, or the list doesn't name it yet.
- `standalone` — this instance isn't part of a multi-DC topology.
- `conflict` — two locations claim to be the primary at the same epoch.
- `superseded` — a newer primary fenced this location.
- `unavailable` — the pairings couldn't be read. The error says why.

```
edbctl multi-dc status [options]
```

Where `options` are:

```
-o, --output string   [table json yaml xml json-raw] (default "table").
-h, --help            Help for status.
```

These examples show how to check on a promotion or demotion:

```
# Where does the promotion or demotion stand?
edbctl multi-dc status

# In a script: poll while it runs (exit 2) for up to an hour, then act on the result
deadline=$(( $(date +%s) + 3600 ))
while edbctl multi-dc status; rc=$?; [ $rc -eq 2 ] && [ $(date +%s) -lt $deadline ]; do sleep 10; done
echo "finished with exit status $rc"   # 0 = done, 1 = needs operator action, 2 = still running at the deadline

# Machine-readable
edbctl multi-dc status -o json
```

### edbctl multi-dc promote

Takes over as the primary after the old primary is lost. The command acts on the HM instance your current `kubectl` context points at, which must be a secondary.

The command makes one update that tells the operator which object storage and folder the lost primary wrote to, then returns. The operator performs the takeover, which takes a while. Exit status `0` means the webhook accepted the update, not that the takeover finished. Follow the takeover with `edbctl multi-dc status`, and don't run `promote` again.

Early checks fail before anything changes, and all failures are reported together. Structural checks are never skipped: the role, the deployed state, no earlier takeover, no topology conflict, the folder and location not being this instance's own, and the Secret existing. Judgment checks, such as a superseded location or trust with other locations that is missing or unverifiable, fail unless you pass `--force`, which turns them into warnings. The operator runs its own preflight as well, and a failure there stops the takeover. `--skip-operator-preflight` turns every failed operator check into a warning, recorded in the takeover status: liveness, trust between locations, credentials, a restorable backup, recoverable secrets, and the version and scenarios in the bucket.

The operator also refuses the takeover if the lost primary ran scenarios this HM instance doesn't. `--allow-missing-scenarios` waives only that check: the takeover goes ahead without them, their data is recovered, and their features stay off until you add the scenarios.

> **Warning**
>
> The claim can't be taken back, and past `RemoveInternalDatabases` the takeover can only go forward. Use `--dry-run` first: the operator validates the change and nothing is applied.

```
edbctl multi-dc promote --from-folder <folder> --from-object-store-secret <namespace/name> [options]
```

Where `options` are:

```
    --from-folder string                The lost primary's internal_backup_folder (required).
    --from-location-id string           The lost primary's beacon_location_id (required for --mode primary-only; with --mode full it names the parked Secrets).
    --from-object-store-secret string   Namespace/name of the Secret for the object store the lost primary's Hybrid Manager wrote to (required).
    --mode string                       primary-only (only the primary's location is lost) or full (every location is lost) (default "primary-only").
    --force                             Continue past soft prechecks (the operator's own preflight still applies).
    --allow-missing-scenarios           Continue when this location doesn't run every scenario the lost primary ran.
    --skip-operator-preflight           Turn every failed operator preflight check into a warning: liveness, trust between locations, credentials, backup, secrets and version.
    --dry-run                           Validate through the operator webhook, change nothing.
-y, --yes                               Auto-confirm all confirmations.
-h, --help                              Help for promote.
```

These examples show how to promote a secondary:

```
# Validate a promotion without changing anything
edbctl multi-dc promote --from-folder old-primary-folder \
  --from-location-id loc-primary \
  --from-object-store-secret edb-system/old-primary-store --dry-run

# Promote when every other location is lost
edbctl multi-dc promote --mode full --from-folder old-primary-folder \
  --from-object-store-secret edb-system/old-primary-store
```

### edbctl multi-dc demote

Demotes the primary HM instance your current `kubectl` context points at to a secondary.

The command makes one update to the `HybridControlPlane`: the role goes from primary to secondary, `spec.recoveryFrom` is removed, and the bootstrap primary and secondaries are cleared. The command then returns, and the operator clears the takeover record and any fence on its own. Exit status `0` means the webhook accepted the update. Follow the demotion with `edbctl multi-dc status`.

The command works for a fenced former primary that another location superseded, which then follows the primary that superseded it. The command also undoes a promotion that hasn't passed the point of no return. `demote` refuses while a takeover is past that point, `RemoveInternalDatabases`, once a database is recorded for deletion. Undoing a promotion doesn't take back a claim that was already written: the old primary stays fenced, and the multi-DC topology has no primary until a location is promoted again.

To rejoin the new primary, create a token on it with `edbctl multi-dc create-token`, and join with it here using `edbctl multi-dc join`.

A healthy primary (not superseded, no topology conflict, and no takeover under way) isn't demoted unless you pass `--force`, because demoting it leaves the multi-DC topology without a primary. Use `--dry-run` first: the operator validates the change and nothing is applied.

```
edbctl multi-dc demote [options]
```

Where `options` are:

```
    --dry-run   Validate through the operator webhook, change nothing.
    --force     Demote even a healthy primary, which leaves the Multi-DC topology without a primary.
-y, --yes       Auto-confirm all confirmations.
-h, --help      Help for demote.
```

These examples show how to demote a primary:

```
# Validate a demotion without changing anything
edbctl multi-dc demote --dry-run

# Demote a fenced former primary, without the confirmation prompt
edbctl multi-dc demote --yes
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
