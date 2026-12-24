---
title: Creating a new profile
description: Describes how to create a new profile
product: EDB Postgres Advanced Server
version: "18"
url: https://www.enterprisedb.com/docs/epas/latest/epas_security_guide/04_profile_management/01_creating_a_new_profile/
lastModified: 2026-12-21T22:29:39+05:30
---

# Creating a new profile

<div id="creating_a_new_profile" class="registered_link"></div>

Use the `CREATE PROFILE` command to create a new profile. The syntax is:

```sql
CREATE PROFILE <profile_name>
       [LIMIT {<parameter value>} ... ];
```

Include the `LIMIT` clause and one or more space-delimited parameter/value pairs to specify the rules enforced by EDB Postgres Advanced Server.

## Parameters

- `profile_name` specifies the name of the profile.

- `parameter` specifies the attribute limited by the profile.

- `value` specifies the parameter limit.

EDB Postgres Advanced Server supports the following `value` for each `parameter`:

`FAILED_LOGIN_ATTEMPTS` specifies the number of failed login attempts that a user can make before the server locks them out of their account for the length of time specified by `PASSWORD_LOCK_TIME`. Supported values are:

- An `INTEGER` value greater than `0`.
- `DEFAULT` — The value of `FAILED_LOGIN_ATTEMPTS` specified in the `DEFAULT` profile.
- `UNLIMITED` — The connecting user can make an unlimited number of failed login attempts.

`PASSWORD_LOCK_TIME` specifies the length of time that must pass before the server unlocks an account that was locked because of `FAILED_LOGIN_ATTEMPTS`. Supported values are:

- A `NUMERIC` value greater than or equal to 0. To specify a fractional portion of a day, specify a decimal value. For example, use the value `4.5` to specify 4 days, 12 hours.
- `DEFAULT` — The value of `PASSWORD_LOCK_TIME` specified in the `DEFAULT` profile.
- `UNLIMITED` — The account is locked until a database superuser manually unlocks it.

`PASSWORD_LIFE_TIME` specifies the number of days that the current password can be used before the user is prompted to provide a new password. Include the `PASSWORD_GRACE_TIME` clause when using the `PASSWORD_LIFE_TIME` clause to specify the number of days that pass after the password expires before connections by the role are rejected. If you don't specify `PASSWORD_GRACE_TIME`, the password expires on the day specified by the default value of `PASSWORD_GRACE_TIME`, and the user can't execute any command until they provide a new password. Supported values are:

- A `NUMERIC` value greater than or equal to 0. To specify a fractional portion of a day, specify a decimal value. For example, use the value `4.5` to specify 4 days, 12 hours.
- `DEFAULT` — The value of `PASSWORD_LIFE_TIME` specified in the `DEFAULT` profile.
- `UNLIMITED` — The password doesn't have an expiration date.

`PASSWORD_GRACE_TIME` specifies the length of the grace period after a password expires until the user is forced to change their password. When the grace period expires, a user can connect but can't execute any command until they update their expired password. Supported values are:

- A `NUMERIC` value greater than or equal to 0. To specify a fractional portion of a day, specify a decimal value. For example, use the value `4.5` to specify 4 days, 12 hours.
- `DEFAULT` — The value of `PASSWORD_GRACE_TIME` specified in the `DEFAULT` profile.
- `UNLIMITED` — The grace period is infinite.

After a password expires, psql `\password` fails because the session can't run the query psql uses to look up the hashing method. Change the password with `ALTER USER <name> PASSWORD '<new_password>'`. Add `REPLACE '<old_password>'` if the profile has a `PASSWORD_VERIFY_FUNCTION`.

`PASSWORD_REUSE_TIME` specifies the number of days a user must wait before reusing a password. Use the `PASSWORD_REUSE_TIME` and `PASSWORD_REUSE_MAX` parameters together. If you specify a finite value for one of these parameters while the other is `UNLIMITED`, old passwords can never be reused. If both parameters are set to `UNLIMITED`, there are no restrictions on password reuse. Supported values are:

- A `NUMERIC` value greater than or equal to 0. To specify a fractional portion of a day, specify a decimal value. For example, use the value `4.5` to specify 4 days, 12 hours.
- `DEFAULT` — The value of `PASSWORD_REUSE_TIME` specified in the `DEFAULT` profile.
- `UNLIMITED` — The password can be reused without restrictions.

`PASSWORD_REUSE_MAX` specifies the number of password changes that must occur before a password can be reused. Use the `PASSWORD_REUSE_TIME` and `PASSWORD_REUSE_MAX` parameters together. If you specify a finite value for one of these parameters while the other is `UNLIMITED`, old passwords can never be reused. If both parameters are set to `UNLIMITED`, there are no restrictions on password reuse. Supported values are:

- An `INTEGER` value greater than or equal to 0.
- `DEFAULT` — The value of `PASSWORD_REUSE_MAX` specified in the `DEFAULT` profile.
- `UNLIMITED` — The password can be reused without restrictions.

The reuse rules can't detect a reused password that a client sends as a `scram-sha-256` hash. See `PASSWORD_ALLOW_HASHED`.

`PASSWORD_VERIFY_FUNCTION` specifies password complexity. Supported values are:

- The name of a PL/SQL function.
- `DEFAULT` — The value of `PASSWORD_VERIFY_FUNCTION` specified in the `DEFAULT` profile.
- `NULL`

If the client sends a hashed password, the function receives the hash instead of the password. See `PASSWORD_ALLOW_HASHED`.

`PASSWORD_ALLOW_HASHED` specifies whether an encrypted password is allowed. If you specify `TRUE`, the system allows a user to change the password by specifying a hash-computed encrypted password on the client side. If you specify `FALSE`, then a password must be specified in a plain-text form to validate. Otherwise, an error is thrown if a server receives an encrypted password. Supported values are:

- A Boolean value `TRUE/ON/YES/1` or `FALSE/OFF/NO/0`.
- `DEFAULT` — The value of `PASSWORD_ALLOW_HASHED` specified in the `DEFAULT` profile.

When `PASSWORD_ALLOW_HASHED` is `TRUE`, a client can hash the new password before sending it, as psql `\password` and libpq's `PQencryptPasswordConn` do. The server then never sees the plain-text password, which affects two profile rules:

- `PASSWORD_VERIFY_FUNCTION` receives the hash in the `new_password` parameter, not the password, so it can't check the password the user chose. A `scram-sha-256` hash contains uppercase and lowercase letters, digits, and symbols, so it usually passes complexity rules, and a weak password can be set this way. An `md5` hash is `md5` followed by 32 lowercase hexadecimal digits, so it passes a length-only rule but fails rules that require a symbol or an uppercase letter. A rule like that rejects every client-hashed `md5` password, strong or weak. Either way, the function doesn't check the password the user chose.
- `PASSWORD_REUSE_TIME` and `PASSWORD_REUSE_MAX` can't detect a reused password sent as a `scram-sha-256` hash, because every SCRAM hash uses a new random salt. Reuse of an `md5` password is still detected, because the `md5` hash for a given user and password is always the same.

To enforce `PASSWORD_VERIFY_FUNCTION` and the reuse limits on every password change, set `PASSWORD_ALLOW_HASHED` to `FALSE`. The server then rejects a hashed password with `ERROR:  must specify password in plaintext format`, and you must set passwords with `ALTER USER ... PASSWORD '...'`. psql `\password` doesn't work for roles whose profile sets `PASSWORD_ALLOW_HASHED` to `FALSE`.

> **Warning**
>
> When `PASSWORD_ALLOW_HASHED` is `FALSE`, the new password is sent to the server in plain text. Make sure every client connection uses TLS so the password is never sent unencrypted. Enforce this in `pg_hba.conf` rather than relying on client settings:
>
> - Enable SSL on the server (`ssl = on`, with a server certificate and key). See [Secure TCP/IP connections with SSL](https://www.postgresql.org/docs/current/ssl-tcp.html) in the PostgreSQL documentation.
> - Use `hostssl` entries instead of `host` entries for remote connections. For example, `hostssl all all 0.0.0.0/0 scram-sha-256` for IPv4 and `hostssl all all ::/0 scram-sha-256` for IPv6.
> - To refuse any remaining non-TLS connection, add `hostnossl all all all reject` before any `host` entries. The server uses the first matching line in `pg_hba.conf`. This line also rejects non-TLS TCP/IP connections from the local host (127.0.0.1 and `::1`), so make sure local tools connect using TLS or a Unix-domain socket (`local` entries).
> - Reload the server configuration after editing `pg_hba.conf`. For example, as a superuser, run `SELECT pg_reload_conf();`.

> **Note**
>
> - The `PASSWORD_ALLOW_HASHED` isn't an Oracle-compatible parameter.
> - Use `DROP PROFILE` command to remove the profile.

## Examples

The following command creates a profile named `acctg`. The profile specifies that if a user doesn't authenticate with the correct password in five attempts, the account is locked for one day:

```sql
CREATE PROFILE acctg LIMIT
       FAILED_LOGIN_ATTEMPTS 5
       PASSWORD_LOCK_TIME 1;
```

The following command creates a profile named `sales`. The profile specifies that a user must change their password every 90 days:

```sql
CREATE PROFILE sales LIMIT
       PASSWORD_LIFE_TIME 90
       PASSWORD_GRACE_TIME 3;
```

If the user doesn't change their password before the 90 days specified in the profile has passed, a warning appears at login. After a grace period of three days, their account can't invoke any commands until they change their password.

The following command creates a profile named `accts`. The profile specifies that a user can't reuse a password within 180 days of the last use of the password and must change their password at least five times before reusing the password:

```sql
CREATE PROFILE accts LIMIT
       PASSWORD_REUSE_TIME 180
       PASSWORD_REUSE_MAX 5;
```

The following command creates a profile named `resources`. The profile calls a user-defined function named `password_rules` that verifies that the password provided meets their standards for complexity:

```sql
CREATE PROFILE resources LIMIT
       PASSWORD_VERIFY_FUNCTION password_rules;
```

- [Creating a password function](https://www.enterprisedb.com/docs/epas/latest/epas_security_guide/04_profile_management/01_creating_a_new_profile/01_creating_a_password_function/): When specifying PASSWORDVERIFYFUNCTION, you can provide a customized function that specifies the security rules to apply when your users change their password. For example, you can specify rules that stipulate that the new password must be at least n characters long and can't contain a specific value.

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
