# Local Swiftarr Database

How to read, and when necessary change, the database behind a local Swiftarr, so flows that need data (a
registration code to create an account, an existing user to log in as) can find it. Local development
databases only. Never run any of this against a shared, preprod or production server.

## Find the database

Swiftarr's defaults (see `Sources/swiftarr/configure.swift` in the Swiftarr repo): PostgreSQL on port 5432,
database `swiftarr`, user `swiftarr`. A local instance normally runs in Docker. Several Swiftarr stacks can run
at once (for example one per worktree, on other ports), so identify the one the server on port 3050 uses:

```
lsof -nP -iTCP:3050 -sTCP:LISTEN                      # the Swiftarr process
docker ps --format '{{.Names}}\t{{.Image}}\t{{.Ports}}'
```

Pick the `postgres` container that publishes port 5432. If the Swiftarr was started with `DATABASE_*`
environment variables pointing elsewhere, use those instead; ask the user if it is not obvious.

Run queries inside the container, which needs no password and no local `psql`:

```
docker exec <postgres-container> psql -U swiftarr -d swiftarr -c "<SQL>"
```

Do not write passwords or connection strings into committed files.

## Registration codes

Table `registrationcode`:

| Column | Meaning |
| ------ | ------- |
| `code` | The code, stored lowercase with no spaces (six characters in the current data). |
| `user` | The user the code was used by; `NULL` while the code is unused. |
| `is_discord_user` | `true` for codes reserved for Discord users on the preprod server. |
| `discord_username` | Who a reserved code was handed to. |
| `updated_at` | When the code was last assigned. |

Find codes that can be used to register:

```
SELECT code FROM registrationcode WHERE "user" IS NULL AND NOT is_discord_user LIMIT 5;
```

Check the supply before a run that registers, because every Register run consumes one:

```
SELECT count(*) FILTER (WHERE "user" IS NULL AND NOT is_discord_user) AS unused,
       count(*) FILTER (WHERE "user" IS NOT NULL) AS used,
       count(*) AS total
FROM registrationcode;
```

At the time of writing, the local database had 6 unused codes out of 110. In that data, 100 of the codes were
flagged `is_discord_user`; they are meant for the preprod Discord flow, not for ordinary registration.

If the supply runs low, add codes (local database only):

```
INSERT INTO registrationcode (id, code, is_discord_user)
VALUES (gen_random_uuid(), 'abc123', false);
```

Codes must be lowercase with no spaces. This insert has not been exercised against the app yet; confirm the
Register flow accepts a newly inserted code before relying on it. Passing the code to a flow: set the
`TWITARR_REG_CODE` environment variable (see `docs/Testing.md`, "Flow environment variables").

Do not edit or delete existing code rows to "free" a used code; the `user` column is a foreign key, and a
used code belongs to a real test account. Insert new codes instead.

## Users

Existing accounts, for flows that log in rather than register:

```
SELECT username, created_at FROM "user" ORDER BY created_at DESC LIMIT 10;
```

This shows usernames only; passwords are hashed and cannot be recovered. A flow that logs in needs a known
password, so create the test account with the Register flow (which sets one) and pass the username and
password to later flows as `TWITARR_USER` and `TWITARR_PASSWORD`. Do not use or modify accounts you did not
create for testing; other accounts in the database may belong to someone's other work.

## Cleaning up

Test accounts accumulate and use up registration codes. Leave them unless the user asks you to remove them;
deleting a user touches many related tables, and no cleanup procedure has been worked out here yet.
