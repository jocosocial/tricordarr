# Cache and State

The React Query cache is the app's only copy of server data. A write changes the cache directly through a **cache reducer**,
and doesn't refetch. [The Query Cache Is the Only Store](../../decisions/query-cache-as-state.md) explains why.

## Writing a cache reducer

A reducer is a hook, one per feature, in `src/Hooks/<Domain>/use<Domain>CacheReducer.ts`. It returns named actions such as
`updateFavorite`. `useQuartermasterCacheReducer` is a good one to copy.

- **Name an action for what the user did**, not for the endpoint.
- **Never change cached data in place.** Return new objects, or the same one if nothing changed.
- **Keep actions synchronous**, and safe to run twice. A response and a socket message can both deliver the same post.
- **Put the rules in pure functions** in `src/Libraries/<Domain>/<Domain>CacheReduction.ts`, with unit tests. That covers
  what belongs in a list, where it goes and how counts change. The hook only finds the cached queries and calls them.
- **Use the page helpers** in `src/Libraries/CacheReduction.ts` instead of looping over pages yourself.

### Decide which caches a write touches

This is where most bugs are. The same item can be in many cached lists that differ only in their filters. Check each one's
filters (`queryKey[1]`) before writing to it. A removal is the exception, since a deleted item is gone from all of them.

**A sort decides where the item goes.** Put it where the server's sort for that query would, read from the query's
filters and the list's default, even when the list on screen holds its old order. Whether and when a mounted list shows
the new order is up to the list, not the reducer. See [Lists](../interface/lists.md#when-a-list-moves).

**A filter can decide what belongs in the list.** With `?favorite=true`, un-favoriting has to remove the item, and an insert
has to check the flag first. Missing this once put new chats at the top of Favorites.

### Counts

The server uses `paginator.total` to decide where the next page starts. When you add or remove rows, adjust it with
`adjustPaginatorTotal`, by the number of rows that really changed. If an endpoint's total isn't exact, leave it alone and
say so in a comment.

The next page can still repeat a row, so flatten lists with `flattenPagesUnique`.

### `cancelQueries` only where there is data

A refetch that was already running would overwrite your change when it finishes. Call `cancelQueriesWithData` before
writing, and don't await it.

Never call `cancelQueries` itself. It also cancels a list's first load, which leaves the list empty for good.

## Where the reducer is called

The mutation hook in `src/Queries` calls it. The component calls `mutate()` and handles only its own business, such as
closing a menu. If the reducer needs more data, add it to the mutation's variables.

| The write | Change the cache in | If it fails |
|---|---|---|
| A toggle, when you know the new value | `onMutate` | Undo, then invalidate |
| Marking something read | `onMutate` | Nothing. It corrects itself |
| Creating or editing | `onSuccess`, from the response | Nothing to undo |
| Deleting or leaving, after a confirmation | `onSuccess` | Nothing to undo |
| Something only the server can decide, such as joining an LFG with a waitlist | `onSuccess`, from the response | Nothing to undo |

## Optimistic Cache Updates

A toggle should change the moment it is tapped, not when the ship's network answers.

```ts
onMutate: ({event, action}) => updateFavorite(event, action === 'favorite'),
onError: (_error, {event, action}) => {
  updateFavorite(event, action !== 'favorite');
  void invalidateEvent(event.eventID);
},
```

- **Undoing isn't enough.** The item may have changed while the request was running, so invalidate it too.
- **The undo must work without a refetch.** A write can take a row out of the only list that holds it, so keep what
  the reducer needs to put it back, such as the row itself, in the context `onMutate` returns.
- **One of several writes doesn't refetch.** A refetch can move rows that succeeded off the loaded pages, or bring back
  rows whose removal hasn't reached the server yet. If a [bulk action](../interface/lists.md#bulk-actions) can send the
  write, its variables extend `BulkActionProps`, and `onError` passes `getRollbackInvalidateOptions` to the reducer,
  which marks the caches stale.
- **Don't show your own error message.** The shared mutation hook already does.
- **The control still has to be disabled** while the request runs.
- **Skip this for a rarely used screen that refetches whenever it opens**, such as the Shutternaut coverage report.

A menu stays open until the request settles, even for an optimistic toggle. We considered closing it on tap. Staying open
lets the user see the change undone if it fails.

## Mutation In-Flight State (double-submit prevention)

Any control that can be tapped again while its write is running will create duplicates on the ship's network.

- **Form:** an `async` submit handler must await `mutateAsync()`. If it only calls `mutate()`, Formik thinks the form is
  finished and enables the button straight away. Catch the error, which has already been shown.
- **Anything else:** set `disabled={mutation.isPending}`. A loading icon doesn't block taps.
- **Several writes at once:** keep your own `busy` flag around all of them. Don't borrow the list's refresh state.

### Idempotency keys on post creation

A request can time out after the server has already saved the post. Forum replies, chat messages and new chats, LFGs and
private events send a key, so sending the same thing again returns the original instead of making a copy.

The key belongs to the content. Changing anything gives a new key. It is kept after a failure, and cleared on success or when
the server says the key was used for something else.

Leaving the screen forgets the key, except for a chat, LFG or event waiting in the [Outbox](../../architecture/app/outbox.md).
Editing a post and creating a thread have no such protection.

Mutations never retry by themselves. The Outbox is the only thing that sends again without the user asking.

### Callbacks passed to `mutate()` die with the component

`mutate(data, {onSuccess})` runs its callbacks only if the component is still on screen when the request finishes. Closing a
menu, going back or losing a list row all remove it. The request succeeds and nothing happens. It is a race, so it may only
show up on a slow connection.

- **Keep the component there until the request settles.** For a menu, that means closing it in `onSettled`.
- **If it has to go first, await `mutateAsync()`** and carry on after it. Catch the error.
- **Work that must always happen**, such as changing the cache, goes in the mutation hook.

### 429 notices

A screen that shows `RateLimitWarningView` sets `meta: {inlineRateLimitNotice: true}` on its mutation, which turns off the
error message for that one error. Set it only if the view is there, or the user sees nothing.

## Invalidation is an escape hatch

Refetching is slow on the ship, so it isn't how a write shows up. If you want `invalidateQueries` after a success, the
reducer is probably missing an action.

It is right in two situations: after undoing a failed change, and when the app can't know what changed, as with a socket
message.

After a success it is allowed only in these cases. Say which one in a comment. Older comments call this list "rule 7.1".

- **Only the server can build the data**, such as moderation views and logs. A moderator mutation takes the `/mod/*`
  keys as `moderationKeys` in its variables and refetches them itself with `invalidateModerationViews`, so the refetch
  happens even if the screen has gone.
- **The server works out a total** that the app can't.
- **The outcome is unknown**, because the response to a write was lost.
- **Admin screens**, which are exempt from reducers.

**Fetching a chat marks it read.** Never refetch one the user isn't looking at, or its notifications disappear. That is why
`invalidateFez` refetches lists in the background but not the chat itself.

`refetchType: 'all'` throws for a cached query whose screen hasn't opened since the app started. Skip queries that have no
`queryFn`.

## Query keys

Each feature defines its keys once, in `src/Queries/<Domain>/<Domain>CacheKeys.ts`. Queries, mutations and reducers import
them, along with any list of keys to invalidate. Never write an endpoint as text in a reducer, component or screen, and never
match keys with `startsWith`. If a reducer has to find a whole family of queries, export a function that recognizes them from
the same file.

The URL of a write can stay in its mutation.

## A write makes data look fresh

Changing a cached query also clears its stale mark, so for the next minute it looks newly fetched. A screen that must show
the server's version when it opens sets `refetchOnMount: 'always'`.
