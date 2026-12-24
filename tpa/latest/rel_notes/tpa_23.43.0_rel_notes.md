---
title: Trusted Postgres Architect 23.43.0 release notes
product: Trusted Postgres Architect
version: 23.45.0
url: https://www.enterprisedb.com/docs/tpa/latest/rel_notes/tpa_23.43.0_rel_notes/
lastModified: 2026-12-10T22:26:47Z
---

# Trusted Postgres Architect 23.43.0 release notes

Released: 18 March 2026

New features, enhancements, bug fixes, and other changes in Trusted Postgres Architect 23.43.0 include the following:

## Highlights

- Support for SLES 15 SP7
- Improved SSH configuration options

## Enhancements

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>Added support for SLES 15 SP7 across all platforms.</summary><p>TPA now supports SLES 15 SP7, upgrading from SP6. This support extends to all platforms, including bare-metal, AWS, and Docker. TPA can now be used as a deployment node on SLES 15 SP7 and can also provision and manage target nodes running this Service Pack. The update includes new AMI images, Docker base images, and validated package builds.</p></details></td></tr>
<tr><td><details><summary>Improved SSH configuration, supporting jump host.</summary><p>TPA now fully populates its generated <code>ssh_config</code> with all the options needed by ansible. Ansible uses the config instead of adding options to the command line. The configuration can now include a jump host, which will therefore be automatically used when deploying.</p></details></td></tr>
<tr><td><details><summary>Added task selector to skip cluster SSH key installation in authorized_keys.</summary><p>Added a new task selector <code>ssh-cluster-key-config</code> that allows skipping
the 'Ensure authorized_keys allows admin access' task during deployment. This
is useful in environments where the <code>authorized_keys</code> file is managed externally
or is read-only (e.g. Oracle Cloud Infrastructure).</p>
</details></td></tr>
</tbody></table>

## Changes

<table class="table w-100"><thead><tr><th>Description</th><th width="10%">Addresses</th></tr></thead><tbody>
<tr><td><details><summary>Support <code>--keep-compression</code> in <code>barman-wal-restore</code>.</summary><p>Replaced the deprecated <code>-z</code> flag with <code>--keep-compression</code> in the Barman <code>restore_command</code> for installations using Barman 3.12+. TPA implements a conditional
fallback to the deprecated flag for legacy versions, maintaining backward compatibility
while adopting modern CLI standards based on the detected or specified Barman
version.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Standardize <code>pemworker</code> argument ordering for PEM 10.4.</summary><p>Refactored <code>pemworker</code> command-line usage to place subcommands (e.g., <code>--enable-probe</code>)
as the first argument. This update addresses changes in the PEM 10.4 CLI, which
no longer supports arbitrary argument positioning, ensuring that TPA continues
to successfully configure and manage PEM agents.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Ensure Docker platform compatibility with recent Docker versions.</summary><p>Recent versions of Docker no longer populate the top-level <code>NetworkSettings.IPAddress</code>
field when inspecting containers - the IP is now only available within <code>NetworkSettings.Networks[&lt;name&gt;].IPAddress</code>.
This caused container provisioning to fail when TPA attempted to determine the
IP of containers. TPA now checks the top-level field for compatibility with older
Docker versions, falls back to the configured <code>docker_networks</code> entry if defined,
and otherwise uses the first available network IP.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Updated OpenJDK version used in EFM SLES 15 deployments.</summary><p>The OpenJDK version used in EFM for SLES 15 deployments has been updated
to a newer version (from version 11 to 21). The reason behind is to ensure the
availability of an OpenJDK version in the SLES 15 repositories used on the docker
images.</p>
</details></td><td></td></tr>
<tr><td><details><summary>Updated EFM-dependency OpenJDK in RHEL, Debian and Ubuntu.</summary><p>This change ensures that EFM uses the latest available version of OpenJDK
in the supported distributions:</p> <ul> <li>RHEL 8 and 9, from version 11 to 21.</li> <li>Debian 11, from version 11 to 17.</li> <li>Ubuntu 22.04 and 24.04, from version 11 to 21.</li> </ul>
</details></td><td></td></tr>
<tr><td><details><summary>TPA will now create an rc-local service on systems without rc-local.</summary><p>A change has been introduced to support distributions that do not have
rc-local by default. The change includes creating a custom TPA rc-local service
and ensuring that it is enabled on the system's boot. This allows TPA to run <code>/etc/tpa/rc.local</code>
at startup, providing a consistent way to execute TPA startup tasks across different
distributions.</p>
</details></td><td></td></tr>
<tr><td><details><summary>TPA now blocks use of the pgextended flavour with EDB Postgres® AI Distributed (PGD) 4 or later.</summary><p>Deploy now fails with a clear error if <code>postgres_flavour</code> is set to <code>pgextended</code>
with <code>bdr_version</code> 4 or later. The <code>pgextended</code> flavour is only supported with PGD
3.x. Use <code>edbpge</code> instead for PGD 4 and later.</p>
</details></td><td>51418</td></tr>
</tbody></table>

## Bug Fixes

<table class="table w-100"><thead><tr><th>Description</th></tr></thead><tbody>
<tr><td><details><summary>TPA will now retry EFM's health check after an upgrade.</summary><p>In a busy system, the cluster can take a bit longer to recover making just
a single health check insufficient. This change introduces a retry mechanism for
efm's health check after an upgrade to give the cluster more time before deciding
that the upgrade has failed.</p>
</details></td></tr>
<tr><td><details><summary>Fixed PEM version pinning issues on Debian/Ubuntu.</summary><p>Resolved a dependency conflict on Debian/Ubuntu systems that occurred when
pinning the PEM version. TPA now correctly pins both <code>edb-pem-cli</code> and <code>edb-pem-agent</code>
dependencies to the same version, preventing the package manager from rejecting
the installation due to mismatched version requirements.</p>
</details></td></tr>
<tr><td><details><summary>Fixed EFM switchover failures on busy systems with standby lag.</summary><p>Fixed an issue where EFM switchover operations could fail during upgrades
or maintenance operations on busy systems when the standby server was lagging
behind the primary. Previously, TPA's pre-switchover health checks would immediately
fail if standby nodes were not fully synchronised with the primary, causing upgrade
procedures to abort even when the nodes would catch up within seconds. TPA now
implements a wait-and-retry mechanism in the EFM health check that monitors cluster
status and waits for all nodes to synchronise before allowing the switchover to
proceed. This ensures switchover operations only begin when the cluster is in
a safe state for promotion. This resolves spurious failures on distributed systems
where temporary replication lag exists during upgrade workflows on production
systems with active workloads.</p>
</details></td></tr>
<tr><td><details><summary>AWS provisioning now validates that specified security groups exist.</summary><p>When provisioning AWS clusters with <code>ec2_groups</code> configured in <code>config.yml</code>,
TPA now explicitly validates that the specified security groups actually exist.
Previously, if a non-existent security group was specified (for example, due to
a typo in the group name), provisioning would continue silently and EC2 instances
would be created using the VPC's default security group instead. This could result
in instances having incorrect or unexpected network access rules without the user
realizing it. Provisioning now fails immediately with a clear error message indicating
which region has the problem, what filters were used, and guidance on how to fix
the issue. This prevents security misconfigurations and makes troubleshooting
easier. Additionally, TPA now provides explicit validation with actionable error
messages when creating optional AWS resources such as Internet Gateways, Route
Tables, and Elastic IP associations, improving error visibility during provisioning.</p>
</details></td></tr>
</tbody></table>

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
