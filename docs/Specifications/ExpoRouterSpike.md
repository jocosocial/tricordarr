# Expo Router feasibility spike

**Status:** Spike complete (2026-12-13). Throwaway code on branch `cohoe/expo-router-spike`. Not a migration plan.
No migration is scheduled.

**Since the spike** (read the findings below with these in mind):

- Object route params are gone (#753). Every route param is now a primitive that fits in a URL, so the "params are
  strings" prerequisite in Q7 is met. Numbers and booleans still need parsing when read from a URL; Swiftarr query DTOs
  and `src/Libraries/Network/QueryDecoding.ts` (#756) now do that for query strings.
- In-app links resolve through React Navigation's `getStateFromPath` and the real linking config (#757), not a
  hand-rolled matcher. Q6's point that in-app taps skip `+native-intent` still applies after a migration.
- Drawer destinations changed after the spike: a destination's root lives only in its own tab, phones show a Back
  arrow at a destination root, and tab Back follows `TAB_BACK_BEHAVIOR` (`'history'`). Q4's mechanics still hold;
  its notes on back behavior describe the earlier model. See `Layout.md` section 7.2.
- The phone navigation confusion that prompted a second look at Expo Router was a design issue (duplicate destination
  roots, no Back arrow), not a routing-library one. Expo Router would only have made the duplicate-root mistake
  structurally harder.
- Still unanswered: Android, the native stack and header options, the tablet rail and drawer, notification deep
  links, real screens instead of stubs, and whether the `@react-navigation/*` import rewrite (Q9.1) is mechanical.

**Recommendation: go, with changes.** The file-tree model works for everything the spike tried: shared routes in many
groups, hidden destination tabs with their own history, a fully custom bottom bar, `+native-intent` rewrites, the
OOBE guard, and the existing `index.js` error handlers. Nothing found is a blocker. But three things make it a
bigger migration than "move files": (1) expo-router 58 ships its **own copy of React Navigation**, so every
`@react-navigation/*` import in the app is on the wrong copy unless aliased; (2) shared routes **land in an arbitrary
group** unless the app pins it, and `router.navigate('/tab')` is not tab-focus; (3) `uuidPath` has no equivalent, so
non-UUID URLs stop falling through to the web view. Each has a workable answer, below.

## What was built

Everything is in this branch. Entry: `index.js`. Routes: `app/`. Helpers: `spike/`. Generator: `scripts/spike-generate-routes.js`
(+ `scripts/spike-templates/`), which writes `app/(tabs)` so the group count is a parameter.

| Piece | Real or stub |
|---|---|
| Route tree, groups, anchors, tab bar, guard, `+native-intent`, `[...unmatched]` | Real expo-router, exercised on a device |
| Screens (forum thread, forum search, tab roots, photostream, children) | **Stubs** (`spike/Probe.tsx` prints segments, pathname and params) |
| `ForumThreadScreen`, `ForumCategoriesScreen`, `PhotostreamScreen` | **Not reused.** They need the query client, session, and the app's providers; wiring those would have tested the providers, not the router |
| OOBE / signed-in | A persisted boolean (`spike/SpikeState.tsx`), not the real `SessionProvider` |
| Tab bar | Custom `tabBar` on expo-router `Tabs` (JS bottom tabs), drawing only the 5 main tabs |
| Stacks | `expo-router/js-stack` (JS stack), never the native stack |

The tree: root `Stack` (`Stack.Protected` for `oobe` vs `(tabs)`), `(tabs)` with 5 main groups + 25 hidden destination
groups (every key of `DESTINATION_SCREENS`, plus `photostream` and `profile`) = **30 groups**, shared
`forum/[forumID]` and `forum/search` in all 30, a destination child screen in each destination, `[...unmatched]`.

**How it was run.** iPad mini (A17 Pro), iOS 27.0 simulator, a Debug dev client built from this branch
(`xcodebuild -scheme Development`; `pod install` first), Metro on port 8099 without `CI=1`. **Android was not run**:
it would need its own native rebuild and every behavior tested here is JS-side. Maestro's iOS driver died
("Device became unreachable") part-way through, so after the first screenshot all driving was done through a dev
command channel in `+native-intent` (`tricordarr://__do?cmd=push&href=...`, `__cold`, `__signin`; see
`spike/devCommands.ts`) and read from Metro's `[tabs-state]` / `[probe]` log lines, which print the nested stack of
every mounted tab. That is stronger evidence than a screenshot but means taps on the bar buttons themselves were
never exercised; the bar's press handler was driven through the same `emitter`/`navigateToTab` calls.

## Answers

### 1. Shared route from outside: which group does it land in?

**Answer: an arbitrary one, by default. You can control it, but only deliberately.**

- Cold start, `/forum/<uuid>` with no group: landed in `(admin)`, the **alphabetically first** of the 30 groups. Not the
  anchor `(home)`, not the focused tab. With only 5 groups it would have been `(forums)` (or whichever sorts first).
- Warm link while a tab is focused: stays in the **focused tab's** group (Home → `(home)`, Seamail → `(seamail)`).
  This is the behavior the app has today for in-app pushes.
- Warm link while the root is *not* on a tab (after landing on `[...unmatched]`): back to the first-alphabetical group.
- Control that works: **an explicit group in the href.** `/(forums)/forum/<uuid>` cold-started into `(forums)`;
  `pathname` still reads `/forum/<uuid>` (groups are stripped from the URL, so web URLs are unaffected).
- `unstable_settings = {anchor: '(home)'}` on `(tabs)/_layout.tsx` fixes only the *no-link* initial tab (without it
  the app opened on `(faq)`, a destination). It does **not** steer a shared route.
- Recommended rule, proven: in `+native-intent`, for `initial: true` only, prefix a shared path with the default group
  (`/forum/x` → `/(home)/forum/x`; `app/+native-intent.tsx`). Cold start then landed in `(home)`. Leave warm links
  alone so the focused tab wins.

Evidence: `[tabs-state]` lines, e.g. `{"focused":"(admin)","mounted":["(home):[index]","(admin):[admin/index > forum/[forumID]=8888]"]}`.
Confidence: **high** (cold and warm, repeated).

**Gotcha: the stack beneath.** Without help, a deep link into a shared route created `(admin):[forum/[forumID]]`
with no root under it, so Back has nowhere to go. Fix: a per-group `_layout.tsx` that re-exports the shared stack and
sets `unstable_settings.anchor` to that group's root (`index`, `forums/index`, ...). Result:
`(forums):[forums/index > forum/[forumID]]`. Side effect: the **anchor route also receives the deep link's params**
(`forums/index` got `forumID`), so root screens must ignore params they do not declare. This also means the shared
array-directory `_layout.tsx` cannot carry the anchor (see Q3).

### 2. Shared route from inside: does `router.push('/forum/<uuid>')` stay in the tab?

**Answer: yes, it stays in the current tab's stack.** From Seamail: `seamail/index > forum/[forumID]`; from Forums:
`forums/index > forum/[forumID]`; a second and third push stack normally; `/forum/search` pushed on top of a thread
resolved to the **static** screen. No tab switch happened in any case.

- Plain `/forum/<uuid>` is the right href form for "push onto the current tab". Do not add the group.
- An explicit other group, `router.push('/(home)/forum/<uuid>')` from Seamail, **jumps to that tab** and (because the
  home stack already held a `forum/[forumID]`) *replaced its params* instead of stacking. Use an explicit group only to
  mean "go to that tab".
- `router.navigate('/forum/<uuid>')` from Seamail also stayed in Seamail.

Evidence: `[tabs-state]` after each command. Confidence: **high**.

### 3. Scale: is `(a,b,...)` workable at ~30 groups?

**Answer: yes, with two limits and some generation.**

- **Filename limit.** 30 group names in one directory name is **261 bytes; the filesystem limit is 255**, so
  `mkdir` fails (`ENAMETOOLONG`). The 30 real names had to be split over **2 array directories** (the generator packs
  ≤240 chars each). A real name change (a 31st destination, a longer key) can push a third. This is a workable but
  ugly property; short group keys help.
- **Array and single-group directories merge.** `(home,forums,...)/forum/[forumID].tsx` plus `(forums)/forums/index.tsx`
  plus `(forums)/_layout.tsx` all resolve into one `(forums)` route. Rule found: the array dir may hold shared
  *screens* but, because the anchor is per-group, the `_layout.tsx` must live in each group's own directory as a
  one-line re-export (`export {default} from '#spike/GroupStack'; export const unstable_settings = {anchor: ...}`).
  That is **30 tiny layout files**, generated. If anchors are not needed, one layout in the array dir works.
- **Typed routes.** `experiments.typedRoutes` generated `.expo/types/router.d.ts` in about a second: **34 KB** for 94
  route files, with each shared path as a union over all groups (`${'/(tabs)'}${'/(home)' | '/(forums)' | ...}/forum/search`
  and the short `/forum/search`). It scales linearly with groups × shared routes. I did **not** get tsc to reject an
  invalid href in my check file, so I cannot confirm enforcement (confidence **low** on typed-route *safety*; the file
  generation itself is confirmed). `npx expo start` also rewrote `tsconfig.json` (stripped its comments, added an
  include) and `.gitignore`.
- **Performance.** Metro bundled the whole spike (2047 modules) in ~3.8 s cold; all 30 groups registered; tabs are
  lazy, so unvisited destinations did not mount (`mounted` listed only visited tabs). I did not profile cold start or
  memory (debug simulator numbers are not evidence, per the memory notes), so there is **no performance claim** beyond
  "nothing noticeable".

Confidence: **high** on workability and the 255-byte limit, **medium** on typed routes.

### 4. Hidden destination tabs: own history, programmatic focus, focused / at-root state?

**Answer: yes to all three, through the tab navigator itself, not through `router.navigate`.**

- **Own history:** `(photostream)` held `photostream/index > photostream/child/[childID]` while Seamail and Home were
  focused, and was exactly the same when refocused. Mounted lazily, kept for the session (same trade as today).
- **Focus:** `emitter.emit({type: 'tabPress', ...})` then `navigateToTab(route.key)` focused the destination and kept
  its history. `tabPress` with `canPreventDefault` is available, so `useBlockTabPress`-style guards port.
- **At-root / state shape:** the tab `state.routes[i].state.routes` shape is the same nested React Navigation state
  `Destinations.ts` reads today (`TabStateLike`, `getDestinationTabStatus`, `isStackAtRoot`). The pure functions need
  no change; they take `state`.
- **Pop to root:** dispatching `StackActions.popToTop()` with `target: route.state.key` through the root navigation
  ref popped `(photostream)` back to `photostream/index`.
- **Do not use `router.navigate('/photostream')` as "switch to tab".** With the tab already holding history it
  **pushed another `photostream/index`** (`index > child > index`); `router.navigate('/seamail')` did the same, so
  repeated use grows the stack. `navigate('/(photostream)')` and `dismissTo` were no-ops in the case tried. So
  `useOpenDestination` should call the tab navigator (`navigateToTab`), as the custom bar does.

Evidence: `[tabs-state]` for each command above. Confidence: **high** for the mechanism, **medium** that nothing else
(e.g. `scrollToTopIntent` params on the root route) trips, since those were not ported.

### 5. Custom chrome: enough control for the bottom bar, and later the rail and drawer?

**Answer: yes for the bottom bar (built), very likely for the rail and drawer, with one API difference.**

- **Built:** `tabBar={props => <AppTabBar/>}` on expo-router `Tabs`. It drew only the 5 main tabs, hid the 25
  destinations with `options={{href: null}}`, and read `state` freely (including to highlight nothing while a
  destination is focused, matching `getVisibleTabState`'s index -1).
- **Difference:** in SDK 58 the `tabBar` props are `{state, descriptors, emitter, navigateToTab, insets}`; there is **no
  `navigation` prop** as in React Navigation 7's `BottomTabBarProps`
  (`expo-router/build/react-navigation/bottom-tabs/types.d.ts:335`, `views/BottomTabView.js:209`). `AppTabBar` and the
  `TabBarPropsContext` that publishes tab state to the rail and drawer must be adapted. Actions go through
  `emitter` + `navigateToTab`, and stack actions through the root `useNavigationContainerRef()`.
- **Headless:** `expo-router/ui` (`TabList`, `TabSlot`, `TabTrigger`, `Tabs`) exists
  (`node_modules/expo-router/build/ui/index.js`) and `expo-router/drawer` exists. **Not built or run** (confidence
  **medium**); the rail is a docked sibling of the content, which the custom `tabBar` with `tabBarPosition: 'left'`
  (`BottomTabView.js` honors it) or a custom layout around `Slot` can host. Recommend prototyping the rail before
  committing.

### 6. Web URL compatibility

- **Static beats dynamic: yes.** `/forum/search` rendered `forum/search`, never `forum/[forumID]`, cold, warm and
  by push (`segments=(tabs)/(admin)/forum/search`).
- **No regex segments: confirmed.** `/forum/notauuid` rendered `forum/[forumID]` with `forumID="notauuid"`. Today
  `uuidPath` makes that fall through to `SiteUILinkScreen`. Replacements: (a) put non-UUID-looking checks in
  `+native-intent` and rewrite to a web-view route, (b) a UUID check in the dynamic screen that renders the web view
  or `<Redirect>`. (a) covers external links, (b) covers in-app pushes too; the app probably wants both. Not built
  (confidence **medium** on the exact shape).
- **Fallthrough: yes.** `[...unmatched]` caught `/nonsense/deep/path` and (as it has no route) `/lfg/abc`.
- **`+native-intent`: works** for rewrites on both cold (`initial: true`) and warm URLs: `fez` → `lfg`, an
  `/account/<name>` prefix stripped, a stashed link substituted for the initial URL. Returning `null` leaves the app
  where it is (used as a command channel here). Gotchas: it receives the **dev client's own launch URL**
  (`tricordarr://expo-development-client/...`) and must pass it through (`/`); for a custom scheme the URL "host" is
  the first path segment (`tricordarr://forum/x` → host `forum`), so a rewrite that drops the host breaks every link.
- **In-app link taps do not go through `+native-intent`.** `redirectSystemPath` is only called from the initial-URL
  and URL-event listeners (`build/link/linking.js:154,167`). The in-app opener (`LinkingProvider.openAppUrl`) must call
  the same rewrite function itself, then `router.push`. The spike keeps one table (`spike/rewriteLink.ts`) used by
  `+native-intent`; the in-app call was not built (it is one call).

Confidence: **high** for the rows tested, **medium** for the uuid replacement.

### 7. Params and the JS stack

- **All params are strings:** `forumID` → `"string"`, `?n=5` → `"5"`, `?m=true` → `"true"`; a **repeated query key
  arrives as `string[]`** (`t=a&t=b` → `["a","b"]`). So `useLocalSearchParams` always needs parsing/validation (zod)
  for numbers, booleans and arrays; the typed-route param types are strings too.
- **JS stack:** `expo-router/js-stack` (SDK 58 ships `JSStack`, `build/layouts/JSStack.js`) worked in every group and
  at the root. No custom `withLayoutContext(createStackNavigator())` is needed or advisable (see Q9: the app's
  `@react-navigation/stack` is the wrong copy). Native stack and `expo-router`'s default `Stack` were **not** run: the
  default `Stack` import pulls in `expo-glass-effect` natively (below). Whether the app's `TABLET_PUSH_ANIMATION`
  `cardStyleInterpolator` and header customizations carry over to the vendored JS stack was **not tested**.
- Anchor routes also receive the link's params (Q1).

Confidence: **high**.

### 8. Entry point

**Answer: yes.** `index.js` kept `react-native-get-random-values` and `installErrorLogging()`, then
`import 'expo-router/entry'`. Two details:

- expo-router registers the root as **`"main"`**; native asks for **`"Tricordarr"`** (`MainActivity.kt:26`, iOS the same).
  Fix without touching native: `AppRegistry.registerRunnable('Tricordarr', AppRegistry.getRunnable('main'))`.
  (`registerComponent` with `getRunnable(...).componentProvider()` fails; the runnable is a function.) Or change native
  to `"main"`. The log showed `Running "Tricordarr"`.
- The global logger works under expo-router: a thrown `TypeError` in a command produced
  `Uncaught JS exception (fatal: true)` from `installErrorLogging`. **But** ES imports are hoisted, so
  `import 'expo-router/entry'` runs *before* `installErrorLogging()`, and `require.context` loads every route module at
  import time. An exception at route-module evaluation would not be logged. Use `require('expo-router/entry')` after
  the install call in the migration.
- `configureValidation()` (zod JIT off) was not called in the spike; it is a plain call that fits the same place.

Confidence: **high**.

### 9. Anything else that changes the migration

1. **expo-router 58 vendors React Navigation.** It has no `@react-navigation/*` dependency; it exposes its own copy
   at `expo-router/react-navigation` (`build/react-navigation/{native,stack,bottom-tabs,native-stack,core,...}`). The
   app's own `useNavigation()` from `@react-navigation/native` **threw "Couldn't find a navigation object" inside an
   expo-router screen**. **220 files** import `@react-navigation/*` (167 `stack`, 71 `native`, 18 `native-stack`, 9
   `bottom-tabs`). A Metro `resolveRequest` that redirects those package names to the vendored copy fixed it (the
   same `useNavigation()` returned a working navigation object everywhere, `metro.config.js`). That alias is the
   cheapest route to an incremental migration, but it is a hack on an internal path
   (`expo-router/build/react-navigation/*` is reachable only through the package's catch-all `./build/*` export, i.e.
   internal) and could break on any expo-router update. Better: migrate imports to
   `expo-router/react-navigation` (a documented export, but it re-exports only `native` and `elements`, not `stack`
   or `bottom-tabs`) and use the exposed `expo-router` hooks and `expo-router/js-stack`.
   Types are a separate problem: tsc does not see the alias, so `@react-navigation/*` types would still come from the
   npm copy until imports are moved (the type mismatch is what typecheck would show first).
2. **A native rebuild is required.** Any import of `expo-router` threw `Cannot find native module 'ExpoGlassEffect'`
   on the existing dev client (`expo-router` imports `expo-glass-effect` at module scope). Adding the packages changes
   `ios/Podfile.lock` (`ExpoRouter`, `ExpoGlassEffect`, `ExpoLinking`, `ExpoStatusBar`); `pod install`, then
   `xcodebuild -scheme Development` (scheme is `Development`, not `Tricordarr`; `expo run:ios` guessed wrong) took
   under ~4 minutes. Android needs the same and was not built. It also means expo-router cannot be tried on a user's
   existing installed build.
3. **`Stack.Protected` guard + anchor.** `unstable_settings.anchor: '(tabs)'` on a guarded group logs "skipped the anchor
   ... guard was false on first render". Harmless in the spike (the guard started false; OOBE showed and signing in
   moved to Home). A link arriving while the guard is false is **dropped** with a warning ("did not navigate ...
   because a `Protected` guard blocks the route") unless `redirectTo` is set. The app's current "link before OOBE
   completes" behavior needs an explicit design (store the pending link, replay after sign-in); the guard does not do
   it. Also, the session state must be ready before the navigator renders (the spike renders `null` until loaded),
   or a cold-start link hits the wrong guard.
4. **`SessionBoundaryProvider` keys the root navigator on `sessionID`.** Not tested. With expo-router the navigator is
   owned by the framework, so "remount the root navigator on account switch, stash and restore its state" needs a new
   mechanism (a `key` on the root layout subtree may be enough; unverified). `docs/Navigation.md` "Session switches
   remount the root navigator" is the page to re-derive.
5. **Backed-by-guard warnings to expect:** `backBehavior: 'firstRoute'` plus an `anchor` on the tab navigator logs a
   warning (anchor only applies with `'initialRoute'`); `unstable_settings.initialRouteName` is deprecated for
   `anchor`.
6. **Probes of unfocused tabs print the global pathname/segments** while their own `useLocalSearchParams` is correct;
   prefer local hooks in screens (`useSegments`/`usePathname` are global).
7. **What got easier:** the whole of `RouteDefinitions.ts` `parseDeepLinkUrl`, `Linking.ts` per-tab config (aliases
   aside), `splitDestinationLinkScreens`, and the per-destination link config collapse into the file tree; typed hrefs
   replace the `*StackComponents` strings; `Stack.Protected` replaces hand-rolled OOBE-vs-main root switching.
8. **Not tested:** Android; the native stack and header options; modals; `FlashList`/scroll-to-top intents through
   `setParams`; notifications deep-linking (`NotificationDataListener`); `useBlockTabPress` against the new `emitter`;
   the tablet rail and drawer; web; and the real `ForumThreadScreen`.

## Risks and open questions

1. **Vendored React Navigation** (9.1): decide between a Metro alias (fast, fragile) and rewriting 220 imports.
   Prototype an `expo-router/react-navigation` import codemod first.
2. **Shared-route landing group** (Q1): the "first alphabetical" default is a silent trap that works in dev with 5
   groups and breaks as destinations are added. The `initial`-only default-group prefix in `+native-intent` is
   mandatory, and every shared route needs an entry in it (or a generated list).
3. **Tab switching via `router.navigate`** grows stacks (Q4). Every `navigateToSettingsScreen`-style helper must use
   the tab navigator instead of the router for tab focus.
4. **Uuid-only matching** (Q6): decide on the web-view fallback rule before porting routes; it affects external and
   in-app links differently.
5. **Directory-name limit** (Q3): hits at ~30 groups of this key length; a third array directory (or shorter keys)
   will be needed as destinations grow.
6. **Native rebuild and an unreleased line:** expo-router 58 is new enough that the vendored-React-Navigation
   decision and the `tabBar` prop change are signs of an API still moving; budget for churn on updates.
7. **Android is unverified.**

## Reproducing

```sh
node scripts/spike-generate-routes.js          # (re)generates app/(tabs); optional arg = destination count
npx expo install expo-router expo-linking expo-status-bar
cd ios && pod install && cd ..
xcodebuild -workspace ios/Tricordarr.xcworkspace -scheme Development -configuration Debug \
  -destination id=<sim udid> -derivedDataPath <dir> build && xcrun simctl install booted <dir>/Build/Products/Debug-iphonesimulator/Tricordarr.app
npx expo start --dev-client --port 8099        # no CI=1
xcrun simctl openurl booted 'tricordarr://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8099'
xcrun simctl openurl booted 'tricordarr://__signin'                                   # dev command channel
xcrun simctl openurl booted 'tricordarr://__do?cmd=push&href=/forum/<uuid>'
xcrun simctl openurl booted 'tricordarr://__cold?href=/forum/<uuid>'                  # then relaunch: simulates a cold-start link
```

`git show HEAD:index.js` is the original entry point; the spike replaces it, so this branch does not run the
existing app.
