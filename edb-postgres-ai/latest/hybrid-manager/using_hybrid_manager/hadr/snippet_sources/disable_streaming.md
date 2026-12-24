---
title: Disable resource streaming on an affected location
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/snippet_sources/disable_streaming/
lastModified: 2026-12-18T15:28:20-05:00
---

# Disable resource streaming on an affected location

While a location is unreachable, the control plane keeps trying to stream resource-management messages to it. Disabling that stream stops the error loop and allows you to delete control-plane resources belonging to a location that can no longer acknowledge deletions.

Disable streaming on every location that was lost, and only on those. Base the decision on whether the location was lost, not on whether it's healthy now.

> **Important**
>
> Only disable streaming once you've confirmed the location is genuinely down, rather than experiencing a transient network problem. This procedure assumes the location won't recover on its own.

## HM version 2026.10 (or earlier)

Patch the `Location` custom resource on the control plane:

```shell
kubectl patch location <location-name> -n default \
  --type merge \
  -p '{"spec":{"stream":{"remoteResources":{"disabled":true}}}}'
```

Confirm it took effect:

```shell
kubectl get location <location-name> -n default -o jsonpath='{.status.conditions}' | jq
```

You should see a `StreamingDisabled` condition:

```text
- lastTransitionTime: "2026-07-02T00:39:53Z"
  message: Remote-resource streaming to this location is disabled
  reason: StreamingDisabledBySpec
  status: "True"
  type: StreamingDisabled
```

## HM version 2026.11 or later (including 1.5)

Disable streaming on the Location with [`edbctl disaster-recovery set-location-streaming`](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_disaster_recovery/#edbctl-disaster-recovery-set-location-streaming) (the `edbctl dr` alias):

```shell
edbctl dr set-location-streaming --id <location-id> --disable
```

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`.

Confirm it took effect:

```shell
edbctl location list
```

You can also check in the HM console: the **Locations** page shows `StreamingDisabled` for the location. Treat it as an operator-declared "this location is down or under recovery" marker.

### Check streaming across all locations

#### HM version 2026.10 (or earlier)

List every location with its streaming setting:

```shell
kubectl get location -n default \
  -o custom-columns='NAME:.metadata.name,STREAMING_DISABLED:.spec.stream.remoteResources.disabled'
```

A location showing `false` or `<none>` has streaming enabled.

#### HM version 2026.11 or later (including 1.5)

List every location and check the Streaming column:

```shell
edbctl location list
```

Streaming must be disabled on every lost location, including one you've already replaced with a new location that reuses its ID, and on no other location.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
