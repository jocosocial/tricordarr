# Accounts and Sessions

Tricordarr can hold several accounts, on several servers, and shows one at a time.

| Record | What it is |
|---|---|
| Account | A person on a server. Kept after signing out, so signing in again is easy |
| Server profile | What a server told us, such as cruise dates, and whether it is in pre-registration mode |
| Session | What the app is showing: a server, and an account or nobody |

## What must stay true

- **Data never crosses between sessions.** A switch rebuilds everything below `SessionBoundaryProvider`, with a new cache and
  new connections. Anything that must survive a switch belongs above it.
- **A late response can't touch the wrong account.** An action that comes from a request says which session it was for, and
  is ignored if that session is no longer active.
- **Signing in never signs anyone else out.**
- **A screen that signs in uses the server it was given**, not the active session's.
- **A server's address is only an identity after `normalizeServerUrl()`.**
- **Only one switch runs at a time.** Switching to a signed-out account asks for its password.
- **When the server rejects a token**, that account is marked as signed out remotely and the user is told. Maintenance mode
  doesn't count.
- **Code that reads storage right after a write** waits for `flushSessionWrites()` or `flushAppConfigWrites()` first.

## Signing out

| Action | What happens |
|---|---|
| Sign out | The token, cookie and cached data are deleted. The account stays in the list |
| Sign out everywhere | The same, and the server drops every device |
| Remove | The account and everything saved for it are deleted |

The app then moves to the most recently used account that is still signed in, or to browsing without one.

## The setup flow

First-time setup, boarding and adding an account are one flow with different steps.

- **Nothing changes until the account step is finished.** Earlier steps read the chosen server directly, with no session.
  Backing out leaves the app as it was.
- **Then everything changes at once**, through `useOnboardingCommit`. That rebuilds the navigators. First-time setup and
  boarding pick up again at the screen that shows who is signed in, which still belongs to the account step.
- **Adding an account ends at that commit.** The app opens on the new session with a message saying who signed in.
- **A new account's recovery key is shown before signing in.** Signing in first would rebuild the screen, and the user would
  never see the key.
- **Every new account agrees to the server's code of conduct first**, wherever it was started from.

### Boarding

Boarding moves someone from the pre-registration server to the ship's, and there is no way back. The old server's accounts,
sessions and data are deleted in the same step that activates the new session. Notification settings carry over to the new
sign-in.

## Settings

There is no single settings object. [Settings Belong to the Device](../../decisions/settings-scope.md) explains why.

| Kind | Read with |
|---|---|
| Preferences, shared by every account | `useConfig()` |
| Notification settings, per account | `useAccountNotifications()` |
| Dismissed Today cards, per account | `useTodaySettings()` |
| What the server told us | `useServerProfile()` |
| Fixed values, never saved | `AppConstants` |

- **Setters take only what changed**, such as `updateAppConfig({schedule: {hidePastLfgs: true}})`. Never change the object in
  place.
- **Someone browsing without an account has no notification settings**, so those controls are disabled.
- **A server profile keeps gaps as gaps.** The hook fills in defaults for reading, but storage has to show what isn't known.
- **Native code gets only what it uses**, never the whole config.
