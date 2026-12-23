# Outbox

Holds content the user made while the server was unreachable, and sends it later. It is the only thing in the app that
re-sends a write without being asked. A content type has to opt in.

## Guarantees

- **Nothing reads as "sent" until the server has answered.**
- **Unsent content survives a restart and an app update.** It lives in its own file, not the query cache.
- **Unsent content is never written to the query cache.** Lists that show it merge it in as they render.
- **It belongs to a session.** Signing out, removing the account or a revoked token discards it.
- **It sends only while the app is open in the foreground**, oldest first. It stops at the first item that gets no
  answer, so a server that is down isn't flooded.

## When the outcome is unknown

A request that timed out may still have worked. The item is marked as unknown *before* it is sent, so the mark survives
the app being killed mid-request. Until the server gives a definite answer, the item:

- is re-sent with the same idempotency key, so the server can recognize it
- can't be edited or turned into a draft, because a changed copy could create a second one

The key covers the whole request body. Swiftarr compares only some of the fields, so reusing a key after changing the
time would return the old item as if it had worked.

If the server refuses an item, it waits for the user instead of retrying forever.

## The off switch

Settings > Query Client can turn the outbox off, in case it misbehaves on board. While it is off, forms fail with the
usual error, and nothing is sent unless the user taps Send Now. Turning it off discards what is waiting, after a
confirmation, but keeps drafts.

## Adding a content type

**The server endpoint must be idempotent first.** Without that, a retry can create duplicates.

Then add it to `OutboxItemSchema`, and the compiler points out most of what is missing. It can't point out the form: the
submit handler has to offer to queue when the server doesn't answer. `useFezOfflineSubmit` is the example.

## Why not TanStack's paused mutations

They are stored with the query cache, which is thrown away on every app update, so content would disappear silently.
They also can't be listed, edited or held for review. And they pause when the *device* is offline, while on the ship the
usual problem is an unreachable *server*.
