# Storage

## Map

Accounts, sessions, tokens: see [Accounts and Sessions](Accounts%20and%20Sessions.md). Tokens are `expo-secure-store` (one value per account); the metadata is AsyncStorage. Read and written via `SessionStorage.ts` and `SessionPersistence.ts`.

Small scalar config: AsyncStorage via `StorageKeys` in `src/Libraries/Storage/index.ts` (device config, OOBE completed version).

| Store | Key | Scope |
|---|---|---|
| SecureStore | `ACCOUNT_TOKEN_V1_<accountID>` | account (secret) |
| SecureStore | `ACCOUNT_COOKIE_V1_<accountID>` | account (secret): raw `swiftarr_session` webview cookie |
| SecureStore | `ACCOUNT_SCHED_API_KEY_V1_<accountID>` | account (secret): the admin's sched.com API key, entered in Cruise Settings and never sent by Swiftarr; deleted with the token |
| SecureStore | `LAST_SESSION_ID_V1` | device pointer; the one thing background code reads |
| AsyncStorage | `ACCOUNTS_V2`, `SESSIONS_V3`, `SERVER_PROFILES_V1` | small metadata arrays; an account row carries its notification settings |
| AsyncStorage | `APP_CONFIG_V4` | device-wide settings |
| AsyncStorage | `APP_OOBE_COMPLETED_VERSION_V1` | device |
| File | `query-cache-<sessionID>.json` | session; deleted with the session |
| File | `outbox-<sessionID>.json` | session; content waiting to be sent and its drafts (`OutboxStorage.ts`). No version buster and no maximum age; deleted with the session |

Tokens are in the Keychain/Keystore rather than AsyncStorage, one small value per account, which also sidesteps the ~2 KB value caution on older iOS that a single blob of every session was creeping toward.

The earlier keys (`SESSIONS_DATA_V1`, `APP_CONFIG_V2`, `APP_CONFIG_V3`, `ACCOUNTS_V1`, `SESSIONS_V2`, `ACCOUNT_PREFS_V1_<accountID>`) are never read; a device that only has them starts fresh. They are left in place (the `StorageKeys` versioning convention) rather than deleted.

React Query cache: a file in the documents directory via `QueryCacheStorage.ts`. One file per session, named `query-cache-${sessionID}.json`.

Images: the filesystem via `ImageStorage.ts`.

## Why the query cache is a file

Android AsyncStorage's default export is still the legacy v2 Room/SQLite backend. Each key is one row, and reads go through `CursorWindow`, which caps a single value at about 2MB. Writes past that succeed; the next cold-start read fails with `Row too big to fit into CursorWindow`. Total AsyncStorage is also capped around 6MB. A 30-day `gcTime` query cache blows past both.

`expo-file-system` has no per-value ceiling and no 6MB total cap, so the whole cache can live in one file. Hard cutover: old `REACT_QUERY_CACHE_*` AsyncStorage rows are abandoned.

## Tradeoffs

`File.write` is asynchronous since expo-file-system 58 and runs off the JS thread, but `superjson.stringify` is synchronous and dominates. If write jank ever shows up, `File.open()` / `writableStream()` are the escape hatch.

File writes are not atomic. The adapter writes a `.tmp` sibling, awaits that write, then moves it over the target. The await is load-bearing: moving while the native write is still in flight leaves an empty cache file and can reject the write with "it already exists". Every `File.write` caller must await it, or a failure escapes `try/catch` as an unhandled rejection.

Restore is all-or-nothing: one corrupt file discards the whole cache. TanStack already does that cleanup in `persistQueryClientRestore`. A saved cache older than the cache time (`apiClientConfig.cacheTime`, passed as the persister's `maxAge`) or written under a different `buster` is discarded the same way.

Removing a session (or an account, which removes its sessions) deletes its cache file, and signing an account out or revoking it clears the cache of its sessions. `persistSessionState` does this by diffing the previous and next state, so no caller has to remember to.

## Rule

Keep AsyncStorage for small scalar config only. Anything that can grow unbounded goes to the filesystem.
