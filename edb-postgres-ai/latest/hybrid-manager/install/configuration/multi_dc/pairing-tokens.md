---
title: Configuring a multi-DC deployment without shared object storage
description: Link Hybrid Manager installations across data centers, and across cloud providers, using pairing tokens instead of a shared object storage bucket.
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/pairing-tokens/
lastModified: 2026-12-18T15:31:18-05:00
---

# Configuring a multi-DC deployment without shared object storage

Hybrid Manager offers two ways to establish trust between the installations in a multi-DC deployment:

- **Shared object storage.** All locations write to the same bucket, and each installation publishes its trust information there. See [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/). This requires all locations to be on the same provider, because they must all reach the same bucket.

- **Pairing tokens.** Each location keeps its own object storage. You mint a token on the primary and use it to join each secondary, which exchanges trust information directly between the installations. Because no bucket is shared, the locations can be in different clouds.

This page covers the pairing-token method. Use it when you want locations in different clouds, or when a single bucket reachable from every location isn't acceptable for network or compliance reasons.

## Choosing between the two methods

|                              | Shared object storage                                   | Pairing tokens                                     |
| ---------------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| Object storage               | One bucket, reachable from and shared by every location | Each location keeps its own                        |
| Cloud providers              | All locations on the same provider                      | Locations may be in different clouds               |
| How trust is established     | Automatically, through the shared bucket                | Explicitly, by minting a token and joining with it |
| Peer domains in the CR       | Declared in `clusterGroups`                             | Derived from the pairings                          |
| Restoring a Postgres cluster | Into any location in the deployment                     | Only into the location that holds its backup       |

Both methods are fully supported, and a deployment uses one or the other. You choose at install time by deciding whether the locations share a bucket — which also determines whether you can restore a Postgres cluster into a different location, described in [Restoring a Postgres cluster into a different location](#restoring-a-postgres-cluster-into-a-different-location).

## Before you start

Make yourself familiar with the [multi-DC overview](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/overview/), which covers the concepts, topologies, and the roles a location can take.

## Prerequisites

### Versions

- HM 1.5.0 (LTS) or later, or HM 2026.9 (Innovation Release) or later, on every location.

- HM operator 2.1 or later on every location. Earlier operator versions don't include the pairing resources (`HMFederationToken` and `HMFederationPairing`) this method relies on.

- `edbctl` 1.12.0 or later, which provides the `edbctl multi-dc` commands. In `edbctl` 1.9.0 through 1.11, the pairing commands are named `edbctl federation`. See [edbctl multi-dc](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_multi_dc/).

All locations must use the same HM and operator versions.

### One object store per location

Each location keeps the dedicated object storage that a standard, single-location HM installation already requires. Unlike the shared-storage method, you don't align the `edb-object-storage` secret across locations — each location uses its own.

Keep `beacon_location_id` unique per location. It identifies the location in the HM console and API, so it must be distinct regardless of how storage is arranged.

### Network connectivity

The pairing exchange, the SPIRE bundle endpoint, and the telemetry store endpoints are all addressed by each installation's **portal hostname** (`portal_domain_name`). Every location must therefore be able to resolve and reach the portal hostname of the locations it pairs with:

| From           | To                      | Port     | Used for                                                   |
| -------------- | ----------------------- | -------- | ---------------------------------------------------------- |
| Each secondary | Primary portal hostname | 443/TCP  | The pairing exchange when you run `edbctl multi-dc join`   |
| Each location  | Peer portal hostname    | 8444/TCP | SPIRE bundle endpoint, for ongoing trust-bundle refresh    |
| Each secondary | Primary portal hostname | 9445/TCP | Beacon SPIRE TLS, so the location registers and heartbeats |

> **Important**
>
> Name resolution matters as much as reachability. Because these endpoints are addressed by portal hostname rather than by IP, each cluster must resolve its peers' portal hostnames to an address it can actually reach.
>
> If your portals are published through private load balancers, a public DNS record either won't exist or will resolve to an address the peer cluster can't route to. In that case, provide private DNS in each cluster that resolves every peer's portal hostname to that peer's private load balancer address.

### Certificates

`edbctl multi-dc create-token` pins the primary's portal certificate into the token by default, and the joining secondary verifies against that pin. This works with the default self-signed portal certificate, so no extra configuration is needed.

If your portals use publicly trusted certificates and you would rather validate through the system trust store, pass `--no-pin` when creating the token. Don't use `--no-pin` with self-signed portal certificates.

## Install the locations

Install HM once per location, following [Phase 5: Installing Hybrid Manager](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/install_guide/install_hm/), with two additions to each `HybridControlPlane` CR.

Set the role on every location. The primary hosts the console and manages the deployment; each secondary is a data-only location.

In `primary.yaml`:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  clusterGroups:
    role: primary
  # ... your other spec fields
```

In each secondary's configuration file:

```yaml
apiVersion: edbpgai.edb.com/v1alpha1
kind: HybridControlPlane
metadata:
  name: edbpgai
spec:
  clusterGroups:
    role: secondary
  scenarios:
    - core
    - dbaas
  disabledComponents:
    - upm-ui
  # ... your other spec fields
```

> **Note**
>
> Set only `role`. With operator 2.1 or later you don't declare peer portal domains: the `clusterGroups.primary` and `clusterGroups.secondaries` fields are deprecated, and the operator derives the peer topology from the pairings you create in the next section. Any values you do set are still honored, but they aren't needed here.

This example is a data-only secondary: reducing it to the `core` and `dbaas` scenarios and disabling the console (`upm-ui`) keeps it small, and the console on the primary manages every location. For a secondary you might promote to primary, use the primary's `scenarios` and keep the console instead, as described in [Components for secondary locations](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/#components-for-secondary-locations).

## Pairing the locations

The `edbctl multi-dc` commands act on the cluster your current `kubectl` context points at, and don't need HM API credentials. Switch context between the steps below.

### 1. Create a pairing token on the primary

With your context pointing at the primary:

```bash
edbctl multi-dc create-token --output pairing.token
```

The token is written to the file you name, and is valid for 24 hours by default. Use `--ttl` to choose a different lifetime, for example `--ttl 1h`.

One token can be used to join several secondaries, so a three-location deployment needs only one token.

> **Important**
>
> The token is a credential: it authorizes a location to join your deployment. Transfer it over a secure channel, don't commit it to version control or paste it into tickets or chat, and keep its lifetime as short as your process allows. Revoke it as soon as the joins are done — see [Managing tokens and pairings](#managing-tokens-and-pairings).

### 2. Join from each secondary

Copy the token file to a machine with context on the secondary, then:

```bash
edbctl multi-dc join --token-file pairing.token --wait
```

The secondary contacts the primary's portal, exchanges trust bundles, and records the pairing. `--wait` blocks until the pairing reaches the `Synced` state.

Repeat for each additional secondary, using the same token.

> **Note**
>
> `--wait` returns as soon as the pairing is `Synced`. The primary then needs a short time to finish registering the location and to roll out the cross-location observability components, so allow a minute or two before the next step.

### 3. Verify

On the primary, confirm each pairing is established:

```bash
edbctl multi-dc list-pairings
```

Each secondary appears with role `primary` (the primary's side of the relationship), its peer portal domain, and state `Synced`. On each secondary, the same command shows a single entry with role `secondary` pointing back at the primary.

Confirm every location is registered and heartbeating:

```bash
kubectl get location -n edb-system
```

Each location appears as `managed-<LOCATION_ID>` with a recent `LASTHEARTBEAT`:

```text
NAME                SCOPE     LOCATIONID   LASTHEARTBEAT
managed-primary     managed   primary      2026-01-15T10:30:00Z
managed-secondary   managed   secondary    2026-01-15T10:30:00Z
```

## Managing tokens and pairings

List and inspect the tokens you have minted on the primary, and revoke one so it can no longer be used to join:

```bash
edbctl multi-dc list-tokens
edbctl multi-dc get-token <NAME>
edbctl multi-dc revoke-token <NAME>
```

Revoking a token has no effect on locations that already joined with it. Revoke tokens once your joins are complete rather than leaving them to expire.

List, inspect, and remove pairings:

```bash
edbctl multi-dc list-pairings
edbctl multi-dc get-pairing <NAME>
edbctl multi-dc revoke-pairing <NAME>
```

Revoking a pairing tears down the local trust for that relationship. Do this when you retire a location from the deployment.

## Create a Postgres database cluster across data centers

Once the locations are paired, provisioning works exactly as in a shared-storage multi-DC deployment: in the HM console, create a database cluster and select the location for each database node. See [Configuring a multi-DC deployment](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/#create-a-postgres-database-cluster-across-different-data-centers) for the topology options and their operational notes.

## Trust topology and disaster recovery

This method establishes trust between the primary and each secondary. Secondaries aren't paired with one another.

The practical consequence is that the primary is required to establish new trust relationships. If you lose the primary location entirely, restore the management console before adding or re-joining locations — see the [HM disaster recovery guide](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/).

### Restoring a Postgres cluster into a different location

> **Important**
>
> Restoring a Postgres cluster into a location other than the one holding its backup isn't supported when each location has its own object storage.
>
> Every cluster is backed up to the object storage of the location that hosts it, and a restore requires the backup and the target location to resolve to the same bucket. With the pairing-token method, different locations never do, so you can restore a cluster only into the location that holds its backup. The attempt is rejected with an explicit error rather than failing partway through the restore.
>
> If restoring across locations is a requirement for your deployment, use the [shared object storage method](https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/install/configuration/multi_dc/multi-dc/) instead, where every location resolves to the same bucket.

## Troubleshooting

- Problem: **`join` fails to reach the primary**
  - Confirm the secondary resolves the primary's portal hostname, and that it resolves to an address the secondary can route to. With private load balancers, check that private DNS is in place.
  - Confirm 443/TCP to the primary's portal is open from the secondary.

- Problem: **`join` fails certificate verification**
  - The primary's portal certificate changed after the token was minted. Mint a new token and join again.
  - If you passed `--no-pin`, the portal certificate must be trusted by the secondary's system trust store. With a self-signed portal certificate, mint the token without `--no-pin`.

- Problem: **the pairing stays `Pending` and never reaches `Synced`**
  - Confirm 8444/TCP is open between the locations, in both directions.
  - Check that each location's portal hostname resolves correctly from its peer.

- Problem: **`join` reports the token is expired**
  - Tokens expire 24 hours after creation by default. Mint a new one on the primary.

- Problem: **the pairing is `Synced` but the location isn't listed by `kubectl get location -n edb-system`**
  - Confirm 9445/TCP from the secondary to the primary's portal is open.
  - Allow a minute or two after the join for registration to complete, then check again.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
