---
title: Re-enable resource streaming on a location
product: EDB Postgres AI
version: 1.5.0 (LTS)
url: https://www.enterprisedb.com/docs/edb-postgres-ai/latest/hybrid-manager/using_hybrid_manager/hadr/snippet_sources/reenable_streaming/
lastModified: 2026-12-18T15:28:20-05:00
---

# Re-enable resource streaming on a location

Re-enable streaming on a location that was lost only when both of these are true:

- Every Postgres cluster, replica and group that ran in it has been removed. If you re-enable streaming before that, HM creates them again from scratch, rather than from their backups.

- The location is back: its replacement has connected to the control plane and is heartbeating. If you re-enable streaming on a location that is still lost, HM lets you create clusters there, but nothing answers, so they stay pending.

## HM version 2026.10 (or earlier)

Patch the `Location` custom resource on the control plane:

```shell
kubectl patch location <location-name> -n default \
  --type merge \
  -p '{"spec":{"stream":{"remoteResources":{"disabled":false}}}}'
```

Confirm it took effect by listing every location with its streaming setting:

```shell
kubectl get location -n default \
  -o custom-columns='NAME:.metadata.name,STREAMING_DISABLED:.spec.stream.remoteResources.disabled'
```

A location showing `false` or `<none>` has streaming enabled.

## HM version 2026.11 or later (including 1.5)

Re-enable streaming on the Location with [`edbctl disaster-recovery set-location-streaming`](https://www.enterprisedb.com/docs/edbctl/latest/using/edbctl_disaster_recovery/#edbctl-disaster-recovery-set-location-streaming):

```shell
edbctl dr set-location-streaming --id <location-id> --enable
```

Where `<location-id>` is the ID of the location, as shown in the Location ID column of `edbctl location list`.

Confirm it took effect by listing every location and checking the Streaming column:

```shell
edbctl location list
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
