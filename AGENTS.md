# Tricordarr (React Native, TypeScript)

## RefreshControl

- ALWAYS use `useRefresh` (`src/Hooks/List/useRefresh.ts`)
- NEVER use React Query `isFetching` with RefreshControl
- ALWAYS use `AppRefreshControl`
- `isFetching*` flags are NOT for RefreshControl
  - `isLoading` → initial empty load
  - `isRefetching` → background refetch
  - `isFetchingNext/PreviousPage` → pagination only

## API

- Swiftarr API dates are ISO8601 strings
- Before showing, comparing or saving the time of an event, LFG or personal event, read
  `docs/conventions/concepts/time.md`

## Imports

- Mark type-only imports with `type`, inline, one import per module: `import {type FezPostData, FezPostDataSchema} from
'...'`. A module whose names are all types is `import type {...}`. Lint-enforced and auto-fixed by `npm run lint:fix`
  (`consistent-type-imports`, `no-import-type-side-effects`, `import/no-duplicates` with `prefer-inline`)
- A zod schema (`FooSchema`) is a runtime value, never a `type` import

## Clipboard

- Use `useClipboard()` for iOS feedback

## Structure

- Components: `src/Components`
- Screens: `src/Screens`
- Queries: `src/Queries`
- Hooks: `src/Hooks`
  - Hooks live in a domain/purpose subdirectory, never loose at the top level. Generic: `Util` (ref/callback/state
    helpers), `List` (pagination, refresh, scroll, FlashList), `Menu`, `UI`, `Image`, `Time`, `Server`, `Account`,
    `Onboarding`, `Layout` (form factor, widths and insets: what size and shape the shell and content are). Navigation
    and drawer behavior (presses, destination tabs) goes in `UI`, even when only the rail uses it. Entity domains: `Admin`, `ChatList`, `Elevation`, `Events`, `Fez`, `Forum`, `Hunt`, `Keyboard`,
    `Moderation`, `Performer`, `Photostream`, `Quartermaster`, `User`. Put a new hook in the closest existing folder
    (import as `#src/Hooks/<Folder>/useX`); add a folder only when no existing one fits
- Context: `src/Context`

## Debugging

- iOS localhost: `127.0.0.1`
- Android emulator: `10.0.2.2`

## Testing

- Before reporting work complete, read `docs/conventions/testing/checks.md`
- Before writing a unit test, read `docs/conventions/testing/unit-tests.md`. Before writing a Maestro flow or adding a
  `testID`, read `docs/conventions/testing/end-to-end-tests.md`. To run a flow, read
  `docs/runbooks/testing/running-flows.md`

## Form Layout

- `FormView` (`src/Components/Forms/FormView.tsx`) is the only owner of form spacing: inset on all four sides and
  the gap between items. Everything in a form column is its direct child
- NEVER put a `FormView` inside a `PaddedContentView`, or a `PaddedContentView` inside a `FormView` (dev builds warn)
- Fields (`src/Components/Forms/Fields`) have no outer margin or padding and take no `style` or `viewStyle` prop.
  Never wrap a field in a `View` to space it. Never use a negative margin
- Titled groups (settings screens) use `FormSection`. Do not hand-assemble `ListSubheader` + `FormView`
- A form component's root element is `FormView`. Its host screen renders it directly inside
  `ScrollingContentView isStack={true}`
- Only the `Switch` in a `BooleanField` is tappable. Do not wrap a field row in a touchable
- `ContentPostForm` is a composer, not a form column, and is exempt
- Settings > Developers > Form Gallery renders every field for checking spacing. See `docs/Code Notes.md`,
  "Form field layout"

## Today Cards

- Build Today screen cards on `TodayCard` (`src/Components/Cards/TodayCard.tsx`). It owns the compact title row, the dismiss
  button position, and content padding. Do not assemble `Card.Title` / `Card.Content` by hand for a Today card
- `TodayCardsView` (`src/Components/Views/Today/TodayCardsView.tsx`) is the only owner of spacing between and around
  Today cards. Every card is its direct child. NEVER wrap a Today card in a `PaddedContentView` or a spacing `View`.
  The one exception is `TodayCardColumns`, in the same file, which splits cards into two columns on expanded widths
  with the same gap; cards inside it are its `left` / `right` children
- A Today card is one file in `src/Components/Cards/MainScreen`: an exported outer component that decides whether the
  card shows and returns `null` when it doesn't, and an inner component that renders it. Hooks the card only needs
  when shown (queries) go in the inner one

## Help Screens

- ALL Help guidance (what to document and how to build it) lives in `docs/conventions/interface/help.md`. Read it before adding or changing a Help screen. Do not add Help entries beyond it.

## Screen Wrapping

Default pattern:
LoggedInScreen

- PreRegistrationScreen(helpScreen)
- DisabledFeatureScreen(feature)
- ScreenInner

## Screen Titles

- In general, a navigation header title names the kind of view or object the screen presents ("Venue", "Menu"), not
  the particular content in it. It should not be variable-length content: user-written text, server data, or anything
  that can run long or change per item
- To show the content's own title (a menu name, a thread subject), put it in the screen body with `ListTitleView`
  (`src/Components/Views/ListTitleView.tsx`) or a similar content header, not in the nav header. Do not set it with
  `navigation.setOptions({title})` from content
- Short, bounded titles that reflect screen state are fine, such as a selection count ("Selected: 3") or a fixed label
  for a role. Any other exception needs a reason

## Platform

- Use `src/Libraries/Platform/Detection.ts`

## Native Module

- Any API added to `specs/NativeTricordarrModule.ts` MUST be implemented on both platforms: iOS (`ios/NativeTricordarrModule/RCTNativeTricordarrModule.mm`) and Android (`android/app/src/main/java/com/tricordarr/nativemodule/NativeTricordarrModule.kt`)
- If a platform has no real behavior for a method, add a no-op override there (log + resolve/return), matching the existing no-op methods — do not leave it unimplemented
- Android only fails to compile over this at a full/clean build, so an incremental build can hide a missing override

## Menus (Actions Menus)

- Visibility: `useMenu`
- Anchor: `MenuAnchor`
- Menu children render in the Paper Portal and lose navigation and screen-scoped contexts. `AppMenu`
  bridges them automatically; a raw Paper `<Menu>` MUST call `useMenuContextBridge()` in the menu
  component and render `<MenuContextBridge bridged={...}>` as its only direct child (lint-enforced).
  Menu items then use the normal hooks; do not drill `navigation` in as a prop. See
  `docs/conventions/navigation/navigation.md`, "MenuContextBridge"
- Mutating items: call `onClose` in mutation `onSettled`
- An item that closes its menu before its mutation finishes (e.g. to open a sheet with the result)
  MUST `await mutateAsync(...)` and act after the `await`. Closing unmounts the item, and TanStack
  drops callbacks passed to `mutate()` once the caller unmounts. See `docs/conventions/data/cache-and-state.md`,
  "Callbacks passed to `mutate()` die with the component"
- Filter items: call `onClose` on tap. Picking a filter dismisses the menu, multi-select rows
  (e.g. the Seamail chat categories) included. This may become a user preference later; until it
  is, closing is the behavior.
- Navigation items: NO `onClose`
- Action items (e.g. Share): MUST provide `onClose`
- Order (from right): three-dots menu, filter, search, any other special actions
- Item order in an actions menu: normal actions, then privileged actions, then Share, then Help (Help is
  ALWAYS last; Share is immediately before it, or last when the menu has no Help)
- Privileged (role-gated: moderator, Twitarr Team, shutternaut, etc.) actions form ONE contiguous group
  between bold dividers, no dividers inside it even across roles. Wrap them in `PrivilegedMenuGroup`
  (`src/Components/Menus/PrivilegedMenuGroup.tsx`), gating each item on its role at the call site (it
  renders nothing when all are gated off; `leadingDivider`/`trailingDivider` false when the group is first/last)
- Toggle items (block/mute/favorite) are plain `Menu.Item`s: the title flips with state and the icon uses
  `getStateLoadingIcon`. A toggle whose title must stay fixed (Photographing, Needs Photographer) shows
  state with a check-mark leading icon and the `commonStyles.surfaceVariant` row highlight. Do NOT use
  `SelectableMenuItem` (right-justified check) outside filter/sort/picker menus

## Queries / Mutations

- Query keys are defined once per domain in `src/Queries/<Domain>/<Domain>CacheKeys.ts`; queries, mutations and
  reducers import from it. Where invalidation is allowed, the key list is a function in that file
  (`getQuartermasterCacheKeys`). `src/Helpers` holds no key lists
- NEVER hardcode query keys: no endpoint string literal in a reducer, component or screen
- Every query wrapper (`useTokenAuthQuery`, `useOpenQuery`, the pagination and public variants) takes a required
  `schema` (`FooSchema`, `z.array(FooSchema)`, `z.string()`). A typed `apiPost`/`apiGet`/`apiDelete` whose response
  the app reads passes `{schema}` in its config. A response that doesn't match throws `ResponseValidationError`
- Every control that triggers a mutation must be disabled while it is in flight. This is a
  reliability requirement, not polish: the app runs on a high-latency, lossy ship network,
  and a re-tappable button during a write produces duplicate posts/messages (see #533,
  details in `docs/conventions/data/cache-and-state.md` under "Mutation In-Flight State")
  - Formik forms: submit handler MUST `await mutation.mutateAsync(...)` if it's `async`.
    An `async` handler that fires `mutation.mutate()` without awaiting it hands `isSubmitting`
    back to Formik on the wrong tick and re-enables the button mid-request
  - Everything else (menu items, swipeables, header buttons): explicit
    `disabled={mutation.isPending}`. A loading icon alone does not block a second tap.
  - Batch operations: track a local `busy` flag around the batch, separate from any
    `setRefreshing` call (that drives the parent list's pull-to-refresh, not this control)
- For toggle-style controls backed by a cache reducer (favorite/mute/pin/etc.), the reducer
  call goes BEFORE `mutation.mutate()`, with a rollback + invalidate in `onError` — see
  `docs/conventions/data/cache-and-state.md` under "Optimistic Cache Updates"

## ScrollingContentView

- ALWAYS pass `isStack` explicitly. `isStack={true}` for any screen under a navigation header (nearly all of them); `false` only for headerless screens (OOBE welcome, location, pre-registration). Put `padTop` on the first `PaddedContentView`. See `docs/Code Notes.md`, "ScrollingContentView `isStack`"

## Keyboard Avoidance

- `AppView` has no global keyboard handling (removed, see issue #573). A plain scrollable form needs nothing — `ScrollingContentView` already handles it. A screen with a fixed composer/button below a form or list (`ContentPostForm` below `ScrollingContentView` or a chat `ChatList`) needs a local `KeyboardAvoidingView` (`behavior='padding'`, `automaticOffset`) wrapping both as flex siblings — see `docs/Code Notes.md` under "Keyboard Avoidance" for the pattern and reference screens.
- Do NOT use `KeyboardStickyView` / `useKeyboardChatComposerInset` for a composer pinned above the bottom tab bar — confirmed broken for that layout (details in `docs/Code Notes.md`).

## Code Smells

- NEVER disable ESLint validation such as `eslint-disable-next-line react-hooks/exhaustive-deps`
- Do not remove comments unless they are no longer relevant or are being updated
  - Rewording or re-wrapping a comment to satisfy a lint rule is allowed and is not removal. E.g. `jest/no-commented-out-tests` flags any comment line that starts like `it (` or `test (`, so re-wrap the line so it starts with a different word. Keep the meaning; don't disable the rule
- New or altered functions must have docstrings. Omitting props is OK.
- Docs, docstrings and comments describe the outcome: what something is for and what must stay true. Do not explain
  the implementation
- Do not list what the code lists (enum cases, menu items, branches). Describe the group, with one real example if it
  helps. Adding a case must never require a doc edit
- Before writing or changing a page in `docs/`, read `docs/conventions/structure/writing-docs.md`
- Avoid inline JSX comments (`{/* ... */}` inside the returned markup). Put the comment in the component body, above the logic or variable it explains

## Floating Promises

- `@typescript-eslint/no-floating-promises` is lint-enforced in `src/**`. Every promise must be awaited, `void`ed, or `.catch`ed; see `docs/Code Notes.md`, "Floating promises", for which to use
- Do not make an event handler or effect `async` just to satisfy the rule

## Uncaught Errors

- Never `JSON.parse(event.data)` in a socket listener: use `parseSocketMessage(event.data, <Name>Schema)` (`src/Libraries/Network/Websockets.ts`) and handle `undefined`
- Never call `Linking.openURL` directly (lint-enforced): use `useOpenExternalUrl()` (`src/Hooks/UI/useOpenExternalUrl.ts`)
- Global exception and unhandled-rejection logging is installed in `index.js` (`src/Libraries/Logger/ErrorHandlers.ts`); error boundaries log via `logBoundaryError`. See `docs/Code Notes.md`, "Uncaught errors and safety nets"

## Lists

- Implementors of `BaseSwipeable.tsx` must have a `key`
- The row wrapped by a swipeable MUST have an opaque background (e.g. `backgroundColor: theme.colors.background` on its
  `ListItem` style). Without one the swipe action panel shows through the row
  - `ListItem` spreads its props after its own styles, so a `style` you pass replaces its default right padding. Add
    `...commonStyles.paddingRightSmall` to that style, or the right padding no longer matches the left

## Logging

Use `createLogger` rather than `console.log`

## Reducers

- Never mutate state within a reducer
- Cache reducers (`src/Hooks/<Domain>/use<Domain>CacheReducer.ts`) are how a mutation's effect
  reaches the UI. Use the page helpers in `src/Libraries/CacheReduction.ts`; judge every cached
  query on its own `queryKey[1]` params before writing to it; treat a filter param like
  `?favorite=true` as defining membership, not just a field. See `docs/conventions/data/cache-and-state.md`
- Pure rules (membership, position, counts) live in `src/Libraries/<Domain>/<Domain>CacheReduction.ts` with unit
  tests in `__tests__/unit/`; the hook only finds queries and calls them
- Cancel in-flight queries only through `cancelQueriesWithData` (never a bare `cancelQueries`). An insert or removal
  in a paginated list adjusts `paginator.total` with `adjustPaginatorTotal`
- The mutation hook (`onMutate` / `onSuccess` / `onError`) calls the reducer, not the component. Components call
  `mutate()` and keep only their own concerns (close menu, navigate). Add what the reducer needs to the variables
- Invalidation is an escape hatch for rollback and desync, never a success path. Allowed on a success path only
  for the cases in `docs/conventions/data/cache-and-state.md`, each with a comment naming which

## Components

- Components must be pure

## Styles

- All styles come from `useStyles()` (`commonStyles`, `styleDefaults`, `screenOptions`); definitions live in `StyleProvider.tsx`. There is no separate static style library.
- Never pass an array to `style`; merge once into a single object via `StyleSheet.create({foo: {...commonStyles.a, ...commonStyles.b}})`. Array styles allocate a new array every render and must be flattened each time; a merged `StyleSheet.create` object is a single stable reference.
- Component-specific styles: fully static ones go in a module-scope `StyleSheet.create` outside the component; styles depending on `commonStyles`, theme, or props are built inside the component with `StyleSheet.create` wrapped in `useMemo` keyed on those inputs, so style references stay stable for memoized children.
- Color values needed outside React (foreground services) come from `getTheme()` in `#src/Styles/Theme`.

## Enums and Structs

- No TS `namespace`s (lint-enforced). `src/Enums` and `src/Structs` hold only types and enums, so they can be generated
  from Swiftarr
- Helper logic for an enum or struct goes in `src/Helpers/{Enums,Structs}/<File>Helpers.ts`, mirroring the source file,
  as one `<Name>Helpers` object per type: `FezTypeHelpers.isLFGType(x)`
- Helpers are plain functions, not hooks, because non-React code calls them. Use a `useX` hook (see Hooks) only for
  logic that needs React state

## Text Size

- No numeric `fontSize` literals outside the style and theme files: use the theme, `useStyles()` or `useTextScale().toToken`
- `styleDefaults.fontSize` is for text only; icons beside text use `styleDefaults.iconSizeSmall`
- Text containers use `minHeight`, not `height`
- Chrome and single-line controls go in `CappedTextScope`; badges use `AppBadge`, chips `AppChip`, helper text the
  `HelperText` wrapper, list rows `BaseListItem`. See `docs/architecture/interface/text-scaling.md`

## Swiftarr Structs

- Swiftarr structs are generated from Swiftarr's Swift DTOs into `src/Structs/*.generated.ts`: an interface plus a zod
  `<Name>Schema` each. Never edit a generated file and never hand-write a Swiftarr struct
- Configure in `specs/SwiftarrStructs.json` (source repo/ref, enum mapping, overrides, Tricordarr-only `localFields`),
  then run `npm run codegen:structs` (`--ref=<sha|branch|tag>`, `--repo=owner/name`, `--swiftarr-dir=<path>`,
  `--check`)
- Import structs and schemas from the hand-written modules (`ControllerStructs`, `AdminControllerStructs`,
  `SocketStructs`), never from `*.generated` (lint-enforced). Those modules hold only re-exports and Tricordarr-only
  types; a Tricordarr-only type that gets validated is written schema-first with `z.infer`
- Enums stay hand-written in `src/Enums`. The generator warns when an upstream case is missing; add it, since an
  unknown enum value fails validation
- Schemas validate the wire shape only: no transforms, defaults or preprocessing. Dates stay ISO8601 strings
- See `docs/Code Notes.md`, "Swiftarr structs and validation"

## Navigation

- Open every screen by path: `useOpenPath()` with an `AppPaths` builder (`openPath` outside a component). Never call `push`, `navigate`, `replace`, `popTo` or `dispatch` with a screen name, never pass a screen name as a prop, and never dispatch `StackActions` / `CommonActions` (lint-enforced; the navigation plumbing in `.eslintrc.js` is the only exception). A screen no link may open gets `internal: true` in the route table. See `docs/conventions/navigation/navigation.md`, "Navigating by path"

## Route Params

- Every route param is a primitive that can live in a URL (string, number, boolean, string enum). Never an object or an
  array of objects: pass the ID and let the screen load it by that ID with `LoadGateView`
- A caller holding the object seeds the query cache before navigating, through the domain's cache reducer
  (`primeHeader`, `primeFezDetail`, `primeEventDetail`, `primeAnnouncement`, `primeReportPreview`), marked stale so
  the screen still refetches. Cache writes live in reducers only; never add a standalone writer hook
- Several user IDs go in one param as `joinUserIDs(...)` (`src/Libraries/Users/UserIDList.ts`)
- Secrets (tokens) never go in a param: hold them in memory (`src/Libraries/Account/PendingSignIn.ts`)

## Responsive Layout

How it works: `docs/architecture/interface/layout.md`.

- Never call `useWindowDimensions` / `Dimensions.get` in screens or components. Use `useFormFactor()` or `useStyles().layout`. (Lightbox is the one existing exception.)
- Non-tablets (phones) are always `compact` at any width or orientation; a foldable unfolded to tablet size is a tablet. Phones are locked to portrait (iOS `Info.plist`, Android `MainActivity`); tablets rotate. Use `useFormFactor()`, never device checks (`DeviceInfo.isTablet`, `Platform.isPad`) in screens.
- Never hardcode `maxWidth`. Use `commonStyles.contentColumn*` / `postImage` / `messageBubble`.
- `AppView` wraps content in a centered column by default. Opt out with `contentWidth='full'`; use `contentWidth='wide'` for card lists.
- Grids compute `numColumns` from `layout.gridMinItemWidth` and remount with a `key` when it changes. A grid takes its `key`, `initialScrollIndex`, `onViewableItemsChanged` and `viewabilityConfig` from `useGridScrollAnchor(numColumns)` (`src/Hooks/List`) so the remount keeps the user's place.
- Screens consume `useShellLayout()` decisions, never width thresholds.
- A fixed sibling of a `ScrollingContentView` (a composer, say) wraps itself in `ContentColumnView`. A scroll view takes the column cap over so its scroll bar sits at the window edge, which leaves its siblings uncapped. `ContentColumnView` renders as a plain View wherever the column is already capped.
- Contained surfaces (bottom sheets, menus) wrap their content in `FormFactorWidthProvider` with their measured width, so `useFormFactor()` and the responsive `useStyles()` entries inside them follow the surface, not the window. The shell hooks (`useNavChrome`, `useShellLayout`) always read the window.

## Hooks

- No conditional hooks
- New hooks named after the struct. `FezData` => `useFezData`

## Patches

- Regenerate with `npx patch-package <package>`
- Before regenerating, remove build artifacts from the package in `node_modules` (e.g. `android/{.gradle,build}`) or the patch will include binaries

## Notification Events

- Edit only `specs/NotificationEvents.json`; never edit `*.generated.*` files
- Never import from a `*.generated` TS file (lint-enforced); import `NotificationTypeData` from `#src/Structs/SocketStructs`, which re-exports it
- After changing it, run `npm run codegen:notifications`
- Every `NotificationTypeData` value must be in `events` or `unposted`
- Every entry needs a `title` and a `doc` string; the `doc` becomes the doc comment on the TS and Swift enum cases
- The TS and Swift `NotificationTypeData` enums are generated from the JSON, so a new type needs no hand edit on any platform

## Commits

- Every commit an agent writes MUST carry agent attribution: a `Co-Authored-By` trailer naming the agent and model, e.g. `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. This applies to every agent-made commit, small or mechanical ones (version bumps, merges, fixups) included.
- NEVER commit screenshots or screen recordings (png, jpg, gif, webp, mp4, mov) that demo or prove a feature or fix. They bloat the repo permanently. Keep them out of the working tree (use the scratchpad or `/tmp`), and report results as text in the PR description or a PR comment. Only commit images the app itself ships as assets (`src/Assets`, native resources) or docs that genuinely need an illustration. Before pushing, check `git diff --name-only origin/main...HEAD` for stray media
