# Navigation groundwork: A + B + C

Status: uncommitted in the `route-params-hook` worktree. This is the full report for the three router-agnostic
pieces, written down because the first copy was cut off.

- **A**: golden link table (`specs/LinkTable.json`, `__tests__/unit/TestLinkTable.ts`) and the setup linking filter
  (commit `97bf2c31` on `cohoe/link-golden-table`). Its hold-and-replay of links that arrive during setup was later
  removed: those links are dropped (user decision, 2026-12-14).
- **B**: navigate by path (`AppPaths`, `openPath`, `useOpenPath`, `planPath`), from the `navigate-by-path` worktree.
- **C**: one hook for route params (`useRouteParams`), route-param schemas, and a web-view fallback for bad IDs.

Checks on the combined tree: `npm run typecheck` and `npm run lint` clean, all 93 unit suites (2112 tests) pass.

## 1. Merge conflicts and how they were resolved

**B onto C.** B's patch was applied with `git apply --reject` (a cherry-pick refuses on a dirty tree). Six hunks failed,
all in screens C also edited: `FezChatScreen`, `ForumThreadCreateScreen`, `ForumThreadPostScreen`, `LfgScreen`,
`LfgSearchScreen` and `tests/PreRegistrationFezScreens.test.tsx`. In each, C's `useRouteParamsValue` reads stayed and
B's `openPath(AppPaths…)` navigation was added. The test now mocks `useOpenPath` where it mocked
`#src/Libraries/Navigation`.

**A onto B+C.** A's patch applied cleanly as a patch. The two conflicts the coordinator named were resolved as follows.

1. The table's in-app "tap" column encoded the old `pushableRoutes` decision. It now comes from `planPath`
   (see section 4).
2. A's setup-held link and the account/server pending link shared one module-level slot in `AccountLink.ts`. This
   was resolved by removing the setup hold: links that arrive during first-run setup are dropped, not held (user
   decision, 2026-12-14), so only the session-switch slot remains.

**One fix to B's `planPath`.** A destination root with params (Quartermaster's `?category=` filter) was treated as a
plain tab switch, which would have dropped the filter. It now falls through to the linking config like a main tab root
with params does. Those rows stay `linking`.

## 2. Unified schema layout

All route-param schemas live in `src/Navigation/RouteParams/` (`CommonRouteParams.ts`, `ForumRouteParams.ts`,
`LfgRouteParams.ts`). `src/Structs/RouteQueryStructs.ts` is deleted; `src/Structs` stays for Swiftarr types.

Each screen has up to two schemas:

- `<Name>QuerySchema`: the params that are not part of the path (`/forum/<id>?initialReadCount=3`).
  `AppPaths` takes its type and `Linking.ts` reads it back with `queryParse(schema, ...keys)`.
- `<Name>ParamsSchema`: all of the screen's params. Its `ParamList` entry is `z.infer` of it, and the screen reads it
  through `useRouteParams`. It extends the query schema with path params. (It also carried `scrollToTopIntent` until
  scroll-to-top became an event; see `docs/Navigation.md`, "Scroll-to-top".)

Shared pieces in `CommonRouteParams.ts`: `UUID_PATTERN`, `uuidParam`, `numericIDParam`, `ElevationParams`,
`ModerateIntentParams`, and `APP_ONLY_PARAM_NAMES`.

These are not Swiftarr wire schemas and never transform a value. Path-param ID format (UUID, numeric post ID) is part
of the schema, which is what lets `RouteParamsScreen` show the web view for `/forum/notauuid` after cutover.

## 3. Elevation stripping

`asPrivilegedUser` and `intent` (for example `intent=moderate`) may travel as query params for in-app navigation only.

- `stripAppOnlyParams(url)` in `src/Libraries/InAppLink.ts` removes those keys from a link or path (case-sensitive
  match on the percent-decoded key, repeated keys removed too, other params and the fragment kept). The key list is
  `APP_ONLY_PARAM_NAMES`, derived from the schemas, so it cannot drift.
- `externalLinkPath(url)` = `stripAppOnlyParams(stripLinkAccount(url))`. `NavigationProvider`'s `getStateFromPath`
  uses it, which covers system deep links, universal links and tapped notifications.
- `LinkingProvider.openAppUrl` strips links tapped in content or the notification log, since a user can write those.
- Paths built by `AppPaths` and opened by `openPath` / `useOpenPath` resolve through `resolveInAppLink` and are not
  stripped, so elevation works for the app's own navigation.
- Tests (`__tests__/unit/TestInAppLink.ts`): stripping cases (encoded and repeated keys, fragments, similarly named
  params), external links to a thread, the mentions list, an LFG edit and a seamail opening without elevation, in-app
  paths keeping them, and the account marker still being removed.
- Device: `forumpost/mentions?asPrivilegedUser=CommunitySupport` as an external link opened with "sam" selected;
  tapping the CommunitySupport segment in the app elevated.

## 4. Link table changes (`specs/LinkTable.json`)

The tap column now comes from `planPath(path)` with no current stack known, instead of `resolved.pushable`. New values:
`destination`, `tab`, `none`, beside `push` and `linking`.

39 rows changed (five `/fez` rows that had changed are deleted, see below):

| Old → new | Rows |
| --- | --- |
| `linking` → `tab` (7) | `tricordarr://home`, `seamail`, `lfg`, `events`, `forums`, `forums/`, `seamail?account=acct-1` |
| `linking` → `destination` (30) | `help`, `admin`, `admin/regcodes`, `admin/hunts`, `shutternauts`, `faq`, `users`, `codeOfConduct`, `dailyThemes`, `photostream`, `microkaraoke`, `karaoke`, `performers`, `performer/shadow/self`, `quartermaster`, `quartermaster/need`, `quartermaster/owned`, `quartermaster/about`, `time`, `boardgames`, `hunts`, `profile`, `favorites`, `eventfeedback`, `communitysupport`, `moderator`, `directory`, `admin/dailythemes`, `quartermaster?mine=banana`, `quartermaster?category=bogus` |
| `linking` → `none` (2) | `tricordarr://`, `https://twitarr.com/` |

Rows with a real query on a destination root (`quartermaster?mine=true`, `?category=need` and so on) stay `linking`.
The two rows with an undecodable filter (`mine=banana`, `category=bogus`) are `destination` because the bad value is
dropped and no params remain.

**`/fez` rows removed.** Swiftarr's site has had no `/fez` routes since 2024 (swiftarr `435d448a2`, #254; the site's
LFG routes are only under `lfg`, `SiteChatController.swift`), and `fez` is only the API path. So the legacy
`/fez` to `/lfg` rewrite is deleted (`rewriteFezPath`, its use in `resolveInAppLink` and `LinkingProvider.openAppUrl`,
its unit tests), and the five `/fez` rows (`tricordarr://fez`, `fez/<id>`, `fez/<id>/chat`, `fez/joined`,
`https://twitarr.com/fez/<id>`) are gone from `specs/LinkTable.json`. A stray `/fez` link falls through to the web view
like any unknown path. With them gone there is no `inApp` override left in the table or its test.

The coverage checks (every route in `allRoutes` and every screen in the linking config has a row) are unchanged.
`TestLinkTable` passes.

## 5. Commit split plan

Recommendation: two PRs, A first.

1. **A plus the slot fix** (as landed, the setup hold was then removed, so the slot fix went with it). A is small and independent, and the slot separation fixes a bug in A's own logic, so it
   belongs there. Files: `AccountLink.ts`, `AccountLinkHandler.tsx`, `UrlParser.ts`, `TestPushAccounts.ts`,
   `TestUrlParser.ts`, `TestLinkTable.ts` and `LinkTable.json` **as they were in `97bf2c31`** (old tap semantics), and
   A's `docs/Navigation.md` section.
2. **B + C.** About 100 files that are coupled: they share the schemas, and C's gate and hook edits sit in the same
   Forum and LFG screens B changed. This commit also carries the `planPath`-based `TestLinkTable` / `LinkTable.json`
   changes from section 4 and deletes `RouteQueryStructs.ts`.

What it takes: one session once commits are approved. Stage commit 1 from `git show 97bf2c31:<path>` for the table
files plus the slot-fix hunks, commit, then stage everything else and commit. A is already a commit on
`cohoe/link-golden-table`, so the alternative is to cherry-pick it onto the branch, amend the slot fix in, and apply
the table changes in the B+C commit. One combined PR is possible but harder to review (the OOBE link behavior change
would be buried among about 100 navigation files).

## 6. Decisions for the user

**Seamail alias (decided).** `/moderator/seamail` and `/communitysupport/seamail` open the seamail list as that
account, through the path segment `:asPrivilegedUser(moderator|communitysupport)`. Decision: keep as is, for both
in-app and external links. The server checks the role on every request, so the segment only selects an identity the
account already has.

**`/fez` links (decided).** Delete the legacy rewrite entirely instead of extending it to external links; see the
`/fez` rows removed paragraph in section 4. No `/fez` route exists on the site, so there is nothing to translate.

## 7. Path-less screens and proposed paths

**Done in the route table work** (`docs/Navigation.md`, "The route table"): every screen below has the path proposed here, except where the table made a better choice (listed next). Every new path has rows in `specs/LinkTable.json`. What follows is the original proposal, kept for the reasoning. Where the Swiftarr web UI has a route
(Site controllers in `swiftarr/Sources/swiftarr/Site`), the proposal matches it.

**Forum**

- `ForumPostHashtagScreen`: `forumpost/hashtag/:hashtag` (web: `forumpost/search?hashtag=`)
- `ForumPostAlertwordScreen`: `forumpost/alertword/:alertWord`
- `ForumPostPinnedScreen`: `forum/:forumID/pinned`
- `ForumThreadUserScreen`: `forum/user/:userID` (web: `forum/owned` is the user's own)
- `ForumPostUserScreen`: `forumpost/user/:userID` (web: `forumpost/search?creatorid=`)
- Help: `ForumHelpScreen` → `forums/help`, `ForumCategoriesHelpScreen` → `forums/categories/help`,
  `ForumCategoryHelpScreen` → `forums/category/help`, `ForumThreadHelpScreen` → `forum/help`,
  `ForumThreadCreateHelpScreen` → `forum/create/help`, `ForumThreadSearchHelpScreen` → `forum/search/help`,
  `ForumPostSearchHelpScreen` → `forumpost/search/help`, `ForumPostMentionHelpScreen` → `forumpost/mentions/help`,
  `KeywordsHelpScreen` → `keywords/help`
- `ForumSettingsScreen`: `settings/forum`

**LFG and Fez**

- `LfgAddParticipantScreen`: `lfg/:fezID/addparticipant`
- `LfgSearchScreen`: `lfg/search/:endpoint?`
- `LfgSettingsScreen`: `settings/lfg`
- `FezChatDetailsScreen`: `lfg/:fezID/chat/details`, one screen for every chat type. It cannot take the web UI's
  per-type route, because the screen is shared by seamail, LFG and private-event chats.
- `SeamailAddParticipantScreen`: `seamail/:fezID/addparticipant`
- Help: `LfgHelpScreen` already has `lfg/faq`; `LfgListHelpScreen` → `lfg/list/help`, `LfgCreateHelpScreen` →
  `lfg/create/help`, `LfgParticipationHelpScreen` → `lfg/members/help`, `FezChatHelpScreen` → `chat/help`,
  `FezChatDetailsHelpScreen` → `chat/details/help`, `SeamailHelpScreen` → `seamail/help`, `SeamailListHelpScreen` →
  `seamail/list/help`, `SeamailSearchHelpScreen` → `seamail/search/help`, `SeamailCreateHelpScreen` →
  `seamail/create/help`

**Users and profiles**

- `SearchUsersScreen`: `directory/search/:mode`
- `UserPrivateNoteScreen`: `profile/note/:userID` (web: `profile/note/:userID`)
- Blocks, mutes, favorites lists: `blocks` and `favorites` exist on the web; the app's `mutes` → `users/mutes`
- `PhotostreamUserScreen`: `photostream/user/:userID`; `PhotostreamEventScreen`: `photostream/event/:eventID`
- Help: `UserProfileHelpScreen` → `profile/help`, `UserProfileSelfHelpScreen` → `profile/self/help`,
  `UserProfilesHelpScreen` → `profiles/help`, `UserDirectoryHelpScreen` → `directory/help`

**Boardgames, events, performers**

- `BoardgameScreen`: `boardgames/:boardgameID`
- `BoardgameSearchScreen`: `boardgames/search`
- `EventSearchScreen`: `events/search`; `EventLocationScreen`: `events/location/:name`
- `EventPerformersManageScreen`: `admin/performer/event/:eventID` (web); `EventAddPerformerScreen`:
  `performer/shadow/addtoevent/:eventID` (web)
- `PerformerSearchScreen`: `performers/search`; `PerformerCreateScreen`: `admin/performer/add` (web);
  `PerformerEditScreen`: `performer/:id/edit`

**Admin** (each already has a web path under `admin/`)

`AdminAnnouncementsScreen` → `admin/announcements`, `AdminAnnouncementEditScreen` → `admin/announcement/:id/edit`,
`AdminDailyThemeEditScreen` → `admin/dailytheme/:id/edit`, `AdminDailyThemeScheduleScreen` → `admin/dailythemes/schedule`,
`AdminServerSettingsScreen` → `admin/serversettings`, `AdminTimeZonesScreen` → `admin/timezonechanges`,
`AdminScheduleScreen` → `admin/schedule`, `AdminScheduleVerifyScreen` → `admin/scheduleverify`,
`AdminScheduleLogScreen` → `admin/schedulelogview/:id`, `AdminBulkUserScreen` → `admin/bulkuser`,
`AdminRollupScreen` → `admin/rollup`, `AdminAuditLogScreen` → `admin/auditlog`, `AdminDiscordRegCodeScreen` → `admin/regcodes/discord/assign`,
`AdminUserRolesScreen` → `admin/userroles/:role?`, `AdminKaraokeScreen` → `admin/karaoke`,
`AdminBoardgamesScreen` → `admin/boardgames`, `HuntEditScreen` → `admin/hunt/:id/edit`,
`HuntPuzzleEditScreen` → `admin/puzzle/:id/edit`. App-only admin pages follow the same pattern:
`AdminFeaturesScreen` → `admin/features`, `AdminAccessLevelsScreen` → `admin/accesslevels`,
`AdminDailyReport*Screen` → `admin/dailyreports[/…]`, `AdminEventFeedback*Screen` → `admin/eventfeedback[/…]`.

**Settings, help and setup**

- Settings sub-pages: `settings/<name>`, for example `settings/appearance`, `settings/chat`, `settings/today`,
  `settings/drafts`, `settings/logging`, `settings/query`, `settings/notifications`, `settings/about`,
  `settings/cruise`, `settings/time`, `settings/image`, `settings/share`, `settings/accounts`.
- Help screens not listed above: `<domain>/help` (for example `schedule/help`, `photostream/help`, `map/help`,
  `moderator/help`, `karaoke/help`, `performers/help`, `quartermaster/help`).
- Setup flow: `oobe/<step>` (`oobe/location`, `oobe/server`, `oobe/account`, `oobe/session`, `oobe/permissions`,
  `oobe/finish`). Only `oobe` has a path today.
- Developer-only screens (`FormGalleryScreen`, `TodayCardGalleryScreen`, `TestErrorScreen`, `LogViewerScreen`) should
  not get public paths.

Where a proposal is not a web UI route it follows the existing shape: lowercase noun, then ID, then verb or sub-page
(`lfg/:fezID/members`, `seamail/:fezID/edit`).

**Where the route table departed from these proposals.**

- Setup flow steps (`oobe/<step>`) got no path. Every step but the welcome screen needs a `mode`, a server URL or session
  state that a link cannot carry, so a link would drop the user mid-flow with nothing to show.
- `PerformerCreateScreen` (`admin/performer/add`) got no path: its `performerType` is required and the screen has no way
  to ask for it.
- There is no admin list of daily themes. The player-facing `DailyThemesScreen` is the list for everyone, and shows the
  Daily Themes FAB to TwitarrTeam, so the web UI's `admin/dailythemes` stays an alias of it.
- A screen that is both a create and an edit page takes the edit path and an alias for the web UI's create path
  (`admin/announcement/:announcementID/edit`, alias `admin/announcement/create`).
- `QueryDataSettingsScreen` and `CheckpointPreviewSettingScreen` stay path-less: their params are a query hash and an
  object. Developer tools stay path-less as proposed.
- The Admin pages are `child` entries of the Admin (or Registration Codes, Hunt Manage) destination, so a link opens
  the destination's tab with its root beneath. Help screens are `shared` in the tab of their domain (Help for Forums
  opens the Forums tab).
