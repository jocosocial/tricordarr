# Storage

| What | Where |
|---|---|
| Tokens, cookies and other secrets | SecureStore, one entry per account |
| Settings, and the list of accounts | AsyncStorage |
| Cached server data | One file per session |
| Unsent content | One file per session. It never expires |
| Images and [drafts of posts](composer-drafts.md) | Files, with a small AsyncStorage entry per draft |

- **Anything that can grow goes in a file.** On Android, AsyncStorage accepts a value over about 2 MB and then can't read it
  back. It also has a limit of about 6 MB in total.
- **Write to a temporary file, then move it into place.** Await the write first. Moving too early leaves an empty file.
- **Deleting a session deletes its files.** Saving the session state takes care of it, so callers don't have to.
- **The cache is all or nothing.** A damaged or outdated file is thrown away.
- **There is no migration.** When a stored shape changes, its key gets a new version and the old one is ignored. For accounts
  and sessions, that sends people through setup again.
