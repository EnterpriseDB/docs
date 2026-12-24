---
title: Hybrid Manager operator 2.4.0 release notes
product: Hybrid Manager operator
version: "2"
url: https://www.enterprisedb.com/docs/hm-operator/latest/rel_notes/hm-operator_2.4.0_rel_notes/
lastModified: 2026-12-10T09:30:23Z
---

# Hybrid Manager operator 2.4.0 release notes

Released: 14 December 2026

Version 2.4.0 is the minimum operator for Hybrid Manager (HM) 1.5.0. It refuses an edit that moves `spec.version` back to an older HM version unless you confirm it, and tightens disaster recovery: a recovery is refused when this HM doesn't run every scenario the one it recovers from ran, every stage restores from one full backup, and the recovered state is backed up before the recovery completes. A deployment held by preflight is now reported in a condition on the `HybridControlPlane`, and HM 1.5 and later keep their `kapp-controller` app records in `edb-system`.

## Highlights

- **Changing `spec.version` to an older Hybrid Manager version is refused.** An older version can undo state a newer one wrote, so the operator rejects the edit at admission instead of starting the downgrade. A pipeline that re-applies a manifest pinned to an earlier version now fails until the version is corrected, or the downgrade is confirmed with an annotation for a support-led rollback.

- **A recovery is refused unless this Hybrid Manager runs every scenario the one it recovers from ran.** A recovery restores every scenario's data, but only the scenarios this installation runs come back as features, so preflight stops the recovery before it starts. Recovering from an object storage folder written by an earlier operator records no scenarios at all, so those recoveries need `spec.recoveryFrom.preflight.allowMissingScenarios`.

- **The operator moves Hybrid Manager's `kapp-controller` app records to `edb-system` for HM 1.5 and later.** It happens automatically on the first reconcile after you upgrade the operator, and no deployed resource is touched.

- **A recovery now takes a Velero backup of the recovered state before it completes.** Until that backup exists, the recovered installation's own folder holds nothing of what the recovery restored. Recoveries take longer to reach `Completed`, and the object storage needs room for one more full backup.

## Features

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>A recovery backs up the recovered state before it completes
</summary><p>A recovery now ends with a <code>TakeBackup</code> stage, which takes a Velero backup of the recovered control plane and waits for it to complete before the recovery reaches <code>Completed</code>. Until that backup exists, this installation's own object storage folder holds no backup of what the recovery restored — a promoted standby holds only the ones it took as a secondary, a fresh recovery none at all — so a failback or a later recovery from the folder would restore none of it. The backup is taken from Hybrid Manager's own schedule, so it is a full backup, and its name is recorded in <code>status.recovery.takenBackup</code>.</p>
</details></td></tr>
</tbody></table>

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>A deployment held by preflight is reported in a <code>PreflightPassed</code> condition
</summary><p>While preflight holds a new generation of the <code>HybridControlPlane</code>, the operator now reports it in a <code>PreflightPassed</code> condition whose <code>observedGeneration</code> is the held generation, so a deployment waiting on a missing or invalid secret no longer looks like one that has finished. The condition is <code>False</code> with reason <code>ChecksFailed</code> and a message naming the failing checks, <code>Unknown</code> with <code>ChecksRunning</code> while they run or while the results belong to an earlier generation, and <code>True</code> with <code>ChecksPassed</code>, or with <code>NoChecks</code> where the Hybrid Manager version has no secret requirements. Read it with <code>kubectl describe hybridcontrolplane edbpgai</code>, or with <code>edbctl hybrid-manager status</code> in edbctl 1.12 or later; as before, <code>status.phase</code>, <code>status.message</code>, and <code>status.observedGeneration</code> stay as the last deployed generation left them. A change to <code>spec.componentsParameters</code> alone doesn't re-run the checks, so the condition stays <code>True</code> for that change.</p>
</details></td></tr>
</tbody></table>

## Security Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>The operator runs with a read-only root filesystem
</summary><p>The operator's container now runs with <code>readOnlyRootFilesystem: true</code>, alongside <code>allowPrivilegeEscalation: false</code>, all capabilities dropped, and <code>runAsNonRoot: true</code>, with an <code>emptyDir</code> volume mounted at <code>/tmp/kustomizations</code> for its working files. A cluster policy that requires a read-only root filesystem now admits the operator's deployment unchanged. No configuration change is needed.</p>
</details></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>A downgrade of <code>spec.version</code> is refused
</summary><p>An update that changes <code>spec.version</code> to an older Hybrid Manager version than the installed one is now rejected at admission, because an older version can undo state a newer one wrote: retired scenarios, rewritten configuration, and migrations that don't run backwards. The error names the command that confirms a support-led rollback — <code>kubectl annotate hybridcontrolplanes.edbpgai.edb.com edbpgai edbpgai.edb.com/confirm-downgrade=&lt;version&gt; --overwrite</code> — after which you repeat your change; the operator clears the annotation once that version is settled, so a confirmation doesn't pre-authorize a later downgrade. Long-term support and innovation versions are compared across lines, so moving from <code>v1.4.5</code> to <code>v2026.7.0</code> is an upgrade and moving back is a downgrade. A pair of versions the operator can't order is allowed with a warning.</p>
</details></td></tr>
<tr><td><details><summary>Preflight checks the scenarios the Hybrid Manager being recovered ran
</summary><p>A recovery now fails preflight when this Hybrid Manager doesn't run every scenario the installation it recovers from ran, reported as <code>RecoveryScenariosChecker</code> under the <code>Preflight</code>'s <code>status.initializationChecks</code> with the missing names. A recovery restores every scenario's data, but only the scenarios this Hybrid Manager runs come back as features, so the check refuses the recovery before it starts rather than leaving it stalled part-way. Add the missing scenarios to <code>spec.scenarios</code>, or set <code>spec.recoveryFrom.preflight.allowMissingScenarios: true</code> to recover without them: their features stay off until you add them, and the waived failure is recorded in <code>status.recovery.ignoredPreflightFailures</code>. An object storage folder written by an earlier operator records no scenarios, so recovering from one fails this check until you set that field.</p>
</details></td></tr>
<tr><td><details><summary>Hybrid Manager's <code>kapp-controller</code> app records live in <code>edb-system</code>
</summary><p>For Hybrid Manager 1.5 and later, the operator keeps the <code>kapp-controller</code> app records of Hybrid Manager's components in <code>edb-system</code> instead of <code>default</code>, and moves the records an earlier operator left behind on its first reconcile after you upgrade. Only records the operator owns are moved, no deployed resource is touched, and the operator records a <code>KappAppRecordsMoved</code> event. If an app is recorded in both namespaces under different ownership, nothing is deployed: the installation goes to phase <code>Failed</code> with a <code>KappAppRecordsConflict</code> warning that names the apps and tells you which record to keep and which to delete.</p>
</details></td></tr>
<tr><td><details><summary>New installations put the Istio gateway in <code>edb-system</code>
</summary><p>When you create a <code>HybridControlPlane</code> for Hybrid Manager 1.5 or later, the operator sets <code>spec.globalParameters.istio_gw_namespace</code> to <code>edb-system</code>, so a fresh installation's Istio gateway, and the load balancer in front of it, land there instead of in <code>istio-system</code>. Check that firewall rules, DNS, and certificates that name the gateway's namespace match on a new installation. An installation that already exists, or one created on an earlier version, is left without the parameter and keeps its gateway where it is, including across the upgrade to 1.5. A value you set yourself is honored, and once the parameter is set the operator carries it forward when an update omits it, so the gateway is never moved by accident.</p>
</details></td></tr>
<tr><td><details><summary>An installation fails preflight when Velero's <code>default</code> locations already exist
</summary><p>Before Hybrid Manager 1.5, the <code>upm-velero-config</code> component deploys its <code>BackupStorageLocation</code> and <code>VolumeSnapshotLocation</code> as <code>default</code> in the <code>velero</code> namespace, taking over whatever is already there and pointing your own Velero's default locations at Hybrid Manager's object storage. A first installation now fails preflight when either exists, reported as <code>ExistingVeleroLocationsChecker</code> under the <code>Preflight</code>'s <code>status.initializationChecks</code> with the message <code>Found existing Velero locations that the installation would overwrite</code>. Remove those locations, or recreate them under another name, before installing. The check is skipped for Hybrid Manager 1.5 and later, which give their locations names of their own, and when <code>upm-velero-config</code> is listed in <code>spec.disabledComponents</code>.</p>
</details></td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>A recovery could restore from a partial backup, or from several backups
</summary><p>Fixed a bug where the stages of a recovery each picked the backup they restored from, so a recovery could bring different parts of the control plane back from different points in time, and could restore from a partial backup — one an administrator took by hand, or one from a schedule of their own covering a few namespaces — leaving a fraction of the control plane behind. The recovery now picks one backup, once: the newest completed backup in the source folder that covers everything, recorded in <code>status.recovery.sourceBackup</code> and restored from by every later stage. Newer backups that were passed over are named, with the reason, in the preflight message and the operator log, and a recovery whose source folder holds no full backup fails the stage instead of waiting.</p>
</details></td></tr>
<tr><td><details><summary>A failed upgrade job was never retried
</summary><p>Fixed a bug where an upgrade job that failed, most often by being OOMKilled, blocked the upgrade indefinitely. The operator now deletes a failed pre-upgrade or post-upgrade job whose container resources differ from the ones the <code>HybridControlPlane</code> asks for and runs it again, so raising <code>upgrade_job_memory_limit</code> after an OOMKill is enough to retry the upgrade. A failed job whose resources match what you ask for is kept, so a failure that resources don't explain isn't retried in a loop.</p>
</details></td></tr>
<tr><td><details><summary>The in-cluster Hybrid Manager registry on IPv6 and dual-stack clusters
</summary><p>Fixed a bug where installing the operator chart with the in-cluster Hybrid Manager registry enabled (<code>hmRegistry.enabled</code>) failed on IPv6 and dual-stack clusters. No configuration change is needed.</p>
</details></td></tr>
<tr><td><details><summary>A secondary restarted while its primary was down kept polling it
</summary><p>Fixed a bug where a secondary location whose operator restarted while the primary was unreachable kept polling that primary indefinitely instead of looking for the one that took over. It now re-homes onto the surviving primary after 5 minutes without reaching it, while a brief primary restart is still not mistaken for an outage.</p>
</details></td></tr>
<tr><td><details><summary>Locations restored by a recovery lost their reported capabilities
</summary><p>Fixed a bug where a recovery restored the lost site's <code>Location</code> resources without their status, so the capabilities and the last heartbeat their agent had reported were lost. Without those capabilities, Hybrid Manager refuses to restore the lost site's clusters into another location, because it can't tell whether the two share an object storage bucket. A <code>Location</code> the recovery creates now comes back with its status from the backup.</p>
</details></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
