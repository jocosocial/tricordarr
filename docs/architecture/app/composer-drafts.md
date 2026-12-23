# Composer Drafts

An unsent reply in a thread or chat is kept, so leaving the screen doesn't lose it. Each thread or chat has one draft.
They are listed in Settings > Content > Drafts & Pending, next to the [Outbox](outbox.md).

- **A draft is only restored into an untouched composer.** It never replaces something the user has typed.
- **Drafts belong to the session.** Signing out or removing the account deletes them.
- **Sending deletes the draft from the mutation hook, not the screen.** The user may leave while the request is still
  running.
- **Photos are saved as files.** They are too big for AsyncStorage, which limits a value to about 2 MB on Android.
- **Changes to one draft happen in order**, so a slow save can't bring back a draft that was just deleted.
