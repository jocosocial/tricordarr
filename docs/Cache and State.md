# Cache and State

Everything about how the React Query cache is written to by hand: how a cache reducer is built, when
to apply a change optimistically, how a control behaves while its mutation is in flight, and the one
narrow case where invalidation is the right tool.

The short version:

- The query cache **is** the app's shared state. There is no separate store.
- A mutation's effect on that cache is applied by a **cache reducer** — named functions that
  transform cached pages — not by refetching.
- Apply the change **before** the request when you can compute it locally; roll back in `onError`.
- **Invalidation is an escape hatch**, not a write path.

## Writing a cache reducer

Reducers live at `src/Hooks/<Domain>/use<Domain>CacheReducer.ts`, one per entity family:
`useCommunitySupportCacheReducer`, `useEventCacheReducer`, `useFezCacheReducer`, `useForumCacheReducer`,
`usePerformerCacheReducer`, `usePhotostreamCacheReducer`, `useQuartermasterCacheReducer`, `useUserCacheReducer`.
Design review and the full rule set: `docs/Specifications/Cache Reducer Pattern.md`.

**Shape.** A reducer is a hook returning named actions — `updateFavorite`, `appendPost`,
`prependImage`, `markRead`. No `useState`, no `useReducer`, no local copy of server data: each
action reads and writes the query cache directly through `setQueryData` / `setQueriesData` and
returns new objects (and the same reference when nothing changes) so React Query re-renders only
when it must. Wrap each action in `useCallback` so memoized children aren't invalidated on every
render. Actions stay **synchronous** — callers treat them as cache writes, so the cancel is fired
without awaiting (see `cancelQueriesWithData` below). Actions are **idempotent**: applying the same
create twice (the mutation response and a socket event) leaves one row.

Name actions for what the user did, not for the endpoint that did it. Several actions are shared by
a menu item, a swipeable and a detail screen; the name has to make sense at all three.

### Rules are pure functions, with tests

Anything that decides membership, position or counts is a pure function in
`src/Libraries/<Domain>/<Domain>CacheReduction.ts` with the signature `(oldData, params, entity) => newData`.
The hook only finds the cached queries, calls the function and writes the result. Each function has
unit tests in `__tests__/unit/Test<Domain>CacheReduction.ts`; a new reducer is not done without them.
`useQuartermasterCacheReducer` and `useCommunitySupportCacheReducer` are the shape to copy
(`QuartermasterCacheReduction.ts` / `TestQuartermasterCacheReduction.ts`). `useFezCacheReducer` and
`useForumCacheReducer` still hold their rules inline and untested; extract them, starting with the filter
predicates (`listParamsIncludeFez`, `listParamsAreFavoritesOnly`) and the sort comparators, whenever either
reducer is next touched.

### Page helpers

Never hand-roll page traversal. `src/Libraries/CacheReduction.ts` has the generic helpers, all built
around a `PageItemAccessor<TPage, TItem>` (`get`/`set` pair) so one implementation covers every page
shape:

| Helper                                       | Use                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `updateItemsInPages`                         | Map an updater over every item in every page (the usual "flip a flag" case). |
| `filterItemsFromPages`                       | Remove items matching a predicate.                                           |
| `findInPages`                                | Check whether an item is already present — guard before inserting.           |
| `insertAtEdge`                               | Prepend to the first page or append to the last.                             |
| `moveItemToEdge`                             | Remove, then re-insert at an edge (a bumped thread, a chat with a new post). |
| `sortedInsertIntoPages` / `sortItemsInPages` | Keep a time-ordered list ordered after a write.                              |
| `paginatedHighWaterMark`                     | How far a paginated list has actually been read (drives mark-read).          |
| `adjustPaginatorTotal`                       | Add a delta to every page's `paginator.total` after an insert or removal.    |
| `flattenPagesUnique`                         | Flatten pages into one list, de-duplicated by ID (use it when reading).      |
| `cancelQueriesWithData`                      | Cancel in-flight refetches before an optimistic write (see below).           |

Define the accessor once at module scope next to the key prefix, as
`usePhotostreamCacheReducer.ts` does.

### Decide which caches a write touches

This is where the bugs are. A single entity appears in many cached queries that differ only by their
params, and the params live at `queryKey[1]`. A write has to be judged against each cached query
individually — `setQueriesData` over a bare prefix will drop the entity into caches it doesn't
belong in.

```ts
for (const query of queryClient.getQueryCache().findAll({queryKey: [LIST_KEY]})) {
  const params = query.queryKey[1] as Record<string, unknown> | undefined;
  if (!paramsIncludeThisEntity(params, entity)) {
    continue;
  }
  queryClient.setQueryData(query.queryKey, oldData => /* ... */);
}
```

Removals are the exception: a deleted item is gone from every scope, so `removeImage` applies
universally with no predicate.

### Filter params can make a cache a membership set

A param like `?favorite=true` or `?onlynew=true` does not merely describe the rows — it **defines
which rows belong at all**. An update that clears the flag has to _remove_ the entity from that
cache, and an insert has to check the flag before adding.

`useFezCacheReducer` keeps this in one predicate:

```ts
/** True if the list cache (query params) is a favorites-only cache (?favorite=true). */
function listParamsAreFavoritesOnly(params: Record<string, unknown> | undefined): boolean { ... }

const favoriteMatch = !listParamsAreFavoritesOnly(params) || !!fez.members?.isFavorite;
```

Every action that inserts into or updates a list cache needs that clause. Missing it on one inserter
is exactly how a brand-new, unfavorited chat ended up at the top of a "Favorites" list.

### Paginator bookkeeping

The page helpers touch only the item array. `paginator.start` / `limit` / `total` are left alone,
and `getNextPageParam` (`src/Queries/Pagination.ts`) computes the next request's `start` from the
server's paginator. Insert an item without adjusting `total` and the next page re-fetches a row the
first page already holds, which surfaces as a duplicate key in the list.

- An insert or removal in a list paginated for the current user adjusts `paginator.total` with the shared
  `adjustPaginatorTotal` from `CacheReduction.ts`. Adjust by the number of rows actually added or removed,
  not by one per call: a re-insert of a row the list already holds changes nothing.
- If an action deliberately does not adjust (the endpoint's total is not an exact count, e.g.
  `/forum/post/search`, which filters after the database query), say so in a comment.
- Inserts check `findInPages` first.
- Adjusting `total` alone does not stop the next page from returning a row the client already holds,
  because every later row has shifted by one. Lists built from pages therefore de-duplicate by ID when
  flattening (`flattenPagesUnique`).

### `cancelQueries` only where there is data

A refetch already in flight when the user taps will resolve _after_ the optimistic write and stomp
it. The reducers therefore cancel before writing — but a cancel must be scoped to caches that
actually hold data. Always go through the shared helper, never a bare `queryClient.cancelQueries`:

```ts
cancelQueriesWithData(queryClient, [LIST_KEY]);
```

It is `cancelQueries` with `predicate: query => query.state.data !== undefined`, fired without awaiting.
Cancel before writing, and never `await` it.

A query with no data yet is an **initial load**, not a stale refetch. Cancelling it aborts the only
request that would ever fill that screen, and the optimistic write then no-ops because there is
nothing to patch — leaving an empty list that never recovers.

## Where the reducer is called

The mutation hook in `src/Queries` owns its cache effect. Components call `mutate()` and nothing else.

- **Optimistic:** `onMutate` applies; `onError` applies the inverse and calls the domain's
  `invalidate<Domain>` action (`invalidateFez`, `invalidateForum`, `invalidateEvent`).
- **From the response:** `onSuccess` applies.
- Per-call `mutate(vars, {onSuccess})` callbacks are for the component's own concerns only: close the
  menu, navigate, show a snackbar. They die with the component (see "Callbacks passed to `mutate()` die
  with the component" below), so a cache write there can silently never run.
- When the reducer needs data the mutation variables do not carry (the full `EventData`, a `categoryID`, a
  `selfHeader`), add it to the variables.

Hooks that follow this today: Fez favorite, mute and mark read; Forum thread favorite, mute and pin; Forum
post pin, bookmark and reactions; chat post reactions; Event favorite, photographing and needs-photographer; user roles and access levels;
schedule apply. Many other call sites (about 50 components, screens and hooks) still apply the reducer
after `mutate()` or `mutateAsync()`; move them into the hook when you next touch them.

### Optimistic or not

| Case                                                               | When to write                                                  | Rollback                        |
| ------------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------- |
| Toggle whose new value is known at tap time                        | `onMutate`                                                     | Inverse action, then invalidate |
| One-way action with no inverse (mark read)                         | `onMutate`                                                     | None. Say so in the docstring   |
| Create or edit that returns the entity                             | `onSuccess`, from the response                                 | Not needed                      |
| Confirmed destructive action (delete, cancel, leave)               | `onSuccess`                                                    | Not needed                      |
| Result only the server knows (LFG join or waitlist, hunt call-in)  | `onSuccess` from the response, or invalidate if not enough     | Not needed                      |

## Mutation In-Flight State (double-submit prevention)

The app runs on a cruise-ship network: high latency, jitter, occasional packet loss. Any window where a Post/Send/Save control is tappable while its write is still in flight becomes a duplicate write on that network, because the user reasonably assumes a non-spinning button means nothing happened. See #533 ("Forum/Fez Posting Stopped Spinning Too Early") for the incident that prompted this.

Two failure shapes, two different fixes:

**Formik forms.** Formik only lets the _consumer_ own `isSubmitting` when `onSubmit` returns `undefined`. If `onSubmit` is `async`, it always returns a Promise, and Formik clears `isSubmitting` itself as soon as that Promise resolves — not when the network request completes. `ContentPostForm`'s wrapper was `async` but fired `mutation.mutate()` without awaiting it, so the returned promise resolved a microtask after the mutation was merely _started_, re-enabling the button mid-request.

- If your submit handler is `async` (or calls one), it MUST `await mutation.mutateAsync(...)`, not call `mutation.mutate(...)` and return.
- Prefer this over `mutation.mutate()` + `onSettled: () => setSubmitting(false)`. That pattern only works if the handler is fully synchronous; it silently breaks the moment someone adds an `await` above the mutation call (e.g. to save a photo first), and nothing catches the regression short of tapping the button on a slow network.
- Catch mutation rejections inside the handler (`useTokenAuthMutation`/`usePublicMutation` already raise the error snackbar via `onError`) so the rejection doesn't escape into Formik's submit handling.

**Non-Formik controls** (menu items, swipeables, header buttons, anything driving `mutation.mutate()` directly). Formik isn't involved, so there's no default protection at all — you must explicitly disable the control while the mutation is in flight:

- Single mutation: `disabled={mutation.isPending}` on the pressable (`Menu.Item`, `PrimaryActionButton`, etc). `SubmitIconButton` already does this internally via its `submitting` prop.
- Menus specifically: a `Menu.Item`'s parent menu stays open until `onSettled` calls `closeMenu()` (per `AGENTS.md`'s Menus convention), so the item itself needs `disabled`, not just a loading icon — a loading icon alone (`getStateLoadingIcon`) is decorative and does not block a second tap.
- Batch operations (`Promise.allSettled` over several `mutateAsync` calls) aren't covered by any single mutation's `isPending`: track a local `busy` boolean set before the batch starts and cleared after it settles, and fold it into the button's `disabled`. Don't reuse `setRefreshing` for this — that drives the pull-to-refresh spinner on a parent list, not this control's own tappability.

`PrimaryActionButton`'s `isLoading` prop implies `disabled` (so passing one without the other can't happen); other buttons don't get this for free.

See also "Optimistic Cache Updates (local-first reducer pattern)" below: that pattern adds a step _before_ the mutation starts, but doesn't remove the requirement here to disable the control while it's in flight.

### Idempotency keys on post creation

A write that times out on the ship network may still have landed, and tapping Send again on the kept text would then post a duplicate. Swiftarr guards against this for exactly two endpoints, `POST /forum/:forumID/create` and `POST /fez/:fezID/post`, through an optional UUID `idempotencyKey` field in the `PostContentData` JSON body (no header). `useForumPostCreateMutation` and `useFezPostMutation` send it, through `useIdempotencyKey` (`src/Hooks/Util/useIdempotencyKey.ts`) and the pure tracker in `src/Libraries/Network/IdempotencyKey.ts`.

The key follows the content, not the form. The same parent with the same content (text, images and the `postAs*` flags) always gets the same key; any change gets a new one, so edited text never collides with the earlier attempt. The key is cleared on success, so the next post is new, and on a 409. Every other failure (timeout, network error, 5xx) keeps it, because those are the cases where the first attempt may have landed. The server answers 201 for a new key, 200 with the existing post for the same key and the same parent and text (the app handles that like any success, and `appendPost` already tolerates a post it has seen), and 409 for the same key with different content or when the original post was deleted.

Forum create and post edit decode the field but ignore it, so they do not send one. The key is held in memory for the life of the screen and is not saved with the composer draft: leaving after a failed send and coming back gets a new key. Mutations still never retry automatically (`retry: 0`); the key only makes the user's own re-send safe.

Fez create (`POST /fez/create`) honors the key too (jocosocial/swiftarr#754), through `FezContentData.idempotencyKey`. `FezCreateScreenBase` sends it for every chat, LFG and private event, bound to the whole request body by `getFezContentFingerprint`, because the server compares only type, title and info. A queued private event keeps its key in the outbox, so this is the one place a key outlives the screen.

### Queued local mutations

A write the user makes while the server is unreachable can be kept in the outbox and sent later, instead of failing. This is the only automatic re-send in the app, it is opt-in per content type, and it requires an idempotent endpoint. The sender (`useOutboxSenders`) is the outbox's counterpart of a mutation hook: the same request followed by the same cache reducer. Outbox items never enter the query cache. See `docs/Specifications/Outbox.md`.

### Callbacks passed to `mutate()` die with the component

TanStack Query runs the callbacks passed to `mutate(variables, {onSuccess, onError, onSettled})` only while the component that called it is still mounted. If it unmounts first, the request still completes and the data is thrown away, with no error. Callbacks given to the hook itself (`useMutation({onSuccess})`, including `useTokenAuthMutation`'s error snackbar) aren't affected.

This bites any control that unmounts before its request finishes. The common case is a `Menu.Item` that calls `closeMenu()` before the mutation, since a Paper menu unmounts its items once its close animation ends. The ICS Download and Save Contact items did this: they closed the menu, then opened the download sheet from `mutate()`'s `onSuccess`. The sheet only opened when the request beat the close animation, so on a fresh load it took several taps.

It's a race, so it can look platform-specific or only show on a slow first request. Watch for anything that unmounts the caller: closing a menu or sheet, `navigation.goBack()`, or a list row that disappears.

- **Keep the caller mounted until the mutation settles.** This is the Menus convention in `AGENTS.md`: call `closeMenu()` from `onSettled`, not before `mutate()`.
- **If the control has to go away first,** for example to make room for a sheet, `await mutation.mutateAsync(...)` and do the follow-up after the `await`. The promise settles whether or not the caller is mounted. Catch the rejection, since the hook's `onError` already reports it:

  ```tsx
  const handlePress = async () => {
    closeMenu();
    let ics: string;
    try {
      ics = await mutateAsync(event.eventID);
    } catch {
      // useTokenAuthMutation already shows the error.
      return;
    }
    openDownloadSheet({...});
  };
  ```

- **Work that must always happen,** like a cache reducer, belongs in the hook's own callbacks rather than `mutate()`'s.

### 429 notices

A mutation whose screen shows `RateLimitWarningView` (`src/Components/Views/Warnings`) sets `meta: {inlineRateLimitNotice: true}`. `useTokenAuthMutation` and `usePublicMutation` then skip the error snackbar when the error is a 429 (`isRateLimitError`, `src/Libraries/Network/RateLimit.ts`) and log it as usual. Every other error still shows the snackbar. Pass `mutation.error` and `mutation.submittedAt` to the view; it derives the retry time from `Retry-After`, and the next `mutate()` clears it. Set the meta only where the view is rendered, or the user sees nothing.

## Optimistic Cache Updates (local-first reducer pattern)

If you only update the cache after the server responds, any control whose _appearance_ depends on that cache (a star, a checkmark, a mute icon) sits in the wrong state for the entire round trip — and on the ship's slow network (see "Mutation In-Flight State" above), that's long enough for the user to notice. The fix: for a toggle where you already know the new value the instant the user taps (a boolean flip, a field the user picked), call the reducer _before_ calling `mutation.mutate(...)`, not inside `onSuccess`.

Order of operations:

1. Compute the new value (e.g. `const newValue = !current`).
2. Call the reducer action with that new value — this updates the cache and the UI immediately, before any network request has even started.
3. Call `mutation.mutate(...)`.
4. In `onError`, call the same reducer action again with the _old_ value to roll back, **and** invalidate the relevant keys so the server — not our captured stale copy — gets the last word (see "Rollback is a tiebreak, not a truth" below for why the rollback alone isn't enough).
5. Keep everything already required by "Mutation In-Flight State" (disable the control while pending, `closeMenu()` in `onSettled` for menu items) — this pattern doesn't replace that, it's an addition.
6. Only use `onSuccess` for something that genuinely can't be known until the server responds (see "When NOT to do this" below).

**When NOT to do this:**

- **The new state can't be computed locally.** (`PhotographingMenuItem` used to be listed here, but the user's own `UserHeader` comes from the cached `/user/profile`, so `updatePhotographer` now edits the `photographers` list too. Don't let that list go stale: the event screen, the schedule's photographer filters, and the Shutternaut Calendar all read it, and a stale list cached on one screen gets primed into the next one. `src/Libraries/Events/PhotographerCacheReduction.ts` has the membership rules.) LFG join (`LFGMembershipView` → `updateMembership`) needs the server's full returned `FezData`, because only the server knows whether you landed in the group or on the waitlist.
- **The affected screen is rarely used and always refetches.** The Shutternaut coverage report (`/events/photographerreport`) is not updated by photographer changes. A Shutternaut Manager runs it so infrequently that a reducer for its pages (row update, removal, sorted insert, paginator totals) is not worth the code. `useEventPhotographerReportQuery` refetches on every mount instead, so the report is never stale when opened. Don't add report handling to `updatePhotographer` / `updateNeedsPhotographer`.
- **The action is destructive and confirmed.** Delete, cancel, leave-a-group: the user already confirmed through an alert; rolling back an optimistic delete on failure is a worse surprise than a half-second wait. Apply these in `onSuccess`.
- **The result depends on the server and isn't a simple flip.** Bulk imports, admin diff apply, thread/message create-then-navigate flows: there's no single "new value" to show optimistically, or the screen navigates away before it would matter anyway.

**Where the apply/rollback lives.** In the _hook_ (`onMutate` / `onError`), derived from the mutation variables. This covers Fez favorite/mute (`useFezFavoriteMutation`, `useFezMuteMutation`), Forum favorite/mute/pin (`useForumRelationMutation`, `useForumPinMutation`), Forum post pin, bookmark and reactions (`useForumPostPinMutation`, `useForumPostBookmarkMutation`, `useForumPostReactionMutation`), chat post reactions (`useFezPostReactionMutation`) and the Event favorite and photographer toggles (`useEventFavoriteMutation`, `useEventPhotographerMutation`, `useEventNeedsPhotographerMutation`). The variables carry whatever the reducer needs: the entity id, plus `categoryID` for forums, the full `EventData` for events, the `PostData` for bookmarks. Per-call `mutate(vars, {onError})` callbacks only fire while the calling component is still mounted, and only for the latest `mutate()` call, so on a list where the optimistic update removes the row and unmounts the cell (`?favorite=true`, an event leaving the day planner) a rollback in the call site could never run. Callers just call `mutate()`.

**One-way actions with no rollback.** Some reducer actions have no inverse — `markRead` collapses `readCount` toward `postCount` and can't be un-applied without having captured the prior counts. For these, apply eagerly and say so: there is no `onError` rollback, and a failed request self-heals on the next refetch. Don't let the rule above imply otherwise.

**Rollback is a tiebreak, not a truth.** Inverting the boolean restores the value we _captured at tap time_. If anything else changed the entity during the round trip (a websocket push, a concurrent refetch, the same entity toggled from another screen), the rollback writes stale data back. `updateFavorite` is the sharpest case: it also re-runs `primeEventDetail` with a whole stale `EventData`. Hence the invalidate in step 4.

**The error snackbar still fires.** `useTokenAuthMutation` registers its own `onError` at the hook level (`src/Queries/TokenAuthMutation.ts`), and a per-call `onError` passed to `mutate()`, or an `onError` in the hook's `options`, runs _in addition to_ it, not instead. So a rollback handler neither suppresses the snackbar nor needs to raise one itself — don't add a duplicate.

A small before/after, from `EventCard` and `useEventFavoriteMutation`:

```ts
// Before: cache only updates once the network call finishes -- the star sits stale
// for the whole round trip.
eventFavoriteMutation.mutate(
  {eventID: eventData.eventID, action: newValue ? 'favorite' : 'unfavorite'},
  {onSuccess: () => updateFavorite(eventData, newValue)},
);

// After: the hook flips the cache the instant the user taps and rolls back on failure.
// The component just mutates.
eventFavoriteMutation.mutate({event: eventData, action: newValue ? 'favorite' : 'unfavorite'});

// In useEventFavoriteMutation:
//   onMutate: ({event, action}) => updateFavorite(event, action === 'favorite'),
//   onError: (_e, {event, action}) => {
//     updateFavorite(event, action !== 'favorite');
//     void invalidateEvent(event.eventID);
//   },
```

**Menus keep closing on `onSettled`, not on tap.** This was considered and decided, not overlooked. An optimistic menu item still holds the menu open for the whole round trip, which means the visible win lands on the list underneath rather than in the menu itself. Closing on tap would be the larger UX win, and `AGENTS.md`'s filter-item rule (pick a filter, menu dismisses) arguably already points that way for a favorite/mute item. We're staying with `onSettled` anyway, because:

- the open menu is where a rollback is legible — the row the user tapped visibly reverts, instead of a snackbar appearing over a screen where something silently un-changed;
- it's the only in-flight feedback these items have (`getStateLoadingIcon` on the row);
- one unconditional rule ("mutating items close in `onSettled`") beats a rule with an "unless it's optimistic" carve-out that every future menu-item author has to evaluate.

A mutating toggle (favorite/mute/pin) counts as a **mutating item** under `AGENTS.md`'s Menus section, not a filter item — that ambiguity is what makes this worth stating. If we ever revisit, the follow-up order is: fix the in-flight `disabled` gaps first, then rewrite the Menus rules around "can you compute the new value locally", then convert — with verification aimed squarely at the forced-failure path.

**`cancelQueries` before the optimistic write.** TanStack's optimistic-update recipe starts with `queryClient.cancelQueries(...)` for a reason: a refetch that was already in flight when the user tapped will resolve _after_ our optimistic write and stomp it back to the stale value — the same flicker this pattern exists to remove, on the same slow network that makes the window wide. Rather than asking every call site to remember this, the cancel is folded into the reducer actions themselves (`updateFavorite`, `updateMute`, `updatePinned`, `updatePostPin`, `updatePostBookmark`, the photographer toggles), since they already know which query keys they touch, through `cancelQueriesWithData`. See "`cancelQueries` only where there is data" above for the one thing that cancel must not catch. `cancelQueries` returns a promise; the reducers stay synchronous and fire it with `void` rather than becoming `async`, since callers already treat these as synchronous cache writes. Not awaiting is safe: `cancelQueries` cancels each matching fetch synchronously (the returned promise only reports when the cancelled fetches have settled) and it never rejects. Do not "fix" it with `await`, which would make the reducer async and let the caller's `mutate()` run before the optimistic write.

## Invalidation is an escape hatch

Invalidation is not how this app applies a mutation's effect. `useEventCacheReducer` (`invalidateEvent`),
`useFezCacheReducer` (`invalidateFez`) and `useForumCacheReducer` (`invalidateForum`) each expose it as a
single named action; the other reducers contain no invalidation at all. Those actions are called for
exactly two reasons:

- **Rollback.** Step 4 of the optimistic pattern: after inverting a boolean, invalidate so the
  server gets the last word instead of our captured stale copy.
- **Desync.** A websocket push or a deliberate full refresh where the client genuinely does not know
  what changed.

Invalidation is allowed on a **success** path only for these cases, and each use carries a comment naming
which one:

- **Server-generated payloads:** moderation views (`/mod/*`), the moderation log, admin diffs and logs. The
  client cannot construct them.
- **Server-derived aggregates:** `/notification/global`. Patch a count locally when the action determines it
  (Community Support does for `openReportCount`); invalidate when it does not, for example the next-event
  state after favoriting an event.
- **Outcome unknown:** a lost response after a write that may have landed (`useHuntPuzzleCallInMutation`).
- **Admin screens:** everything under `src/Queries/Admin` is exempt from the pattern.

Everywhere else, invalidation is for rollback and desync, through the reducer's one named action.

**`refetchType: 'all'` needs the `queryFn` guard.** `invalidateFez` uses `refetchType: 'all'` on the lists,
which also refetches inactive queries, so it skips queries with no `queryFn` (persisted-cache entries whose
screen hasn't mounted this session): React Query has nothing to refetch them with and throws. The default
`refetchType: 'active'`, which `invalidateForum` and `invalidateEvent` use, needs no guard, because an
active query always has a `queryFn`.

**Fetching a fez detail marks it read.** Swiftarr marks a fez read on every `GET /fez/:id`, so a
detail refetch is never side-effect free. Never invalidate `/fez/:id` with `refetchType: 'all'`.
`invalidateFez` refetches the detail only when it is `active` (the lists use `'all'`), and `useFezData`
subscribes the detail query only while its screen is focused (`subscribed: isFocused`). Together these keep a
chat that is cached, or mounted under another tab, from being refetched, and so marked read and its
notifications cleared, when a new post arrives or the app returns to the foreground. It refetches when the
user views it again.

If you are reaching for `invalidateQueries` on a success path, the reducer is missing an action or a
predicate — write that instead. Refetching a page of results over the ship's network is the cost
this whole pattern exists to avoid.

## Query keys

Each domain defines its endpoints and key builders once, in `src/Queries/<Domain>/<Domain>CacheKeys.ts`.
Queries, mutations and the reducer all import them. No endpoint string literal appears in a reducer, component
or screen, and a reducer finds caches with an exact key builder rather than `startsWith` or a regex over
`queryKey[0]` followed by sniffing the data's shape. Where invalidation is allowed, the list of keys to
invalidate is a function in the same file, as `getQuartermasterCacheKeys` is. Moderation and admin key lists
live in their own domain's file and build on the public domains' builders.

`src/Helpers` holds struct and enum logic only; there is no `<Struct>Helpers.getCacheKeys()`. Query keys are
`[endpoint, queryParams, sessionID, serverUrl, userID]`; reducers match on the `[endpoint]` prefix and read
filters from `queryKey[1]`.

Each domain's file is the one place that knows its endpoints: `FezCacheKeys.ts`, `ForumCacheKeys.ts`,
`EventCacheKeys.ts`, `PerformerCacheKeys.ts`, `PhotostreamCacheKeys.ts`, `UserCacheKeys.ts`,
`HuntCacheKeys.ts`, `ClientCacheKeys.ts`, `AdminCacheKeys.ts`, `ModerationCacheKeys.ts` and so on. When a reducer
must patch every cache of a family whose ID it cannot know (every performer detail, every thread opened by
post ID), the file exports a classifier such as `isPerformerDetailEndpoint` or `isForumThreadByPostEndpoint`.
The reducer uses it in the `predicate`; it does not test `queryKey[0]` with `startsWith` or a regex of its
own. Admin screens stay on invalidation (rule 7.1) and their key lists are in `AdminCacheKeys.ts`.
Request-only paths (the URL of a POST) may stay inline in the mutation; anything a query reads, a reducer
writes or an invalidation lists comes from the file.

## Properties of `setQueryData`

Not defects, but they explain behavior that otherwise looks odd.

- A reducer write sets `dataUpdatedAt` to now and clears `isInvalidated`. A query that was marked stale while
  unmounted, then patched by a reducer, looks freshly fetched for the next 60 seconds. Screens that must show
  server truth on mount set `refetchOnMount: 'always'` (fez detail and lists, forum threads); keep that for any
  list where being a minute stale matters.
- A background refetch cancelled by a reducer is not restarted.

## Debugging the query cache

A useful debugging snippet:

```ts
const allJoinedQueries = queryClient
  .getQueryCache()
  .getAll()
  .filter(q => Array.isArray(q.queryKey) && q.queryKey[0] === '/fez/joined');

console.log('[PersonalEvents] total /fez/joined queries:', allJoinedQueries.length);
allJoinedQueries.forEach((q, i) => {
  console.log(`[PersonalEvents] query ${i} key:`, JSON.stringify(q.queryKey));
  console.log(`[PersonalEvents] query ${i} dataUpdatedAt:`, new Date(q.state.dataUpdatedAt).toISOString());
});
```
