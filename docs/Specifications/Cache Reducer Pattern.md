# Cache Reducer Pattern

Review and specification of Tricordarr's cache reducer pattern, written for
[issue #674](https://github.com/jocosocial/tricordarr/issues/674) (review the pattern) and its
parent, [issue #288](https://github.com/jocosocial/tricordarr/issues/288) (post-mutation local state
updates). Covers how the pattern works
today, how it compares with TanStack Query practice and with Bluesky (`~/Projects/public/social-app`),
what is wrong or drifting, the rules a reducer must follow, and which parts of the app still write to
the cache by invalidation. Written 2026-12-05 against `912afa64` (Tricordarr) and `f7399a645`
(Bluesky), with React 19.3.0, React Native 0.88.1 and `@tanstack/query-core` 5.101.4 installed.

This is an exploration. No code was changed. `docs/Cache and State.md` stays the working guide; the
[Specification](#specification) section here is what that guide should say once the
[findings](#findings) are fixed.

## Summary

The pattern is sound and will scale. It is TanStack's own optimistic-update recipe (cancel, write,
roll back, refetch on error) with one deliberate difference: success never refetches. That is the
right trade for a ship network.

- **Keep** the hook-of-named-actions shape, the page helpers in `src/Libraries/CacheReduction.ts`,
  per-query param checks, and invalidation as an escape hatch only.
- **What will not scale is how reducers are written and called, not the idea.** Four things need to
  become standard before more domains are converted:
  1. Membership and sort rules go in pure functions with unit tests, as Quartermaster and Community
     Support already do. The two largest reducers (Fez, 918 lines; Forum, 1,110) have no tests.
  2. The mutation hook applies its own reducer. Today 12 hooks do; the rest rely on about 50
     call sites remembering to.
  3. One shared helper cancels in-flight queries. See finding F1.
  4. One place per domain defines query keys. There are three conventions today.
- **One latent bug affects every reducer.** No `cancelQueries` call has the "only where there is
  data" guard that `docs/Cache and State.md` requires, so an optimistic write can cancel another
  screen's first load and leave it empty. Confirmed against the installed library. See F1.
- **Coverage.** Of 107 mutation hooks, 47 apply their result through a reducer, 47 still
  invalidate or refetch, and 13 need no cache write. Of the 47 that invalidate, 24 are THO/admin
  screens and 10 are moderator screens. The user-facing gaps are small: user profile and relations,
  boardgames, karaoke, keywords, and event feedback. See [Coverage](#coverage).
- **`<Struct>Helpers.getCacheKeys()` goes away entirely.** It does two jobs. The key definitions
  move to `src/Queries/<Domain>/<Domain>CacheKeys.ts`, which reducers, queries and any remaining
  invalidation all import. The "everything to invalidate when X changes" lists are replaced by
  reducers, or, where invalidation is allowed, by a key-list function in the same `CacheKeys.ts`
  file. All 34 helper objects are removed. See [Decisions](#decisions).

## Relation to issue #288

#288 is where the pattern started: pages bogged down in "loading" after a mutation, with the forum
post refetch as the example. Two decisions recorded there still hold and this document assumes them.

- **No second store.** #288 first proposed Redux and dropped it. The query cache is the only shared
  state. The Bluesky shadow layer described under [Comparison](#comparison) would be a second store
  in all but name, which is one more reason not to adopt it.
- **Reducer actions over refetching.** The forum example from #288 is now `appendPost`.

#288's last status (March 2026) says reducers exist for Forums, Fez and User Profile. That is no
longer the full picture:

- Five more exist: Events, Performer, Photostream, Quartermaster, Community Support.
- "User Profile" is overstated. `useUserCacheReducer` covers the favorite, mute and block **lists**,
  roles and access levels. Nothing patches a cached profile, so every action taken from a profile
  screen still invalidates. This is the first gap under [Coverage](#coverage).

#288 can close when Phases 0 to 3 of the [work plan](#work-plan) are done. What then remains on invalidation is the list in
rule 7.1, which is by design. #674 can close when this document is accepted and Phase 0 is done.

## Current state

### Mechanics

- Query keys are `[endpoint, queryParams, sessionID, serverUrl, userID]`. Reducers match on the
  `[endpoint]` prefix and read filters from `queryKey[1]`.
- There is one `QueryClient` per session, persisted to disk. Restoring it invalidates every query
  (`SwiftarrQueryClientProvider`). Invalidating does not remove anything: the cached data stays and
  is shown, each query is marked stale, mounted queries refetch in the background, and the rest
  refetch when next mounted. So a stale optimistic write that was persisted heals on next start.
- Queries are stale after 60 seconds. Mutations never retry (`retry: 0`, see #533).
- `onlineManager` is not wired to network state, so mutations never pause offline. They fail and
  roll back.

### Reducers

| Reducer | Lines | Pure logic split out | Unit tests | Cancels | Invalidation action |
| --- | --- | --- | --- | --- | --- |
| `useFezCacheReducer` | 918 | No | No | favorite, mute | `invalidateFez` |
| `useForumCacheReducer` | 1,110 | No | No | favorite, mute, pin, post pin, bookmark | `invalidateForum` |
| `useEventCacheReducer` | 302 | Photographer rules only | Photographer rules only | favorite | None |
| `usePerformerCacheReducer` | 232 | No | No | None | None |
| `useUserCacheReducer` | 139 | Access and role rules | Yes | None | None |
| `usePhotostreamCacheReducer` | 116 | No | No | All actions | None |
| `useCommunitySupportCacheReducer` | 158 | Yes | Yes | All actions | None |
| `useQuartermasterCacheReducer` | 81 | Yes | Yes | All actions | None |

The last two are the newest and the shortest. Their rules live in
`src/Libraries/<Domain>/<Domain>CacheReduction.ts` as functions of `(oldData, params, entity)`, and
the hook only finds queries and calls them. That is the shape to copy.

### Where the reducer is called

- **In the mutation hook** (`onMutate` / `onSuccess` / `onError` in `src/Queries`): Fez favorite and
  mute, Forum thread favorite, mute and pin, user roles, user access levels, schedule apply.
- **At the call site** (callbacks passed to `mutate()`, or after `await mutateAsync()`): everything
  else, in about 50 components, screens and hooks.

## Comparison

### TanStack Query practice

| Practice | Tricordarr | Verdict |
| --- | --- | --- |
| Cancel in-flight queries before an optimistic write | Yes, inside the reducer action | Good, apart from F1 |
| Immutable updates through `setQueryData` | Yes | Good |
| Roll back on error | Inverse action, then invalidate | Good. Safer than restoring a snapshot, which overwrites anything written in between |
| Invalidate in `onSettled` | No. Error path only | Deliberate. Costs correctness when a reducer rule is wrong, which is why the rules need tests |
| Cache logic in the mutation hook, not the component | Partly | Gap. See F2 |
| Hierarchical keys from a key factory | URL string as the first key element, three conventions for defining it | Gap. See F5 |
| Write the mutation response to the cache | Yes | Good |
| Prefer invalidation for filtered or sorted lists | No. Membership and sort are re-implemented locally | Deliberate, and the main cost of the pattern |
| Mutations do not retry | Yes | Good |

The usual advice is to invalidate lists because "which filtered list does this belong in, and where"
is server knowledge that is easy to get wrong on the client. Tricordarr rejects that advice on
purpose, because a list refetch over the ship network is the cost being avoided. The consequence is
that every reducer is a second implementation of Swiftarr's filter and sort rules. That is acceptable
only when those rules are isolated and tested.

### Bluesky

Bluesky does not write toggles into the query cache at all.

- Likes, follows, mutes and similar go into a **shadow** overlay (`src/state/cache/post-shadow.ts`,
  `profile-shadow.ts`): a `WeakMap` keyed on the entity object plus an event emitter, merged over the
  server data at render time by `usePostShadow`. Lists are never re-filtered or re-sorted locally.
- Creates and deletes mostly invalidate. The repo has 138 `invalidateQueries` calls against 150
  `setQueryData` calls.
- Rapid toggles are serialized by `useToggleMutationQueue` instead of disabling the control.

A shadow layer is less code and cannot corrupt a list, but it cannot move a row into a Favorites
list or bump a chat to the top. Tricordarr needs both, and has a far slower network, so the reducer
approach is the better fit. Nothing needs to be borrowed. Disabling the control while a mutation is
in flight already covers what the toggle queue is for.

## Findings

Ordered by priority. F1 and F2 are behavior; the rest are drift and duplication.

### F1. `cancelQueries` can cancel another screen's first load

`docs/Cache and State.md` ("`cancelQueries` only where there is data") says every cancel must carry
`predicate: query => query.state.data !== undefined`. None of the 23 `cancelQueries` calls in the
eight reducers does, and `git log -S` shows the predicate has never been in `src`.

Checked against the installed `query-core` with a script: cancelling a query during its first fetch
leaves it at `status: 'pending'`, `fetchStatus: 'idle'` with no data, and nothing refetches it. With
the predicate, the fetch completes normally.

How to hit it: open a screen that mounts more than one list under the same prefix (the LFG tabs, the
Seamail list with a second filter loading) and favorite or mute a row before the other list has
finished its first load. That list stays empty until pull-to-refresh.

Fix: add one helper to `src/Libraries/CacheReduction.ts` and use it everywhere.

```ts
/** Cancel in-flight refetches under `queryKey`, leaving first loads alone. */
export const cancelQueriesWithData = (queryClient: QueryClient, queryKey: QueryKey) =>
  void queryClient.cancelQueries({queryKey, predicate: query => query.state.data !== undefined});
```

### F2. Event favorite rollback lives at the call site

`EventCard` and `EventScreen` call `updateFavorite` before `mutate()` and roll back in a per-call
`onError`. This is the exact case `docs/Cache and State.md` describes for Fez and Forum:
`updateFavorite` removes the event from `dayplanner` caches, so on any list where the row disappears
the card unmounts and TanStack drops its callbacks. The rollback, the notification refresh and
`setRefreshing(false)` never run. Not reproduced at runtime; it follows from the code and from the
documented TanStack behavior.

The same rollback also skips step 4 of the documented pattern (invalidate after rolling back), and
`updateFavorite` re-primes the detail cache from the `EventData` captured at tap time.

Fix: move apply and rollback into `useEventFavoriteMutation` (`onMutate` / `onError`), as
`useFezFavoriteMutation` does. The same applies to post pin and post bookmark
(`ForumPostActionsPinItem`, `ForumPostActionsFavoriteItem`) and the photographer toggles.

### F3. `docs/Cache and State.md` no longer matches the code

- It lists six reducers and says "four of the six" contain no invalidation. There are eight.
- It says both `invalidateFez` and `invalidateForum` skip queries with no `queryFn`. Only
  `invalidateFez` does. The code is right: `invalidateForum` uses the default `refetchType: 'active'`,
  and an active query always has a `queryFn`. Only `refetchType: 'all'` needs the guard.
- F1: it describes a cancel guard as existing practice.
- It does not mention the pure-function split or its tests, which is now the best-practice shape.

### F4. Paginator handling is inconsistent

`getNextPageParam` computes the next `start` from the server's `paginator`. The doc requires an
insert to either adjust `total` or say in a comment that it does not.

- `adjustPaginatorTotal` exists twice, in `QuartermasterCacheReduction.ts` and
  `CommunitySupportCacheReduction.ts`. It belongs in `CacheReduction.ts`.
- Forum `createThread` and `deletePost` adjust totals.
- Fez inserts (`createFez`, `updateMembership`, `updateFavorite`), `prependImage` and
  `upsertPerformer` neither adjust nor comment.

Adjusting `total` alone does not stop the next page from returning a row the client already holds,
because every later row has shifted by one. The lists already de-duplicate on insert; the spec below
asks for the same on read.

### F5. Three conventions for query keys

1. `<Struct>Helpers.getCacheKeys()` in `src/Helpers/Structs` (34 helper objects).
2. `src/Queries/<Domain>/<Domain>CacheKeys.ts` constants and builders (Quartermaster, Community
   Support, Hunts).
3. String literals inside the reducers (`'/fez/joined'`, `'/forum/favorites'`, `'/events'`), and in
   four files outside them, against the "never hardcode query keys" rule:
   `SeamailSelectionHeaderButtons.tsx`, `AlertKeywordsSettingsScreen.tsx`, `ScheduleMutations.ts`,
   `useFezData.ts`.

Related: several reducers find caches with `startsWith('/performer/')` or a regex over
`queryKey[0]`, then decide what they found by sniffing the data's shape (`oldData?.events`,
`oldData?.header`). Exact key builders remove the need.

Decided: convention 2. See [Decisions](#decisions).

### F6. Smaller items

- `UserProfileScreenActionsMenu`: the Block and Mute items are not `disabled` while their mutation is
  pending, against the in-flight rule.
- `SeamailSelectionHeaderButtons.markAsRead` marks chats read by refetching each `/fez/:id` (relying
  on the GET side effect) with a hardcoded key. `useFezMarkReadMutation` exists and the swipeable
  uses it.
- `MuteKeywordsSettingsScreen` keeps the keyword list in `useState`, a local copy of server data.
- `ForumPostActionsReactionItem` refetches after a reaction, marked `@TODO this is a hack`.
- `usePublicMutation` is unused.

### F7. Properties of `setQueryData` to know about

Not defects, but they explain behavior that otherwise looks odd. Both confirmed with a script.

- A reducer write sets `dataUpdatedAt` to now and clears `isInvalidated`. A query that was marked
  stale while unmounted, then patched by a reducer, looks freshly fetched for the next 60 seconds.
- A background refetch cancelled by a reducer is not restarted.

Screens that must show server truth on mount already set `refetchOnMount: 'always'` (fez detail and
lists, forum threads). Keep that rule for any list where being a minute stale matters.

## Specification

Rules for a cache reducer. Most of this restates current practice. Rule 2.2, rule 4.3, section 5,
rule 7.1 and section 8 are new.

### 1. Shape

1. One reducer per entity family at `src/Hooks/<Domain>/use<Domain>CacheReducer.ts`. It is a hook
   that returns named actions. It holds no state.
2. Actions are synchronous, wrapped in `useCallback`, never mutate their input, and return the same
   reference when nothing changes.
3. Actions are named for what the user did (`updateFavorite`, `appendPost`), not for the endpoint.
4. Actions are idempotent. Applying the same create twice (mutation response and socket event) leaves
   one row.

### 2. Rules are pure functions

1. Anything that decides membership, position or counts is a pure function in
   `src/Libraries/<Domain>/<Domain>CacheReduction.ts` with the signature
   `(oldData, params, entity) => newData`.
2. Each has unit tests in `__tests__/unit/Test<Domain>CacheReduction.ts`. A new reducer is not done
   without them. Fez and Forum get them when next touched, starting with the filter predicates
   (`listParamsIncludeFez`, `listParamsAreFavoritesOnly`) and the sort comparators.
3. The hook only finds queries, calls the pure function and writes the result.

### 3. Which caches a write touches

1. Judge each cached query on its own `queryKey[1]`. Never insert through `setQueriesData` over a
   bare prefix.
2. A filter param (`favorite`, `onlynew`, `dayplanner`, `hasPhotographer`, `category`, `search`)
   defines membership. Clearing the flag removes the row; an insert checks the flag first.
3. Removals apply to every cache under the prefix.
4. Search-scoped caches are never inserted into. Update in place or remove only.
5. Insert at the position the server would use. When the client lacks the sort key (for example
   `createdAt` on `FezData`), prepend and say so in a comment.

### 4. Pagination

1. The page helpers in `CacheReduction.ts` are the only code that walks pages.
2. An insert or removal in a list paginated for the current user adjusts `paginator.total` with the
   shared `adjustPaginatorTotal`.
3. Inserts check `findInPages` first. Lists built from pages de-duplicate by ID when flattening, so
   a shifted next page cannot produce a duplicate key.

### 5. Where the reducer is called

1. The mutation hook in `src/Queries` owns its cache effect. Components call `mutate()` and nothing
   else.
   - Optimistic: `onMutate` applies, `onError` applies the inverse and calls the domain's
     `invalidate<Domain>` action.
   - From the response: `onSuccess` applies.
2. Per-call `mutate(vars, {onSuccess})` callbacks are for the component's own concerns only: close
   the menu, navigate, show a snackbar.
3. When the reducer needs data the mutation variables do not carry (the full `EventData`, a
   `categoryID`), add it to the variables.
4. Cancel through `cancelQueriesWithData` only. Cancel before writing, never `await` it.

### 6. Optimistic or not

| Case | When to write | Rollback |
| --- | --- | --- |
| Toggle whose new value is known at tap time | `onMutate` | Inverse action, then invalidate |
| One-way action with no inverse (mark read) | `onMutate` | None. Say so in the docstring |
| Create or edit that returns the entity | `onSuccess`, from the response | Not needed |
| Confirmed destructive action (delete, cancel, leave) | `onSuccess` | Not needed |
| Result only the server knows (LFG join or waitlist, hunt call-in) | `onSuccess` from the response, or invalidate if the response is not enough | Not needed |

### 7. Invalidation

1. Allowed on a success path only for the cases in this list. Each use carries a comment naming
   which one.
   - **Server-generated payloads**: moderation views (`/mod/*`), the moderation log, admin diffs and
     logs. The client cannot construct them.
   - **Server-derived aggregates**: `/notification/global`. Patch a count locally when the action
     determines it, as Community Support does for `openReportCount`. Invalidate when it does not,
     for example the next-event state after favoriting an event.
   - **Outcome unknown**: a lost response after a write that may have landed
     (`useHuntPuzzleCallInMutation`).
   - **Admin screens**: everything under `src/Queries/Admin`. These are exempt from the pattern.
2. Everywhere else, invalidation is for rollback and desync, through one named action per reducer.
3. `refetchType: 'all'` needs the `queryFn` predicate. The default does not.
4. Never invalidate `/fez/:id` with `refetchType: 'all'`. The GET marks the chat read.

### 8. Keys

1. Each domain defines its endpoints and key builders once, in
   `src/Queries/<Domain>/<Domain>CacheKeys.ts`. Queries, mutations and the reducer all import them.
2. No endpoint string literal appears in a reducer, component or screen.
3. Where invalidation is allowed (rule 7.1, rollback, desync), the list of keys to invalidate is a
   function in the same file, as `getQuartermasterCacheKeys` is today. Moderation and admin key
   lists live in their own domain's file (`ModerationCacheKeys.ts`, `AdminCacheKeys.ts`) and build on
   the public domains' builders.
4. `<Struct>Helpers.getCacheKeys()` in `src/Helpers/Structs` is retired. `src/Helpers` keeps struct
   and enum logic only.

## Coverage

Counts are mutation hooks exported from `src/Queries`.

### Covered by a reducer (47)

| Domain | Mutations | What still invalidates or refetches |
| --- | --- | --- |
| Fez (Seamail, LFG, Private Event) | Create, update, cancel, delete, membership, participants, post, mark read, favorite, mute | Socket events call `invalidateFez` (has a `TODO` to derive from the payload). Batch mark-read refetches (F6) |
| Forum | Thread create, rename, mark read, favorite, mute, pin. Post create, edit, delete, pin, bookmark | Post reactions refetch (F6). The batch selection buttons call `invalidateForum` |
| Events | Favorite, photographing, needs photographer, schedule apply (deletes and minor edits) | `/notification/global` after favorite. Schedule apply invalidates `/events` for created or moved events |
| Performer | Upsert, delete, delete for event, link, unlink | Nothing |
| Photostream | Upload, moderator delete | Moderation views only |
| Quartermaster | Create, update, delete | Moderation view only |
| Community Support | Create, status, discussion | Nothing |
| User relations (list and search screens) | Favorite, mute, block | See the first gap below |
| Roles and access levels | Add and remove role, shutternaut, promote, demote, set access level | Moderation log |

### No reducer: user-facing (13)

These are the work. Listed in suggested order. The three user relation hooks are counted under
"covered" above, because their list screens use the reducer; their profile call sites do not.

| Area | Mutations and call sites | Invalidates today | What to build |
| --- | --- | --- | --- |
| User relations from a profile | `useUserFavoriteMutation`, `useUserMuteMutation`, `useUserBlockMutation` in `HeaderProfileFavoriteButton`, `UserProfileScreenActionsMenu`, `FezChatDetailsScreenActionsMenu`, `FezParticipantFavoriteAllItem` | `/user/profile`, `/users/:id/profile`, `/users/find/:name` and all three relation lists | Move the existing `useUserCacheReducer` relation actions into the three mutation hooks and add a profile patch (`isFavorite`). Optimistic for favorite; block and mute are confirmed, so on success |
| User profile | `useUserProfileMutation` (`UserProfileEditScreen`), `useUserNoteCreateMutation` / `useUserNoteDeleteMutation` (`UserPrivateNoteScreen`), `useUserAvatarMutation` / `useUserImageDeleteMutation` (`UserProfileAvatar`), `useUserUsernameMutation` (`ChangeUsernameScreen`) | The profile keys above | `useUserCacheReducer` actions `updateProfile`, `updateNote`, `updateHeader`. Patch the profile and whoami caches only. Headers embedded in posts and chats heal on their next refetch |
| Boardgames | `useBoardgameFavoriteMutation` in `BoardgameScreen`, `BoardgameListItemSwipeable` | `/boardgames` (paginated, with a `favorite` filter), the game and its expansions | New `useBoardgameCacheReducer.updateFavorite`. Optimistic. `?favorite=true` is a membership cache |
| Karaoke | `useKaraokeFavoriteMutation`, `useKaraokeLogPerformanceMutation` | `/karaoke`, `/karaoke/latest`, the song | New `useKaraokeCacheReducer` with `updateFavorite` (optimistic) and `logPerformance` (on success) |
| Keywords | `useUserKeywordMutation` in `AlertKeywordsSettingsScreen`, `MuteKeywordsSettingsScreen` | `/user/alertwords` by literal key, `/notification/global`. The mute screen uses local state | Write the returned keyword list to the keyword query. Drop the local state |
| Event feedback | `useEventFeedbackCreateMutation` | The feedback event list, the event's feedback, admin report and stats | Write the response to the event's feedback cache and update the list row. Leave the admin keys to rule 7.1 |
| Forum post reactions | `useForumPostReactionMutation` in `ForumPostActionsReactionItem` | Refetches the post detail | `useForumCacheReducer.updatePostReaction` on the post detail cache. Optimistic |
| Hunt call-in | `useHuntPuzzleCallInMutation` | The puzzle and the hunt, in `onSettled` | Nothing. Stays on invalidation under rule 7.1 (outcome unknown) |

### No reducer: moderator (10)

All go through `useModerationContentActions` or call `invalidateQueryKeys` directly: set state,
handle reports, close reports, forum set category, micro karaoke approve and snippet delete, private
event member remove, temp quarantine, fez post delete and forum thread delete. The moderator paths
of fez delete and username change use the same hooks as the user paths and invalidate as well.

The `/mod/*` views, `/mod/reports` and the moderation log fall under rule 7.1 and stay. The problem
is that the same key lists also invalidate **public** caches: all four fez lists
(`FezModerationDataHelpers`), `/forum/categories` and the category thread list
(`ForumModerationDataHelpers`), and `/fez/:id`.

What to build:

- Use the public-side actions that already exist: `deleteFez`, `deletePost`, `updateFezVisibility`,
  `updateThreadVisibility`, `updateMembership`. Some screens already do (`ModerateForumPostScreen`,
  `ModeratePhotostreamScreen`).
- Add `deleteThread` and `moveThread` to `useForumCacheReducer`, and a fez post removal to
  `useFezCacheReducer`.
- Then trim the moderation key lists to moderation keys only, as
  `PhotostreamModerationDataHelpers` already is, and move them to `ModerationCacheKeys.ts`.

### No reducer: admin (24)

Announcements (3), daily themes (3), hunt admin (4), schedule upload and reload (2), seeds (3),
server settings, time zone reload, bulk user (3), registration code unlock, Discord registration
code, event feedback mark and download (2).

Decided: exempt. These stay on invalidation under rule 7.1. The only work is moving their key lists
from `AdminControllerStructsHelpers.ts` to `AdminCacheKeys.ts` in Phase 4.

### No cache write needed (13)

Login, logout, account recovery (2), user create, password change, phone call answer and decline,
content report, boardgame recommend, and the ICS, vCard and photographer report downloads.

### Read side

`NotificationDataListener` and `AppEventHandler` answer fez socket events with `invalidateFez`, which
refetches all four fez lists with `refetchType: 'all'`. This was not measured, but on a busy chat day it is
likely a larger source of list refetches than every mutation gap above. The socket
payload carries only a content ID, so removing it needs either a richer payload from Swiftarr or a
single `/fez/:id` fetch fed to `updateMembership`. Out of scope for #674, but it is where the
network savings are.

## Work plan

Each phase stands alone and can be handed to another agent.

- [x] **Phase 0: harden the pattern.** No new coverage.
  - [x] Add `cancelQueriesWithData` and `adjustPaginatorTotal` to `CacheReduction.ts`; replace all 23
        `cancelQueries` calls and both local copies (F1, F4).
  - [x] Move apply and rollback into the hook for event favorite, post pin, post bookmark and the
        photographer toggles (F2).
  - [x] Fix the F6 items.
  - [x] Update `docs/Cache and State.md` and `Agents.md` from the Specification section (F3). In
        `Agents.md` this includes replacing "Invalidate via `getCacheKeys()`" with the
        `CacheKeys.ts` rule.
- [x] **Phase 1: users.** Relations from a profile, then profile, note, avatar and username.
- [x] **Phase 2: boardgames, karaoke, keywords, event feedback.** Also patch `/notification/global`
      counts locally wherever a converted action determines them.
- [x] **Phase 3: moderation.** Public-side actions, then trim the moderation key lists.
- [x] **Phase 4: keys.** Create `<Domain>CacheKeys.ts` for every domain, including Moderation and
      Admin; remove string literals; move the remaining key lists out of `src/Helpers/Structs` and
      delete all 34 `getCacheKeys()` helper objects (F5). New work in Phases 1 to 3 uses
      `CacheKeys.ts` from the start, so nothing is moved twice.
- [ ] **Ongoing: tests.** Extract and test Fez and Forum rules whenever either reducer is touched.

Verification for every phase: `npm run typecheck`, `npm run lint`, `npm test`, and for each converted
control a forced-failure pass (server stopped mid-request) to confirm the rollback runs and the
control re-enables.

## Decisions

Made by the maintainer on 2026-12-05.

1. **Key location.** `src/Queries/<Domain>/<Domain>CacheKeys.ts` is the only place keys are defined.
   `<Struct>Helpers.getCacheKeys()` is retired rather than kept for the invalidation cases: both
   return the same data, and one location means nothing moves if a domain later switches between a
   reducer and invalidation.
2. **Admin screens.** Exempt.
3. **`/notification/global`.** Patch counts locally where the action determines them. Invalidation is
   authorized for the rest.
