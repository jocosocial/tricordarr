# Code Notes

Query cache, cache reducers, optimistic updates, mutation in-flight state and invalidation now
live in [Cache and State](conventions/data/cache-and-state.md).

Responsive and tablet layout (width classes, content column, responsive styles) is described in
[Layout](architecture/interface/layout.md).

## iPad `scrollsToTop`

On iPad, tapping the navigation header is treated as a status-bar tap. That fires `scrollToTop` on every `UIScrollView` still in the native hierarchy with the default `scrollsToTop={true}` — including off-screen overlays and inactive tabs. Set `scrollsToTop={false}` on:

- Overlay / nested scrollers: `AppDrawer`, `AppMenu`, `ContentPostForm`
- Custom-position lists: `DayPlannerTimelineView`, `ScheduleFlatListBase`, `ChatList`
- Shared content wrapper: `ScrollingContentView` (covers Settings and the other screens that use it)

Android ignores the prop. `AppFlashList` and a few raw settings `ScrollView`s still use the default.

## ChatList

How `ChatList` works, what is easy to break, and the investigation spec it was built from: [ChatList](architecture/interface/chat-list.md).

## Checkpoints

Checkpoints are feature gates that block screen content on certain conditions. Used to gate preregistration, not logged in, etc.

A new checkpoint screen (`src/Screens/Checkpoint`) must also be added to `CheckpointPreview` (`src/Enums/CheckpointPreview.ts`) and its helpers (`src/Helpers/Enums/CheckpointPreviewHelpers.ts`). That drives Settings > Developers > Checkpoints, which previews the blocked view of every checkpoint without arranging the state that would normally trigger it.

### Ordering

Outermost to innermost, checkpoints compose as:

```tsx
<MaintenanceModeScreen>
  <LoggedInScreen>
    <PreRegistrationScreen helpScreen={CommonStackComponents.exampleHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.example} urlPath={'/example'}>
        <ExampleScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  </LoggedInScreen>
</MaintenanceModeScreen>
```

`MaintenanceModeScreen` goes outermost: if the server is restricting access at all, nothing else about the screen (login state, pre-reg, feature flag) matters yet. `LoggedInScreen` is next, since the rest of the checks are meaningless without a session; omit it for a screen that's genuinely usable while logged out — Swiftarr's `flexRoutes` endpoints (performers, hunts, boardgames, karaoke browsing/search) are readable anonymously, so those screens skip `LoggedInScreen` and go straight from `MaintenanceModeScreen` to `PreRegistrationScreen`. `PreRegistrationScreen` and `DisabledFeatureScreen` keep their existing relative order from the default screen-wrapping pattern.

A screen that's viewable while logged out must still hide (not just query-gate) any control that only makes sense for a logged-in user — e.g. `BoardgameListScreen`'s Favorites toggle is hidden via `isLoggedIn` rather than relying on the query to reject an anonymous `favorite` filter. And a screen that's inherently per-user even though its feature area is otherwise open (e.g. `KaraokeFavoritesListScreen`) keeps `LoggedInScreen` rather than dropping it just because sibling screens in the same feature do.

`ExperimentsScreen` gates a feature on `enableExperiments`. A checkpoint that asks for a one-time acknowledgement, like `DiningDisclaimerScreen`, stores it in `appConfig`. A feature's own wrapper (`DiningFeatureScreen`, `ModeratorFeatureScreen`) composes the checkpoints it needs.

## Keyboard Avoidance

`AppView` no longer owns a global `KeyboardAvoidingView` (see issue #573) — it caused double compensation on form screens and fought the chat list's `maintainVisibleContentPosition` on chat screens. Keyboard handling is per-screen now. Pick based on what the screen actually contains:

**Plain scrollable form (no fixed bottom composer).** Nothing to do — `ScrollingContentView` already wraps `KeyboardAwareScrollView` internally and handles it. This is the common case (most Settings/create/edit screens).

**A form/list with a fixed-height control pinned below it** (a `ContentPostForm` composer below a `ScrollingContentView`, or below a chat `ChatList`, via `FezConversationListV2`/`ForumConversationListV2`). Wrap both as flex siblings in a local `KeyboardAvoidingView`:

```tsx
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';

const {commonStyles} = useStyles();

return (
  <AppView>
    <KeyboardAvoidingView style={commonStyles.flex} behavior={'padding'} automaticOffset>
      <ScrollingContentView>...</ScrollingContentView>  {/* or the list, in its own flex:1 View + overlay */}
      <ContentPostForm ... />
    </KeyboardAvoidingView>
  </AppView>
);
```

Reference implementations: `FezChatScreen.tsx`, `ForumThreadScreenBase.tsx` (list + composer), `SeamailCreateScreen.tsx`, `ForumPostEditScreen.tsx`, `ForumThreadCreateScreen.tsx` (form + composer).

**Do NOT use `react-native-keyboard-controller`'s `KeyboardStickyView` / `useKeyboardChatComposerInset` for this.** They were tried for the chat composer and are broken for our layout: `KeyboardStickyView`'s `translateY` assumes the view's resting position is flush with the true screen bottom, but our composers sit above the bottom tab bar, so the computed shift falls short by roughly the tab bar's height and the composer ends up rendered behind the keyboard. Confirmed on-device (Android emulator, `uiautomator` bounds dump) before reverting to the plain `KeyboardAvoidingView` above. If you're tempted to reach for these components again, verify on a real device/emulator with the keyboard actually open — the bug does not show up in static review.

Always pass `automaticOffset`. The KAV measures its own window position natively, so the header, banners, iPad insets and Split View are accounted for. The old `useKeyboardVerticalOffset` heuristic (`insets.top + insets.bottom`) under-compensated on iPad by about a composer's height (#741) and was removed.

The bottom tab bar stays in the layout while the keyboard is open (`keyboardHidesNavigationBar={false}` in `AppBottomTabBar`). Paper's Android default hides the bar only after `keyboardDidShow` and restores it only after `keyboardDidHide`, so every composer screen resized a second time after each keyboard transition: a visible flicker on open, and on close the chat list drew at full height with the bar sliding over the composer. The keyboard covers the bar anyway, and the KAV padding is measured from its own frame, so the offset heuristic above is unaffected.

## Form field layout

`FormView` (`src/Components/Forms/FormView.tsx`) is the single owner of form spacing: a column with one flex `gap`
and the same inset (`commonStyles.paddingSmall`) on all four sides. Form fields (`TextField`, `PickerField`,
`BooleanField`, the date/time pickers, and so on) own **no outer spacing**, take no `style`/`viewStyle` prop, and none
reserves space for an error line: an error `HelperText` is only rendered while there is an error. Because `FormView`
owns the horizontal inset too, a form is never inside a `PaddedContentView`, and its host screen renders it directly
inside `<ScrollingContentView isStack={true}>`. In development `FormView` and `PaddedContentView` log a warning
(via `FormLayoutContext`) when one is nested in the other.

Make `FormView` the root of a `<Formik>` render, or the settings-screen equivalent, and put the fields and the submit
button straight inside:

```tsx
<Formik ...>
  {({handleSubmit}) => (
    <FormView>
      <TextField name={'title'} ... />
      <PickerField ... />
      <PrimaryActionButton ... />
    </FormView>
  )}
</Formik>
```

Anything that belongs in the column (a `SegmentedButtons`, intro text, the submit button) is a direct child and gets the
same gap. A child that renders `null` takes no gap. Settings-style screens with titled groups use `FormSection`
(`title` + children): a full-width `ListSubheader` followed by a `FormView`.

Do not wrap a field in a `<View style={paddingBottom}>`, do not add a margin prop to a field, and do not use a negative
margin to bleed a row to the screen edge. The tradeoff: a field's error line appearing shifts the fields below it down,
since the space is not held.

`BooleanField` only toggles from its `Switch` (which carries the `testID` and an `accessibilityLabel`); the label and
helper text are not tappable, because a tappable row would need its own padding and `FormView` could no longer own the
spacing. `ContentPostForm` is a composer, not a form column, and keeps its own layout.
`MentionTextField` is an input primitive that keeps a `style` prop for the composer and `PersonField` that wrap it.
Settings > Developers > Form Gallery renders each field in a `FormView` and a `FormSection` for checking spacing.

## Composer drafts

`ContentPostForm` takes an optional `draftTarget` (a forum thread or a fez) and then mounts `ContentPostDraftSync`, which
restores the draft into an untouched composer and saves changes back. One draft per thread or chat, keyed by
`ComposerDraftIDs`; the thread and chat reply composers are the only users.

- **Storage** (`src/Libraries/Storage/ComposerDraftStorage.ts`): one AsyncStorage key per draft per session
  (`ComposerDraftStorageKeys`) holding the text, the target (title and type, so the Drafts screen can list and open it)
  and `createdAt`/`updatedAt`. Operations on one draft run in order, so a slow save cannot land after a delete.
- **Photos are files**, not part of that value: base64 is too big for AsyncStorage (Android caps a row near 2MB). They live
  in `Paths.document/composer-drafts/<sessionID>/<draftID>/`, written through a temp file and a move
  (`ComposerDraftImageStorage`). Text is debounced; photos are written when the `images` array changes.
- **Scope is the session.** `persistSessionState` deletes a session's drafts with its query cache, so signing out or
  removing an account takes its drafts too.
- **Posting deletes the draft in the mutation hook's `onSuccess`** (`useFezPostMutation`, `useForumPostCreateMutation`),
  not in the screen, so it still happens when the user left the screen while the request was in flight.
- **Drafts screen:** Settings > Content > Drafts & Pending (`DraftsSettingsScreen`) lists them via
  `useComposerDrafts`, beside the outbox items. Swiping a draft gives Discard (`removeDraft`).

## Outbox

Content made while the server could not be reached (creating a Seamail, an LFG or a private event) is kept in a per-session outbox
and sent when the server is back. A form opts in by handling an unreachable server in its submit handler;
`OutboxRunner` does the sending. The store is the source of truth for anything unsent: an outbox item is never
written into the query cache, and lists that show one merge it in at render time (`usePendingScheduleItems`). See
[Outbox](architecture/app/outbox.md).

## Floating promises

`@typescript-eslint/no-floating-promises` is an error in `src/**` and `App.tsx`. A promise nobody awaits, returns or catches turns its rejection into an unhandled-rejection LogBox error whose stack shows only the rejection tracker, not the call site (the expo-file-system 58 `File.write` startup error was one). Every promise-returning call has to say which of these it is:

- **`await`** when ordering or the result matters: a later line depends on it, or the caller should only finish once it has. Inside an `async` function this is usually the answer.
- **`void`** for an intended fire-and-forget whose promise can't reject or whose failure is already handled: React Query `refetch`, `fetchNextPage`, `invalidateQueries` and `cancelQueries` (none reject unless `throwOnError` is set), Formik `setFieldValue`/`setValue`/`setTouched` in change handlers, `scrollToIndex`, and our own async helpers that catch internally. `no-void` allows `void` as a statement only.
- **`.catch(error => logger.error(...))`** for a fire-and-forget that can genuinely fail and the failure should be visible: native or platform calls (`startPushProvider`, permission checks, `Linking.openURL`, sockets), Formik `submitForm()` from a header button.

In an effect, keep the callback synchronous and `void` or `.catch` the inner async call. Never add an eslint-disable for this rule. `onPress={() => promise()}` is not flagged because the arrow returns the promise, but React Native drops it the same way, so prefer the forms above in new code.

## Uncaught errors and safety nets

Errors that no React render boundary sees (a throw in a `setTimeout`, a socket listener or any native-called callback, or a promise nobody handles) used to vanish into the console. Layers, outermost first:

- `installErrorLogging()` (`src/Libraries/Logger/ErrorHandlers.ts`, called from `index.js`) wraps `ErrorUtils.setGlobalHandler` to log message and stack and flush the log file, then calls the previous handler. It is logging only: dev red box and release crash behavior are unchanged. It also enables Hermes' promise rejection tracker in every build (React Native only does in `__DEV__`) and logs unhandled rejections.
- Two error boundaries log with `logBoundaryError` (in `ErrorHandlers.ts`; error plus `componentStack`): `CriticalErrorProvider` (themed `CriticalErrorView`) and the outermost `AppErrorBoundary` (`src/Components/Libraries/AppErrorBoundary.tsx`, wrapping everything in `App.tsx`) with the dependency-free `RootErrorFallback` (plain RN components, no Paper/theme/session) for failures in the providers above it.
- Exercise all of these from Settings > Developers > Errors (`TestErrorScreen`, needs developer options enabled): render fault, `setTimeout` throw, socket-style handler throw, unhandled rejection.

Do not `JSON.parse(event.data)` in a socket listener; use `parseSocketMessage(event.data, <Name>Schema)` (`src/Libraries/Network/Websockets.ts`), which logs and returns `undefined` on a malformed frame or one that fails schema validation, and return early on `undefined`. See "Swiftarr structs and validation".

Do not call `Linking.openURL` directly (lint-enforced by `no-restricted-properties`, exempt only in the hook itself, `LinkingProvider.tsx` and tests). It rejects when the OS can't open the URL, and from an `onPress` that is an unhandled rejection. Use `useOpenExternalUrl(errorMessage?)` (`src/Hooks/UI/useOpenExternalUrl.ts`), which logs the failure and shows an error snackbar.

## Swiftarr structs and validation

The Swiftarr API structs are not written by hand. `scripts/generate-swiftarr-structs.js` reads Swiftarr's Swift DTO files (the struct files under `Sources/swiftarr/Controllers/Structs`, plus `ClientAppLink`, and the query structs in `QueryStructs.swift` and `SiteQueryStructs.swift`) and writes `src/Structs/<File>.generated.ts`. Each Swift struct becomes a TS interface, with the Swift `///` docs as JSDoc, and a zod schema typed against it: `export const UserHeaderSchema: z.ZodType<UserHeader> = z.looseObject({...})`. Both come from the same parse, and the type annotation makes the compiler check that they agree.

- Source: `specs/SwiftarrStructs.json` names the repo and ref (a SHA, branch or tag). Override them per run with `--repo=cohoe/swiftarr --ref=my-branch`, or read a local checkout with `--swiftarr-dir=../swiftarr`. The generated header records the resolved commit SHA. `--check` regenerates from that recorded SHA and fails if the committed files differ.
- The ref must match the server the app talks to. A field Swiftarr adds on master is required in the schema, so a server running an older Swiftarr fails validation on that struct.
- Mapping: `String`/`UUID`/`Date`/`URL`/`Data` are strings, the number types are numbers, `T?` is optional (Swift omits nil keys rather than sending null), `[T]` an array, `[String: T]` a record. `ExplicitNull<T>` is `T | null` on an optional key. References to other structs go through getters, so declaration order and cycles don't matter. A generic struct (`Paginated<T>`) becomes a schema factory, `PaginatedSchema(itemSchema)`.
- `enums` maps each Swift enum to its hand-written TS enum (`z.enum(FezType)`). The generator warns when an upstream case is missing from the TS enum. `fallback` mirrors a Swift decoder that maps unrecognized values to a catch-all case (`SwiftarrFeature.unknown`).
- `overrides` replaces a field's TS and zod text when the mapping can't express it, e.g. `SocketNotificationData.type`, a Swift enum encoded as `{"caseName": {}}`. `localFields` adds Tricordarr-only fields (`ImageUploadData._shouldSaveToRoll`). Check the field isn't already upstream at the configured ref before adding one. `exclude` skips server-only structs.
- `ControllerStructs.tsx`, `AdminControllerStructs.tsx` and `SocketStructs.ts` re-export the generated files and hold the few Tricordarr-only types. A Tricordarr-only type that is validated is written schema-first (`SwiftarrClientConfigSchema` plus `z.infer`), so its shape still lives in one place.

How lenient the schemas are, and why:

- Objects are `z.looseObject`: fields the schema doesn't know pass through untouched, so a new upstream field never breaks parsing.
- Strings are not format-checked (no `z.uuid()`, no `z.iso.datetime()`). The goal is catching a wrong shape, not re-validating the server.
- Enums are strict. An unknown enum value means the client is out of date, and logging it is the point. Keep the TS enums complete.
- No transforms or defaults. A transform makes a schema's input and output types differ, and cache reducers write parsed data back into the query cache, so the two must stay the same.

### Query DTOs

Swiftarr declares the URL query parameters each route accepts as small `Content` structs, and decodes them strictly (a malformed value is a 400). `QueryStructs.swift` holds the API routes' and `SiteQueryStructs.swift` the web UI pages'. They are generated like the other structs, into `QueryStructs.generated.ts` and `SiteQueryStructs.generated.ts` (outputs marked `"query": true` in `specs/SwiftarrStructs.json`), and re-exported by `src/Structs/QueryStructs.ts` and `SiteQueryStructs.ts`. Import `ForumSearchQuery` / `ForumSearchQuerySchema` from there.

- A query schema describes the typed value, not the string a URL carries: `start` is a `number`, `favorite` a `boolean`, `type` a `FezType[]`. A `Date` is an ISO8601 string, as in every other struct.
- Every field is optional. A Swift property with a default (`var type: [FezType] = []`) is optional too, since its key can be left out.
- A URL gives every value as a string, and repeats the key for an array (`?type=a&type=b`). The schemas therefore cannot parse a query string directly, and must not (no transforms). The string-to-typed step is a separate hand-written layer, `src/Libraries/Network/QueryDecoding.ts`, that walks the schema's shape and mirrors Swiftarr's `QueryDecoding.swift` (booleans `true`/`1`/`on`/`false`/`0`, whole numbers, exact enum values, a repeated key for an array). `decodeQuery(schema, query)` throws `QueryDecodingError` like a 400; `queryFieldParser(schema, key)` is a React Navigation `parse` function. A route opts in by giving its linking config in `Linking.ts` a `parse` entry per field built with `queryFieldParser` (the Quartermaster list does). React Navigation applies `parse` to query params, so links from outside the app and in-app links (`resolveInAppLink`, which uses the same config) both get typed values; a malformed value parses to `undefined`.
- Query builders type their params object with the DTO (`const queryParams: FezOpenQuery = {...}`), so a misspelled key, a wrong value type or an unaccepted filter is a compile error. Query keys are those objects, so keep them canonical (only set what is used).
- The enums these structs use are mapped in `specs/SwiftarrStructs.json` `enums` like any other. Swiftarr's `SortDirection` is TS `ForumSortDirection`.

zod runs with its eval-based JIT off (`configureValidation()`, called from `index.js`), because Hermes doesn't support it the way V8 does.

Where validation runs:

- Sockets: `parseSocketMessage(event.data, schema)` logs and returns `undefined` for a frame that fails.
- Queries: every query wrapper requires `schema` and validates the result of its `queryFn`, the default fetch or a custom one, so a custom `queryFn` that reshapes data is checked against the reshaped type. Paginated wrappers validate each page.
- Direct calls: `apiGet`/`apiPost`/`apiDelete`/`publicGet`/`publicPost` take `{schema}` in their config (`ApiRequestConfig`). `ServerAuth.ts` (login, whoami, account creation and recovery) validates its raw axios calls with `withValidatedData`. File downloads (ICS, vCard, CSV) have no struct and aren't validated.
- A failure throws `ResponseValidationError` (`src/Libraries/Network/ResponseValidationError.ts`, thrown by `validateResponse` in `Validation.ts`), which logs the endpoint and each failing field. A query goes to its error state. `shouldRetryQuery` doesn't retry it, and it doesn't count toward the disruption threshold, because the server answered.
- In a mutation the write has already happened, so the mutation wrappers' snackbar says the server accepted the request but its reply wasn't understood, rather than inviting a retry (#533).
- Tricordarr-only documents (the client config, the deck-map `ShipIndex`) are schema-first, with `z.object`. Unknown keys are dropped rather than kept, which keeps their inferred types free of an index signature.

## ScrollingContentView `isStack`

`isStack` says whether a navigation header sits above the screen. `false` (the current default) adds a top margin so content clears the top of a headerless screen; `true` adds none, so the first child controls its own spacing (`PaddedContentView padTop={true}`, or a full-width banner that should sit flush under the header).

- Any screen shown under a navigation header: pass `isStack={true}`. That is nearly every screen. A full-width banner as the first child is the case that visibly breaks without it: it floats one margin below the header (the OOBE server screen's permission banner did).
- `isStack={false}`: only headerless screens. Today that is the OOBE welcome, location and pre-registration screens.
- Wrapper views that render the `ScrollingContentView` for a screen (e.g. `ServerChoiceView`, `AccountChoiceView`) should default to `true` for the same reason.
- Audit (Nov 2026): about 160 usages pass `true`. About 35 mostly older form screens rely on the default and a few others pass `false` while under a header (`KrakenView`, `KrakenTalkReceiveScreen`, `ForumPostEditScreen`); they depend on the margin because their first child has no `padTop`. Moving those to `isStack={true}` with `padTop` on the first child is what lets the default flip to `true`. Until then, always pass `isStack` explicitly in new code.

## Swipeables

Always call `swipeable.close()`, never `swipeable.reset()`. In gesture-handler v3
`reset()` doesn't clear `shouldEnableTap` (the tap-to-close gesture) or `showRightProgress`, and
unlike `close()`/`openLeft()`/`openRight()` it isn't scheduled onto the UI thread — from a JS
`onPress` its shared-value writes can land across frames. Net effect: a permanently armed tap
gesture over the row (swallows the next tap; can cancel a fresh pan) and rows that visibly jump
open/closed. `close()` routes through the library's own `animateRow` and doesn't have these bugs.

For a navigation action (push a screen), navigate first, then `close()` after — not before. Closing
first races the swipe-close animation against the screen transition. The row is still closed by
the time the user navigates back either way.

For a destructive/mutating action, `close()` before calling `mutate()`, not in `onSettled`: if
`onSuccess` drops the row from the cache (e.g. via a cache reducer), `onSettled` fires against an
already-unmounted swipeable.

Derive a swipe button's pending state from the mutation, not per-row `useState`:
`mutation.isPending && mutation.variables?.id === itemId`. FlashList recycles cells, so local state
(and the mutation observer) outlives the item it was started for; matching on the variables keeps
a spinner from showing up on whatever thread the cell is recycled into. Use a separate mutation
instance per action (e.g. Forum favorite vs. mute) so one action's in-flight state can't overwrite
the other's.

Keep a `key` of the item's ID on every swipeable, and never put state such as muted or favorite in it. A changed key
remounts the row while its swipe is still closing.

`BaseSwipeable` never uses the library's reduced-motion path. With animations off, that path can leave a half-swiped row
frozen on Android until something else redraws the screen. When an animation or gesture bug only happens on one Android
device, check whether animations are off first: `adb shell settings get global transition_animation_scale`.

Build swipe rows on `ReanimatedSwipeable` through `BaseSwipeable`, not on a gesture of our own. The scrolling and
stuck-row problems we hit were library bugs or the reduced-motion case above, and a custom gesture would have to solve
the same conflicts with list scrolling.

## Day Planner Card Menus

The list card menus (`EventCardActionsMenu` etc.) wrap the card as the Paper `Menu` anchor. Do not
do that for `DayPlannerCard`: Paper renders an element anchor inside a plain `View`, which collapses
an absolutely positioned card (its percentage `left`/`width` resolve against the zero-size wrapper)
and measures the anchor as 0x0, so the menu opens in the wrong place. The planner instead has one
`DayPlannerCardActionsMenu` per page, anchored at the long-press coordinates (`anchor={{x, y}}`,
which Paper supports natively), and reuses the list menus' `*ActionsMenuItems` so both offer the
same actions.

## Websocket Keepalive

https://www.w3.org/Bugs/Public/show_bug.cgi?id=13104

## Native Code

### Codegen

Do not attempt to run `npx @react-native-community/cli codegen` or `npx react-native codegen`. Those commands are not fully baked and undocumented. If you want to re-run Codegen just do a build.

```
[Codegen] Analyzing /Users/grant/Projects/jocosocial/tricordarr/package.json
[Codegen] TypeError [ERR_INVALID_ARG_TYPE]: The "paths[0]" argument must be of type string. Received undefined
[Codegen] Done.
```

That is because the `--outputDir` is empty. And there isn't an easy way to automatically set the correct output directories. Can be done, but ugh.

### Android Studio

Open the `android` directory in Android Studio instead of the project root. It behaves better. Might be able to mark a different one as Project Root?
https://stackoverflow.com/questions/70816347/i-cant-find-the-image-asset-option-in-android-studio

### Xcode

Open the `ios` directory in Xcode or `open` the `Tricordarr.xcworkspace` file.

### Expo Prebuild / app.json Plugins

Do not include plugins in `app.json` since we have a custom native code structure. I'm open to changing this some day.

## Text scaling

See [Text Scaling](architecture/interface/text-scaling.md) for how it behaves.

- Read sizes from `useStyles()` / `useTheme`, never a numeric `fontSize` literal in a component. A size the theme does
  not cover comes from `useTextScale().toToken(px)`.
- `styleDefaults.fontSize` is a text token. An icon next to text uses `styleDefaults.iconSizeSmall`.
- Text containers use `minHeight`, never a fixed `height`, so they can grow.
- Chrome and single-line controls (chips, segmented buttons, FABs, bars) go in `CappedTextScope` (`AppChip` already
  does). Badges use `AppBadge`, helper text uses `HelperText` from `#src/Components/Text/HelperText`, and list rows use
  `BaseListItem` or `ListItem`, never Paper's own.
- Verify on Settings > Developers > Text Gallery, which has a stop picker and the Paper variants with their expected
  and measured sizes.
