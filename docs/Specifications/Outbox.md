# Outbox (queued local mutations)

Content the user made that the server does not have yet. Built for #540 (create a private event while the server is
unreachable). Every chat create uses it: Seamail, LFG and private event, which are one content type (`fezCreate`)
because they are one request (`POST /fez/create`) told apart by `fezType`.

## What the user sees

- Creating a Seamail, an LFG or a private event while the server is unreachable asks what to do: **Queue to Send**, **Save as Draft** or
  **Keep Editing**. The prompt says the event has NOT been created.
- If a save was sent and got no answer (timeout, network error, 5XX), the prompt offers only Queue to Send and Keep
  Editing, because the event may already exist and only a retry with the same key is safe.
- A queued private event shows in its day on the Schedule day list and the Day Planner with a dashed yellow outline
  and a "Not Sent" badge. Tapping it opens Drafts & Pending. A queued LFG or Seamail is not shown in the LFG or
  Seamail list; it is listed under Drafts & Pending only.
- Settings > Content > Drafts & Pending lists what is waiting to be sent and the drafts, with Send Now, Edit and
  Discard as swipe actions on each (Discard on the opposite side), and a tap to edit. Both sections always show,
  with a line saying so when empty. A gear in its header opens Settings > Query Client, which has the switch that
  turns the feature off.
- The Connection Disrupted banner says how many items will send when the server is back, and the Schedule tab,
  drawer row and rail show a yellow badge counting the queued private events (`schedulePending`). Queued LFGs and
  Seamails are in the banner's count but have no tab badge: those tabs' badges are unread counts. Drafts are not
  counted.
- Nothing ever reads as "sent" until the server has answered. `getOutboxStatusText` is the one place the wording
  lives.

## Why not TanStack paused mutations

- `onlineManager` is not wired, so mutations fail instead of pausing, and "offline" here means the server-specific
  disruption counter, not the device's network state.
- Persisted mutations live in the query cache file, which is thrown away on every app update (`buster`) and once
  it is older than the cache time (`maxAge`). Queued content would be lost without a word.
- Items have to be listed, edited, discarded and held for review, which the mutation cache does not offer.

## Pieces

| Piece | Where | Notes |
|---|---|---|
| Schema | `src/Libraries/Outbox/OutboxSchema.ts` | A zod union on `kind`. One member per content type |
| File | `src/Libraries/Storage/OutboxStorage.ts` | `outbox-<sessionID>.json` in the documents directory. No buster, no maximum age |
| Store | `src/Libraries/Outbox/OutboxStore.ts` | In memory, mirrored to the file through an ordered write chain. No React |
| Hooks | `src/Hooks/Outbox/` | `useOutbox`, `useOutboxCounts`, `usePendingScheduleItems`, `useOutboxSenders` |
| Kinds | `src/Libraries/Outbox/OutboxKinds.ts` | Label, title, edit path and schedule placement per kind |
| Drain | `src/Libraries/Outbox/OutboxDrain.ts` | Pure classification and retry rules, and `drainOutbox` |
| Runner | `src/Components/Libraries/OutboxRunner.tsx` | Mounted in `TricordarrApp`. Decides when to drain |

## States

`queued` items are sent automatically. `sending` is the one in flight. `draft` waits for the user. `needsReview`
was refused, or gave up, and waits for the user.

`outcomeUnknown` is set when a send starts and stays set until the server gives a definite answer. While it is set
the content may already be on the server, so the item is re-sent with the same idempotency key and cannot be
edited. An item stored as `sending` when the app starts becomes `queued` with `outcomeUnknown` set: the app died
mid-request.

## What a failed send does

| Outcome | Action |
|---|---|
| 201, or 200 (the server recognised the key) | Apply the cache effect, remove the item, "Sent" snackbar |
| Response fails schema validation | The server accepted it: remove the item and invalidate the lists |
| 409 | `needsReview`. The key is known but the content is gone or differs. Send Now mints a new key |
| 401 | Stay `queued`, stop the pass, wait five minutes |
| 429 | Stay `queued`, stop the pass, honor `Retry-After` |
| Other 4XX | `needsReview` with the server's reason |
| Network error, timeout, 5XX | Stay `queued`, back off (15s doubling to 5m), stop the pass. Five 5XX in a row: `needsReview` |

A pass sends oldest first, one at a time, and stops at the first item the server does not answer, so a server that
is down gets one request per pass. Each item is written to disk as `sending` before its request goes out.

## When the runner drains

- Something is queued and the server is not marked unreachable. This covers launch, a new item and recovery.
- The app returns to the foreground.
- The user taps Send Now.
- A timer, which only exists while something is queued: the end of the nearest retry delay, or every 15 seconds
  while the server is marked unreachable.

While the server is marked unreachable, queries are disabled and nothing else would notice it returning. The runner
calls `/client/health` directly (not through a query, so a failure neither counts toward the disruption threshold
nor raises a snackbar). A healthy answer resets the error count, which clears the banner and re-enables queries,
and then the outbox drains. This probe runs only while something is queued.

## Idempotency

Every fez create sends `FezContentData.idempotencyKey` (jocosocial/swiftarr#754). The key is bound to the whole
request body (`getFezContentFingerprint`): the same body gets the same key, a changed body gets a new one. The
server only compares type, title and info, so a reused key with a changed time would come back as a 200 carrying
the old event; binding the key to the whole body rules that out. An item with `outcomeUnknown` cannot be edited for
the same reason: the edit would need a new key and could create a second event beside one that already landed.

Against a server without #754 the key is ignored and a timed-out create that is retried can produce two events.

## Adding a content type

1. Add a member to `OutboxItemSchema` holding the request body and whatever the form needs to reopen.
2. Add its entry to `OutboxKinds`. The compiler asks for it.
3. Add its sender to `useOutboxSenders`: the request followed by the cache reducer, like a mutation hook's
   `onSuccess`. The compiler asks for this too.
4. In the form's submit handler, call an offline handler like `useFezOfflineSubmit` when the server is
   marked unreachable or the request got no answer (`isUnansweredError`), and set `meta.offlinePrompt` on the
   mutation so the error snackbar does not also fire.

The server endpoint must be idempotent before a content type is queued.

## Off switch

Settings > Query Client has a Queue When Offline switch (`userPreferences.enablePendingContent`, on by
default, read through `usePendingContentEnabled`). It exists so the feature can be turned off on board if it
misbehaves. Off means:

- Forms do not offer to queue or draft. A save that cannot reach the server fails with the usual error.
- The runner sends nothing on its own: no drain on launch, recovery or foreground, no retry timer and no health
  probe. Send Now on an item still sends it.
- Turning it off discards everything waiting to be sent (queued, in flight or held for review), after a
  confirmation when there is something to lose. Drafts are kept. A request already in flight cannot be recalled.
- A draft can still be sent with Send Now. If that send fails it stays listed, worded as waiting for Send Now, and
  the banner does not promise that it will send.

Turning it back on restores the prompt and automatic sending.

## Scope

The outbox belongs to a session and is deleted with it: signing out, removing the account or a revoked token
discards anything not sent, the same as composer drafts. Sending happens only while the app is running in the
foreground.
