# When the Server Says No

Swiftarr can close a whole area to a user: everything during maintenance, or one feature at a time. That refusal is an
instruction, not an error. **Stop showing the content, including what is already cached, and say why.**

## What each answer means

| Answer | Meaning | What the app does |
|---|---|---|
| 451 | The feature is turned off | Fetches the list of disabled features again, and the feature's checkpoint takes over |
| 403, signed in | Maintenance mode, or this user can't see this one thing | Fetches the client settings to find out which |
| 401, signed out | Maintenance mode, or the endpoint needs an account | The same |
| 401, signed in | The token is no longer good, or the account is banned | Marks the account as signed out |
| 404 | It doesn't exist, or the server won't say that it does | Shows an error for that one thing |

- **Never decide from the status alone, or from the reason text.** Maintenance mode sends the same 403 as a route only
  staff may use, with nearly the same words. The client settings say which it is, and the server always answers for
  those.
- **The error handler in `SwiftarrQueryClientProvider` does all of this.** A screen or query never handles these
  statuses itself. Reads and writes are treated the same.
- **Show no error message when a card explains it.** If the check doesn't explain the refusal, the user sees the error.

## Maintenance mode

- **Every screen is replaced by the maintenance card unless its route says `opensInMaintenance`.** The navigators do it,
  so a screen adds nothing. Set the flag only if the screen needs nothing from the API, like help or the app's settings.
- **Signing in, switching accounts and changing servers must always open.** They are how someone who is let in gets in.
- **A screen that opens anyway hides the server content on it.** Today does this card by card.
- **Hold requests back while it lasts**, except to the endpoints the server answers for anyone.
- **Badges and counts go too.** They point at things the user can't open.
- **Keep the cache.** The content comes back when maintenance ends, and the app checks for that by itself.

## Disabled features

- **Wrap every screen of a feature in `DisabledFeatureScreen`**, including the ones only reached from another screen.
- **Staff tools follow Swiftarr's own site.** If the site leaves a tool open when the feature is off for the site alone, set
  `onlyWhenOffForAll`, so staff can prepare the feature. If the server answers staff even when the feature is off for every
  app, as it does for most moderation, don't wrap the screen.
- **A list that mixes features leaves out the disabled ones.**
- **Enforce the whole list in the app. A 451 is never guaranteed.** The server keeps answering when a feature is off for
  Tricordarr alone, and for some features, such as seamail, even when it is off for every app.
- **Ask `useFeature()`, never the server's list.** It knows who is exempt, and which features go down together.
- **In pre-registration the app has no list.** The server refuses it to everyone below the minimum access level, so the
  app doesn't ask. A 451 is then shown as an error.
