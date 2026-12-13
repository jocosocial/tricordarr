# Responsive Layout (Tablet Support)

Design record for [#556 Tablet Support](https://github.com/jocosocial/tricordarr/issues/556). Covers form-factor detection, re-usable responsive styles, the content column, and the phased plan. Web layouts are not in scope yet, but the design leaves room for them.

**Status:** Approved for Phase 0–2. Phase 3 (shell chrome) is implemented per §7, pending on-device verification. The tablet chrome is the **docked navigation rail** (§7.1): a Home Assistant style rail, 56pt collapsed and 256pt expanded, holding every drawer destination (each opens as a top-level place in a hidden More tab, §7.2), with a pinned footer of Help Manual, Settings, Notifications and Account, labelled section bands that keep icons still between states, a swipe that follows the finger, and the content reflowing beside it. Earlier designs (the 80pt overlay rail, the tablet drawer experiment) are summarized in §7.5 and are gone from the code. Phase 4 and web are later.

---

## 1. Problem

The app already ships to iPad (`TARGETED_DEVICE_FAMILY = "1,2"`, all four orientations, no `UIRequiresFullScreen`), so Split View and Slide Over are live today. Android has no orientation lock and `configChanges` covers resizes. Yet nothing in `src/` is width-aware:

- `styleDefaults` is module-scope constants; `createCommonStyles(theme)` depends only on theme.
- The only dimension reads are the Lightbox pager (`useWindowDimensions`) and two menu-height clamps (`Dimensions.get`).
- No `isTablet` / `isPad` / `maxWidth` anywhere.

Every width complaint in #556 has one root cause: **containers are `flex: 1` / `width: '100%'` and content sizes to its container.** `AppScaledImage` (photostream, post images), Paper `Card.Cover` (Today header, fixed 195pt height), `MessageView` bubbles, `ScheduleItemCardBase`, `UserProfileView` cards, the `MapScreen` image — all stretch because nothing above them stops.

`AppView` is the universal choke point: ~249 screens, already owns safe-area and chrome logic, wraps every checkpoint and static fallback.

### Prior art

**Bluesky** (`~/Projects/public/social-app`) shipped native tablet support in October 2026: `cf06a23dc` "[Tablet] adapt layout and navigation to tablet windows", `9af1cb0bb` "[Tablet] add adaptive native popovers and contained dialog sizing", `84074d620` "[Tablet] support tablets in all builds", plus follow-up fixes through `b00895dca`. Before that, iPad was unsupported and every native breakpoint evaluated to `false`. Their design and ours converge on the main decisions; the differences are called out inline below with a "Bluesky:" tag. What transfers:

- Width is measured from the app window, never the device. `breakpoints.native.ts` subscribes to `Dimensions` **width only** via `useSyncExternalStore`, so a height-only change (keyboard) is not a breakpoint change. `IS_IPAD` (`Platform.isPad`) exists only for quirks: `scrollsToTop`, dialog measurement, popover adaptation.
- One constant + one predicate: `CENTER_COLUMN_WIDTH = 600` and the pure, unit-tested `shouldCenterNativeTabletContent({gtMobile, isWithinDialog, isWithinSplitView, isWithinOffsetView, disabled})` in `breakpoints.shared.ts`.
- The cap lives on the scroll container's `contentContainerStyle` (`Layout.Content`, `List`), not a wrapping View, so gutters stay inside the scrollable viewport and system scroll indicators sit at the window edge.
- Every centering primitive provides and reads `ScrollbarOffsetContext {isWithinOffsetView}` so nested centers don't double-apply.
- Contained surfaces (dialogs, sheets, composer) provide `BreakpointWidthContext` with their measured width; `useBreakpoints()` reads `containerWidth ?? windowWidth`.
- Shell chrome is chosen inside the tab navigator's custom `tabBar`: `NativeTabBar` returns a left sidebar when `gtMobile`, `null` on auth surfaces, else the bottom bar. See §7.1.
- Drawer destinations (Feeds, Lists, Bookmarks, Settings) became hidden `Tab.Screen`s over the shared `commonScreens()` registry so the sidebar can select them with real active state.
- Two hook tiers: generic `useBreakpoints`, and shell-specific `useLayoutBreakpoints` so screens never hardcode shell thresholds. On native `rightNavVisible` and `centerColumnOffset` are forced `false`.
- `FAB` returns `null` on `IS_NATIVE && gtMobile`; compose moves into the sidebar.
- Images sized by container width with aspect-ratio caps.

What Bluesky still does not do on native: a `medium`/`expanded` distinction (one threshold at 800), a labelled wide sidebar (every iPad gets the 80pt icon-only "minimal" variant since `leftNavMinimal` is `<= 1300`), or master/detail (`MessagesSplitViewLayout` still bails with `!IS_WEB`).

**Cephalopod** (desktop Twitarr client) models the end state for wide layouts: persistent left nav, photostream as a square grid, centered schedule day picker.

---

## 2. Decisions

| # | Decision | Choice |
|---|---|---|
| 1 | Primary signal | **Window width class** (Material size classes), measured at runtime, **on a tablet**. A device that is not a tablet is always `compact` (Decision 16). |
| 2 | Column widths | `contentMaxWidth = 640` (reading), `contentMaxWidthWide = 840` (card lists). Starting constants; tune on device. |
| 3 | Content column injection | **Default-on in `AppView`** with `contentWidth='full'` opt-out. Scroll containers that allow it cap via `contentContainerStyle`; a wrapping View is the fallback. Also provide a standalone `ContentColumnView` for use inside KAVs and list headers. |
| 4 | Shell chrome | **The docked rail** (§7.1). On a tablet device at `medium`/`expanded` there is no bottom bar and no modal drawer. A rail sits beside the content: 56pt of icons collapsed, 256pt with labels expanded, the hamburger in its header toggling between them. Compact (and any phone) keeps the bottom bar and the existing modal drawer. `NavChrome` is `'bottomBar' \| 'rail'`, decided by `getShellLayout` in `src/Libraries/Layout/ShellLayout.ts`. The tablet drawer chrome and the original 80pt overlay rail were dropped on user decision (§7.5). |
| 5 | Design record | This document. |
| 6 | `medium` lower bound | **600** (Material). An iPad mini in portrait (744) is `medium`. Bluesky's single 800 cutoff is not followed. Between 600 and 720 the rail shows but the 640 cap does nothing, which is harmless. Still confirm on an iPad mini simulator before Phase 0 lands. |
| 7 | Rail expansion | Rail chrome only. The hamburger **docks** the rail open (56pt to 256pt, animated 180ms, no animation under reduced motion) and the content reflows beside it: no overlay, no scrim. The state is a **persisted per-device preference** (`userPreferences.navRailExpanded` in the app config), collapsed by default. Navigating never collapses it. §7.1. |
| 8 | FABs | Per-screen create FABs stay on tablet, unchanged. There is no shell-level FAB switch (the planned `showFab` was not built, since nothing hides them). |
| 9 | Drawer destinations | **A hidden More tab on the rail chrome; compact unchanged.** Each in-app drawer row is a top-level place, like a Home Assistant panel: pressing it resets the hidden More tab's stack to exactly that screen (no Back button to Today at the root; deeper pushes work inside it) and the row highlights while it is the More stack's root, with no main tab highlighted. Pressing the current root acts like a tab re-press. Compact (bottom bar) keeps the deep-link push onto Today's stack. The More tab was once dropped and then reinstated (§7.5). §7.2. |
| 10 | Column borders | **Removed.** The hairline lines at the column edge showed on every screen and ran over the warning banners. The column is otherwise unchanged. §4.4. |
| 11 | Bottom safe-area inset | **Content runs under it** where there is no bottom bar (the rail chrome), instead of an opaque padded strip. Scroll containers pad their content, bottom-pinned UI sits above it. Compact is unchanged. §7.3. |
| 12 | Rail contents | **Every drawer destination**, as icon rows: the Main tabs first, then each drawer section, a 24pt band between sections (a hairline, labelled with the section title when expanded; no band above the first section). One vertical-only scroll view. Rows are 40pt tall, 48pt wide collapsed and 248pt expanded, with a 4pt margin. §7.1. |
| 13 | Rail header, footer and chrome color | The rail's header block is exactly a stack header tall (hamburger; the app title when expanded) and its hairline lines up with the one under every screen header. A fixed footer holds Notifications and Account, which open the same menus the Today header has on phones (so the Today header drops them on the rail chrome). On the rail chrome the rail **and** the stack headers use `elevation.level2`, with no header shadow, one hairline under the header and one on the rail's right edge. Phones keep their headers. §7.1. |
| 14 | Tablet push animation | On the `rail` chrome a pushed screen slides in a short way (60 to 80pt) while it fades in, instead of the full-width slide; back reverses it and the iOS back swipe still works. Switch: `TABLET_PUSH_ANIMATION` (`'slideFade' \| 'none'`) in `src/Libraries/Layout/Transitions.ts`. Phones are unchanged. §7.4. |
| 15 | Rail swipe | **On the rail chrome the rail itself is swipeable** (§7.1): dragging it right expands, left collapses, the width following the finger, snapping on release by position or fling and persisting like the hamburger. The content's left edge is deliberately not used, because the iOS stack back swipe owns it. |
| 16 | Phones are always compact | **A non-tablet uses the phone layout at any window width and orientation.** Explicit user decision: a rotated phone (a Pro Max at 932) gets no content column, no card cover change, no extra grid columns, no Today two-column and none of the tablet variants of ScheduleHeader, MapScreen, UserProfileView or ShellSwitch; bottom sheets and menus cannot classify above `compact` on a phone either. **Phones are locked to portrait; tablets rotate freely** (explicit user decision). iOS: `Info.plist` lists portrait only for iPhone (`UISupportedInterfaceOrientations`) and all four for iPad (`UISupportedInterfaceOrientations~ipad`; no `UIRequiresFullScreen`, so Split View works). Android: the manifest cannot split by device, so `MainActivity` sets `requestedOrientation` to portrait when the physical display's smallest side is under 600dp and to unspecified otherwise, measured exactly as React Native measures `Dimensions.get('screen')` (`defaultDisplay.getRealMetrics`) so native and JS always agree (not `smallestScreenWidthDp`, which follows the app window and shrinks in split screen), in `onCreate` and `onConfigurationChanged` (a fold or unfold arrives there; the 600 is `ANDROID_TABLET_MIN_SMALLEST_SIDE`). A **foldable unfolded to tablet size counts as a tablet**. "Tablet" is one rule (`isTabletDevice`, `src/Libraries/Layout/TabletDevice.ts`): iOS is the iPad idiom (`DeviceInfo.isTablet()`, fixed); Android is the smallest side of `Dimensions.get('screen')` being at least 600dp, re-evaluated on every Dimensions change so a foldable flips when it unfolds or folds. The clamp is applied once, in `createFormFactor` (`clampWidthClass`), which `withContainerWidth` also goes through. |

---

## 3. Form factor model

Form factor is **tablet or not × window width class**. Width is measured and reactive. A non-tablet is always `compact` (Decision 16); the tablet flag is reactive on Android, where a foldable can become one.

```ts
type WidthClass = 'compact' | 'medium' | 'expanded';
// compact  <  600
// medium   600–839
// expanded >= 840
```

| Device / state | Width class |
|---|---|
| Every iPhone (portrait; landscape is locked out) | compact, always (Decision 16) |
| Android phone (smallest side under 600dp; portrait-locked) | compact, always |
| Foldable folded / unfolded to 600dp or more | compact / medium or expanded by window width |
| iPad 1/3 Split View, Slide Over | compact |
| iPad 1/2 Split View | compact or medium |
| iPad mini / Air / 11" portrait (744–834) | medium |
| iPad 13" portrait (1024), any iPad landscape | expanded |
| Pixel Tablet, Galaxy Tab portrait | medium / expanded |

Note on phone landscape: an iPhone Pro Max in landscape is 932pt wide, which `getWidthClass` alone would call `expanded`. It is not: `createFormFactor` clamps the class to `compact` whenever `isTabletDevice` is false, so a rotated phone shows the portrait phone layout stretched across the width (no centered column, no rail, no extra columns). Phones cannot reach landscape at all: they are locked to portrait (Decision 16), so this only matters to the layout code's safety.

Note on the `medium` lower bound (Decision 6): Material puts it at 600 and that is the choice. Bluesky's practical tablet cutoff is 800, which would make an iPad mini in portrait (744) a phone layout; here the mini gets the content column and the 80pt rail. The mini is still the device to check.

Mapping to the names in the issue: `phone` ≡ `compact`; `tablet` ≡ `medium | expanded`; `web` is the platform axis (`isWeb` from `Detection.ts`), which later combines with `expanded` to produce desktop chrome.

Width classes on top of the tablet flag, rather than `isTablet()` alone, is what makes Split View and rotation correct for free on a tablet.

---

## 4. Architecture

### 4.1 `FormFactorProvider` / `useFormFactor()`

- `src/Context/Providers/FormFactorProvider.tsx`, `src/Context/Contexts/FormFactorContext.ts`.
- Backed by a width-only subscription to `Dimensions` (`useSyncExternalStore`, as in Bluesky's `breakpoints.native.ts`), not `useWindowDimensions()`, so a height-only change such as the keyboard never re-evaluates the class. Orientation comes from the same store. The context value changes only when the class or orientation flips, not every pixel.
- Classification is a pure function `getWidthClass(width)` in `src/Libraries/Layout/FormFactor.ts` so it can be unit-tested without React. `createFormFactor` then clamps the class to `compact` when the device is not a tablet (`clampWidthClass`), and `withContainerWidth` goes through it, so nothing downstream (`useShellLayout`, `createLayout` in `StyleProvider`, `select`, `ContentColumn`) can see a wider class on a phone.
- "Is a tablet" is the pure `isTabletDevice` rule in `src/Libraries/Layout/TabletDevice.ts` (iPad idiom on iOS; smallest `screen` side >= 600dp on Android), read through `getIsTabletDevice()` in `WindowSize.ts`. `getCurrentNavChrome` (used outside React by the linking config) uses the same function and clamp.
- **`FormFactorWidthContext`** (`number | undefined`): contained surfaces provide their measured width through `FormFactorWidthProvider`, which also rebuilds `useStyles()`'s responsive entries (`commonStyles`, `layout`) for the surface when its class differs from the window's (`MeasuredBottomSheetView` inside each sheet, and `AppMenu`; `BottomSheetProvider` cannot, because it sits above every sheet and the width is only known once the sheet measures; there is no Paper Dialog or RN Modal in `src`, so no dialog or modal content needs it); `useFormFactor()` classifies against `containerWidth ?? windowWidth`. Without this a 640 column would center itself inside an 800-wide sheet. Bluesky: `BreakpointWidthContext`.
- The context is flip-only: it carries no `width` or `height`, so a resize inside a class, or a height-only change like the keyboard, re-renders nothing. The store snapshot is a small int (class × orientation × tablet flag, with the class already clamped), so a foldable unfolding re-renders and a phone resizing does not. All `Dimensions` access lives in `src/Libraries/Layout/WindowSize.ts`, used only by `FormFactorProvider` and `useAvailableWidth()`.
- Pixel consumers (column width for grids, the map) use `useAvailableWidth()` (`src/Hooks/Layout/useAvailableWidth.ts`): the container width if a `FormFactorWidthContext` is provided, else the window width from a width-only store. It re-renders on every width change, never on height-only changes. `useColumnWidth` and `PhotostreamScreenBase` use it.
- `isLandscape` comes from `Dimensions.get('screen')`, so it describes the device, not the window. In Split View it can be true while the window is portrait-narrow. Nothing consumes it for layout; anything that later needs window orientation must derive it from the window.
- Exposes:

```ts
interface FormFactorContextType {
  widthClass: WidthClass;
  isCompact: boolean;
  isMedium: boolean;
  isExpanded: boolean;
  isPhoneLayout: boolean;      // compact
  isTabletLayout: boolean;     // medium | expanded
  isLandscape: boolean;        // device orientation (from the screen, not the window): a quirk flag, not for layout
  isTabletDevice: boolean;     // iPad, or Android screen >= 600dp smallest side (incl. unfolded foldable). widthClass is always compact when false
  select: <T>(options: {compact?: T; medium?: T; expanded?: T; default?: T}) => T | undefined;
}
```

- Placement in `App.tsx`: directly after `ThemeProvider`, before `NavigationProvider`, so `StyleProvider` (responsive styles) and the navigator tree (shell chrome) can both read it. Not inside `ShellProvider` — that is below `StyleProvider`.
- Naming: `LayoutProvider` (header/footer heights) and `ShellProvider` (UI-primitive state) already exist and keep their roles.

### 4.2 `useShellLayout()`

Shell-specific derived decisions, so screens consume decisions rather than thresholds (Bluesky's `useLayoutBreakpoints` idea). Lives in `src/Hooks/Layout/useShellLayout.ts`.

```ts
interface ShellLayout {
  navChrome: 'bottomBar' | 'rail';                     // see §7; a tablet at medium/expanded gets 'rail', everything else 'bottomBar'
  railExpanded: boolean;                               // the persisted hamburger toggle (userPreferences.navRailExpanded); only meaningful when navChrome === 'rail'
  contentColumn: 'none' | 'reading' | 'wide';          // compact: none, medium: reading, expanded: wide
  supportsSplitView: boolean;                          // Phase 4
}
```

`useShellLayout` and `useNavChrome` read the **window's** form factor, never a contained surface's: the shell belongs to the window, so a menu or sheet on a tablet still reports the rail chrome.

The content-column decision is a pure, unit-tested predicate (Bluesky: `shouldCenterNativeTabletContent`):

```ts
shouldApplyContentColumn({widthClass, isWithinContentColumn, isWithinSheet, isWithinSplitView, disabled})
```

Any `true` among the contained-surface flags, or `compact`, yields `false`. `isWithinContentColumn` comes from `ContentColumnContext` (§4.4).

### 4.3 Responsive styles

The project rule is that all styles come from `useStyles()`. Responsive values follow the same path.

**`styleDefaults` additions**

```ts
contentMaxWidth: 640,             // reading column: chat, forum, Today (single column)
contentMaxWidthWide: 840,         // card lists (schedule, LFG) and two-column layouts (Today split, profile)
gridMinItemWidth: 180,            // performers / photostream cells
imageMaxWidth: 480,               // post images, photostream in single column
messageBubbleMaxWidthRatio: 0.8,  // of the reading column
cardCoverAspectRatio: 16 / 6,     // replaces Paper's fixed 195pt height
```

**`createCommonStyles(theme, formFactor)`**, memoized in `StyleProvider` on `[theme, widthClass]`. One re-create per class change is acceptable; theme switching already does the same.

New `commonStyles` entries, each a single merged object:

| Style | Value |
|---|---|
| `contentColumn` | `{width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center'}`; `maxWidth` undefined on `compact` |
| `contentColumnWide` | same with `contentMaxWidthWide` |
| `contentColumnFull` | `{width: '100%'}` |
| `scrollContentColumn`, `scrollContentColumnWide` | Same caps as `contentColumn` / `contentColumnWide` but without `flex: 1`. Used by `ScrollingContentView`'s `contentContainerStyle` and by `ContentColumnView`. `flex: 1` on a scroll view's content container can shrink the content to the viewport, and on a composer it made it take half the screen. The three `contentColumn*` styles stay for the `AppView` wrapper only. |
| `messageBubble` | `{maxWidth: contentMaxWidth * messageBubbleMaxWidthRatio}` (undefined on compact) |
| `postImage` | `{maxWidth: imageMaxWidth}` (undefined on compact) |
| `cardCover` | `{width: '100%', aspectRatio: cardCoverAspectRatio}` |

**`useStyles().layout`** returns the resolved numbers (`contentMaxWidth`, `gridMinItemWidth`, …) for components that must compute (grid column counts, map width) so they never re-derive thresholds.

### 4.4 `AppView` content column

```ts
interface AppViewProps extends PropsWithChildren {
  disablePreRegistrationWarning?: boolean;
  disableMinAccessLevelWarning?: boolean;
  contentWidth?: 'reading' | 'wide' | 'full';   // default 'reading'
}
```

Banners, warnings, and portals stay full-bleed. On `compact` everything below is a no-op, so phones do not change.

**Where the cap is applied.** Two mechanisms, chosen per container type (Bluesky caps on the scroller's `contentContainerStyle` so gutters remain inside the scrollable viewport and system scroll indicators stay at the window edge; FlashList/LegendList do not allow that):

| Container | Mechanism |
|---|---|
| `ScrollingContentView` (`KeyboardAwareScrollView`, ~198 screens) | `contentContainerStyle` gets `commonStyles.contentColumn*`; the scroll view itself stays full width. Gutters scroll, indicators sit at the window edge. |
| `AppFlashList`, `ConversationListV2` (LegendList), horizontal lists | `contentContainerStyle` only supports padding/background, so the list is wrapped in a `View` carrying `commonStyles.contentColumn*`. Gutters do not scroll on these screens. |
| Non-scrolling children of `AppView` | Wrapped in a `View` carrying `commonStyles.contentColumn*`. |

`AppView` reads `contentWidth` and provides it through `ContentColumnContext`; `ScrollingContentView` and the list wrappers read the context and apply the cap themselves. `AppView` cannot know at render time whether a descendant scroll container will cap itself, because a parent renders before its children. So `AppView` always renders its wrapper `View` and only changes its style: capped by default, full width once a descendant claims the column. `ScrollingContentView` claims it from `useLayoutEffect` through a callback on `ContentColumnContext`, so `AppView` re-renders before paint (no flash, no remount, and the children do not re-render because their element identity is unchanged). With the claim, the scroll view is full width and its system scroll indicator sits at the window edge. Screens whose scroller cannot cap itself (FlashList, LegendList) never claim, so they keep the capped wrapper and a column-edge indicator.

A claim leaves the scroll view's fixed siblings uncapped (on New Seamail the composer spanned the window while the form was centered). Two rules cover it: after a claim, `AppViewColumn`'s context reports `isWithinContentColumn = false` to siblings, and any fixed sibling (`ContentPostForm` already does) wraps itself in `ContentColumnView`.

**Nested-centering guard.** `ContentColumnContext {isWithinContentColumn: boolean}` is provided by anything that applies a cap (`AppView`'s wrapper, `ScrollingContentView`, `ContentColumnView`, the list wrappers) and read by all of them through `shouldApplyContentColumn()`. A `ContentColumnView` placed inside an already-capped `AppView` therefore renders as a plain View. Bluesky: `ScrollbarOffsetContext`.

**Column borders: removed.** The first design drew an absolutely positioned hairline overlay at the column edges (Bluesky: `NativeCenterBorders`). On an iPad it showed on every screen and ran over the full-bleed warning banners (maintenance mode and the like), so the overlay, its two styles (`contentColumnBorders*`) and its tests are gone. The column is the same without it.

Trade-offs accepted:

- Screens that want full width (Map, Day Planner pager, photo grids, future split-view hosts) opt out with `contentWidth='full'` and manage their own layout. Bluesky: `Layout.Screen fullBleed`, `List disableTabletLayout`.
- The chat `KeyboardAvoidingView` pattern is unaffected: the KAV lives inside the column, so the list and `ContentPostForm` are constrained together.
- FlashList/LegendList screens keep non-scrolling gutters; that is the library limit, not a design choice, and can be revisited if those libraries grow `maxWidth` support.
- Scroll indicator insets: screens that set `automaticallyAdjustsScrollIndicatorInsets={false}` or manual `scrollIndicatorInsets` should leave both undefined when the column is active, so the system positions the indicator at the window edge.

### 4.5 `ContentColumnView` and `ShellSwitch`

- `src/Components/Views/Content/ContentColumnView.tsx` — standalone column (`width?: 'reading' | 'wide'`) for places `AppView` cannot reach: inside a KAV, list headers, modal content. Provides and respects `ContentColumnContext` (§4.4).
- `src/Components/Views/ShellSwitch.tsx` — `<ShellSwitch compact={…} medium={…} expanded={…}/>` for components that need structurally different trees (profile two-column, Today grid, nav chrome). `useFormFactor().select` is the hook form.
- `.web.tsx` file splitting is reserved for the web era; do not introduce it now.

### 4.6 Rules (to be added to `AGENTS.md`)

- Never call `useWindowDimensions` / `Dimensions.get` in screens or components. Use `useFormFactor()` or `useStyles().layout`. (Lightbox is the one existing exception.)
- Never hardcode `maxWidth`. Use `commonStyles.contentColumn*` / `postImage` / `messageBubble`.
- Grids compute `numColumns` from `layout.gridMinItemWidth` and remount with a `key` when it changes, via `useGridScrollAnchor(numColumns)` (key, `initialScrollIndex`, viewability props) so the place is kept. One hook per grid (Bluesky: `useVideoGridColumns`) so items, placeholders, and page-size math share the same number.
- Screens consume `useShellLayout()` decisions, never width thresholds.
- Bottom sheets, dialogs, and menus wrap their content in `FormFactorWidthProvider` with their measured width so content inside them classifies (and gets `useStyles()` responsive entries) against the sheet, not the window.
- Width does not imply pointer/hover. Keep every touch affordance (swipeables, long-press menus) available on tablet layouts.

---

## 5. Issue bullets → changes

| Bullet | Fix | Where |
|---|---|---|
| Today too wide / header image / cards | `contentColumn`; `cardcover` mode gets `aspectRatio` via `commonStyles.cardCover`; two-column card grid on `expanded` only while both columns have a card showing, else one column. Today uses the wide (840) column only while its cards split, and the reading (640) column for a single stack (Phase 2, `shouldSplitTodayColumns`) | `AppView`, `AppImage`, `APIImage`, `TodayScreen` |
| Bottom tab spacing | Clamp `safeAreaInsets.bottom` passed to `BottomNavigation.Bar` on tablet devices (`min(inset, 8)`); verify `useKeyboardVerticalOffset` and `footerHeight` consumers | `AppBottomTabBar.tsx` |
| Photostream 1:1 too wide | `medium`/`expanded`: grid via `AppFlashList numColumns` from `gridMinItemWidth`; `compact`: unchanged. Add `maxWidth`/`maxHeight` to `AppScaledImage` | `PhotostreamScreenBase`, `PhotostreamListItem`, `AppScaledImage` |
| Seamail / Forum too wide | `contentColumn` + `commonStyles.messageBubble` + `commonStyles.postImage` | `AppView`, `MessageView.tsx`, `ContentPostImages.tsx` |
| LFG / Schedule list wide | `contentWidth='wide'`. Two-column (`numColumns={2}`) is deferred: FlashList drops separators with multi-column and `TimeDivider` needs rework (see Phase 2) | `LfgListScreen`, `ScheduleDayScreen`, `ScheduleFlatListBase` |
| Schedule day buttons left-justified | Measure content vs container; centered `flexRow` when it fits, horizontal list otherwise; hide `ScrollShadowView`s when not scrollable | `ScheduleHeaderView.tsx` |
| Performer cards | `numColumns = max(2, floor(columnWidth / gridMinItemWidth))`, fixed at 2 on `compact`; `key` remount on change | `PerformerFlashList.tsx` |
| Deck map | Constrain image width to `min(columnWidth, (availableHeight − chrome) × aspectRatio)`, centered. Overlay and scroll math already derive from `onLayout`. Pinch-zoom is a separate enhancement | `MapScreen.tsx` |
| User profile | Wide (840) column. `compact` keeps the stack; on a tablet layout, once the measured container is at least 760 (`shouldSplitProfileColumns`, `ProfileColumns.ts`), the avatar/byline column (300) sits beside the cards column (flex). It has to be the wide column: the reading column (640) can never reach 760 | `UserProfileView.tsx`, `UserProfileScreenBase.tsx` |

Not in the issue, surfaced by the Bluesky comparison:

| Item | Fix | Where |
|---|---|---|
| Column borders | ~~Hairline left/right borders at the column edge on `medium+` (§4.4)~~ Removed after the iPad trial | n/a |
| FABs | Unchanged on tablet (Decision 8); they only clear the bottom inset (§7.3). Bluesky hides its FAB on native tablets because compose moved into the sidebar; Tricordarr FABs are per-screen create actions, so they stay. | `BaseFAB.tsx`, `BaseFABGroup.tsx` |
| iPad `scrollsToTop` | Already `false` everywhere; keep. Root cause is iPadOS 26 header-tap behavior, [facebook/react-native#56061](https://github.com/facebook/react-native/issues/56061). | `docs/Code Notes.md` |

---

## 6. Phases

### Phase 0 — Foundations (no visible change on phones)

- `getWidthClass()` pure function; `FormFactorProvider` (width-only subscription), `FormFactorWidthContext`, `useFormFactor`, `useShellLayout`, `shouldApplyContentColumn()`.
- `styleDefaults` and `commonStyles` additions; `createCommonStyles(theme, formFactor)`; `useStyles().layout`.
- `ContentColumnContext`; `AppView contentWidth` (it had column borders, since removed); `ScrollingContentView` applies the cap via `contentContainerStyle`; `AppFlashList` / `ConversationListV2` wrapper variant; `ContentColumnView`; `ShellSwitch`.
- Sheets and `AppMenu` provide `FormFactorWidthContext` (`MeasuredBottomSheetView`, not `BottomSheetProvider`).
- Unit tests for `getWidthClass`, `shouldApplyContentColumn`, and `select`.
- Test wrappers updated to mount `FormFactorProvider`.
- `AGENTS.md` rules (§4.6), link this spec from `docs/Code Notes.md`.
- Validate Decision 6 (`medium` lower bound) on an iPad mini simulator.

Size: M.

### Phase 1 — Issue quick wins

Everything in §5 except Today two-column and profile two-column (and the column borders, later removed). Each row is a small, independently reviewable PR on top of Phase 0. Size: M total, S each.

### Phase 2 — Structural layouts

Profile two-column, Today two-column card grid (the left column holds the daily theme and planner, the right the moderator, Twitarr Team, Community Support and app update cards; the screen calls the `useToday*CardShown` hooks once (`useTodayCardsShown`) and provides the result through `TodayCardsShownContext`, which each card decides from; it splits only when both columns have a card, so a normal user gets one column, at the reading width), Schedule/LFG two-column lists with divider rework. Size: M.

**Deferred (intentionally skipped as too complex for the gain):** multi-column FlashList for the Schedule and LFG lists, and the `TimeDivider` / separator rework it requires (FlashList drops separators when `numColumns > 1`). Those lists stay single-column inside the `wide` content column. Revisit only if the wide column proves too sparse on device.

### Phase 3 — Shell chrome (docked rail)

See §7. Size: L. History of the earlier designs is in §7.5.

### Phase 4 — Master / detail (spike first)

Seamail list + chat, Forum category + thread, LFG list + detail on `expanded`. Bluesky's per-screen `layout` wrapper fits, but hosting a second stack in a detail pane under React Navigation needs a design spike. Out of scope for #556; file separately.

### Later — Web

`FormFactorContext` already carries the platform axis; `Detection.ts` keeps `isWeb` / `isMobileWeb`. Web adds `.web.tsx` shell files and a flat navigator over the same screen registry (`CommonScreens.tsx` is already the shared route list).

---

## 7. Shell chrome: the docked rail (Phase 3)

On a phone, and on a tablet at a `compact` width, the app has the bottom tab bar plus the modal drawer behind the header hamburger. On a tablet device at `medium` or `expanded` width it has the **docked navigation rail** (§7.1) and no modal drawer; every drawer destination opens as a top-level place in a hidden More tab (§7.2). `getShellLayout` (`src/Libraries/Layout/ShellLayout.ts`) is the single decision point: `navChrome` is `'bottomBar' | 'rail'`.

### 7.1 The docked rail

Modeled on Home Assistant's sidebar. The tablet chrome (`navChrome === 'rail'`: a tablet device at `medium` or `expanded` width). Nothing overlays: the expanded rail is part of the layout. It is the tab navigator's custom `tabBar` (`AppTabBar`) with `tabBarPosition: 'left'`, which makes React Navigation lay it out as a flex sibling of the scenes. Screens above the tabs on the root stack (setup, Lighter) are outside it and keep the full window. Back from a non-Today tab root goes to Today (`backBehavior: 'firstRoute'`).

**Geometry.** Collapsed 56pt wide, expanded 256pt, each plus the left safe-area inset (`getRailWidth` in `src/Libraries/Layout/NavRail.ts`). Rows are 40pt tall with a 4pt margin on each side and 4pt below: 48pt wide collapsed, 248pt expanded. Icons are 24pt, `onSurface` at 60% opacity. The active row is the primary color on a rounded rectangle of primary at 12% opacity; there is no pill under the icon and collapsed rows have no label. Badges sit on the icon's top-right corner collapsed and at the end of the row expanded, vertically centered on it (Paper's Badge is `alignSelf: 'flex-end'`, overridden). Every row has an `accessibilityLabel` equal to its label.

**Contents.** `useDrawerSections` already builds the drawer's sections with role gating and, on the rail, the Main section of five tabs (`navChromeShowsTabsInDrawer`; the phone's drawer has none, its tabs are in the bottom bar). `buildRailEntries` (`src/Libraries/Drawer/RailEntries.ts`) flattens them for the rail: Main first, one fixed 24pt band between sections (no leading band), identical in every state so icons never shift vertically. The list is a vertical `ScrollView` with no bounce. Row presses are `useDrawerItemPress`: tabs keep tab semantics (scroll to top, pop to top, navigate; `getRailTapAction`), a destination opens in the hidden More tab and highlights its row (§7.2), Lighter and the Twitarr Web UI open as before. Pressing a row never collapses the rail.

**Header.** The top block is exactly a stack header tall: the status bar inset plus `getDefaultHeaderHeight` from `@react-navigation/elements`, called with the same inputs the stack header uses (`useStackHeaderHeight`). The hamburger is in its top-left; expanded, the title "Tricordarr" sits beside it. A hairline under the block lines up with the hairline under each screen header, so the top reads as one continuous line. The privileged alert dot (any Community Support, Moderator or Server Admin badge non-zero) shows on the collapsed hamburger.

**Footer.** Outside the scroll view, above the bottom inset: Help Manual then Settings (pinned here and left out of the scrolling list, rail only; the phone drawer keeps both items; same press as the drawer row, highlighted when it is the More root, testIDs `navigationRailHelp-button` and `navigationRailSettings-button`), then Notifications (the plain bell, with the row's error-colored dot while `totalNewCount` is non-zero, not the `bell-badge` icon, which would draw a second dot; signed-in users only), then Account (the avatar, labelled with the username or "Account"; long press opens the account switcher). They are `NotificationsMenu` and `MainAccountMenu` with a `renderAnchor` prop, so the Today header and the rail footer share one menu body. Those menus navigate through the global `navigationRef` helpers (`push`, `navigate`), not stack hooks, because the rail sits outside every stack. On this chrome the Today header omits both menus (`navChromeHasRailFooter`).

**Chrome color.** On the rail chrome `screenOptions` (`StyleProvider`, which reads `useNavChrome()`) gives every stack header `elevation.level2`, the rail's own color, with `headerShadowVisible: false` and a single hairline `outlineVariant` bottom border. The rail's right-edge hairline starts below the header's hairline (it is on the body under the header, not the whole rail), so the header band is one continuous horizontal bar. Together they read as one L-shaped chrome around the content. Phones keep their existing headers.

**Docking and persistence.** The hamburger flips `userPreferences.navRailExpanded` in the device-wide app config (`APP_CONFIG_V4`, via `updateAppConfig` in `DrawerProvider`), default `false`; a stored config from before this existed revives as collapsed. It is per device and does not depend on the account. The rail's width animates (Reanimated, `RAIL_ANIMATION_MS` 180ms, none under reduced motion), and the scenes beside it reflow every frame.

**Width accounting.** `useRailWidth` returns the settled width (target, not the animated value) and `BottomTabNavigator` publishes it through `RailInsetContext`, so `useAvailableWidth` (grid columns, anything computing pixels) follows the toggle. The width **class** (`FormFactorProvider`) is still the window's: it chooses the chrome, so it cannot also depend on the chrome without a cycle. Content columns are flex layouts capped by `maxWidth`, so they narrow with the scene on their own. The consequence is that an expanded rail on a narrow `medium` window can leave a scene narrower than the class implies.

**Swiping the rail.** The rail itself is the gesture surface: a `react-native-gesture-handler` Pan (`Gesture.Pan()`) on the whole rail, header, list and footer. Dragging right expands, left collapses.

- **Config.** `activeOffsetX` of 10pt either way and `failOffsetY` of 10pt (`RAIL_SWIPE_ACTIVE_OFFSET_X`, `RAIL_SWIPE_FAIL_OFFSET_Y`). The drag only takes over after 10pt sideways, and fails once it has moved 10pt vertically, so the list's vertical scrolling and taps on rows and the footer behave as before.
- **Following the finger.** The rail's width is the existing Reanimated shared value, set on the UI thread: width at the start of the drag plus the finger's travel since the drag took over (so it does not jump by the activation distance), held between 56 and 256 plus the left safe-area inset (`clampRailDragWidth`). Labels are revealed by the width itself, as in the toggle animation (each row's label has a fixed width and the rail clips it), so they follow the finger with nothing extra. The band labels fade in with the width (an opacity interpolated from the same shared value, over the upper half of the travel), so they are coherent mid-drag. The title and the trailing-badge placement still switch with `railExpanded` on release, as they do on a toggle.
- **Snap.** On release `getRailSnapExpanded` decides: a fling faster than 500 pt/s (`RAIL_FLING_VELOCITY`) goes the way it was thrown, otherwise the rail goes to the end it is past the midpoint towards. The snap animation starts on the UI thread the moment the finger lifts, timed by `getRailSnapDuration`: proportional to the distance left (a full travel is 180ms), never slower than the finger was already moving towards the target, and at least 60ms. Only when it lands does a change call `setRailExpanded`, the same persisted path as the hamburger; the effect that animates hamburger toggles sees the width already headed there and does not restart it. Persisting after the motion keeps the re-render and the config write from delaying or interrupting it. Under reduced motion the snap sets the width without animating.
- **Settled value.** `RailInsetContext` and `useAvailableWidth` keep following the settled `useRailWidth()`, which only changes on release, never per frame.
- **Why the rail and not the content edge.** The content's left edge belongs to the iOS stack back swipe. Putting the open/close gesture there would fight it on every pushed screen. The pure rules live in `NavRail.ts` and are unit tested (`TestNavRail`).

**Reserved from Android's Back gesture.** With gesture navigation Android claims roughly the left 24-32dp of the screen for Back, which is inside the rail, so a swipe starting at the edge would go Back instead of dragging the rail. The rail excludes one rectangle from the system gesture (`View.setSystemGestureExclusionRects`, API 29+, no existing dependency exposes it, so it is the native module's `setGestureExclusionRect` / `clearGestureExclusionRect`; iOS no-ops). The system honors at most 200dp of exclusion height per edge, so the rect is one band: the **vertical middle of the rail's scrolling list**, up to 200dp tall, the rail's full width (`getRailGestureExclusionRect`, `NavRail.ts`, tested; `useRailGestureExclusion`). The middle is where a thumb rests when holding a tablet, and it leaves the top (status bar, header) and bottom (footer, navigation bar, system Home gesture) with the system. Elsewhere on the rail's edge a swipe still goes Back. It is in physical pixels of the decor view (dp times `PixelRatio`), follows the settled rail width rather than the animated one, is re-measured on list layout, and is cleared while a root-stack screen (Lighter, setup) covers the tabs (the tabs stay mounted beneath it, and the exclusion is window-wide) and when the rail unmounts.

**Tapping the gutter collapses it.** While the rail is expanded, a tap in the empty strip between the rail and the content column's left edge collapses it (`setRailExpanded(false)`: persisted and animated like the hamburger). No feedback on the gutter. `AppViewColumn` is the choke point: it wraps the column in a full-width View with plain React Native `onTouchStart`/`onTouchEnd`/`onTouchCancel` (`useGutterTapCollapse`). Those observe touches bubbling from children without becoming the responder, so scrolling (including from the gutter), pull-to-refresh, touchables and the iOS back swipe are unaffected; a scroll or swipe cancels the touch, and movement past 10pt (`GUTTER_TAP_SLOP`) is not a tap. This was chosen over an RNGH `Gesture.Tap()`, which on iOS can cancel RN touchables when it activates on touch-up, and over an overlay, which would swallow scrolls. The hit test is pure (`isLeftGutterTap`, `src/Libraries/Layout/ContentGutter.ts`, `TestContentGutter`): the tap's window x minus the container's measured window x, against `(containerWidth - columnMaxWidth) / 2`. Only on the rail chrome, expanded, on a screen whose `AppView` applies the column; `contentWidth='full'` and phones do nothing. Not covered: screens outside `AppView` (OOBE, Lighter, modals, the Lightbox) and a `ContentColumnView` used outside any `AppView`.

The rail chrome has no modal drawer, so nothing opens by dragging from the screen edge. The phone's modal drawer opens by its hamburger only; edge swiping stays off there too.

### 7.2 Drawer destinations: the hidden More tab

Bluesky gives rail items real active state and back-stack behavior with four hidden `Tab.Screen`s, each a `SecondaryTabNavigator` over the shared `commonScreens()` registry. For Tricordarr's ~24 drawer rows we use one hidden "More" tab hosting a stack of the destination screens. Each drawer destination is a top-level place, like a Home Assistant panel, with its own highlight and no Back to Today.

**Scope.** The rail chrome only (`navChromeUsesMoreTab`). Compact (`bottomBar`) is exactly as before: a drawer row opens its deep link and pushes onto Today's stack, which stays highlighted.

**The tab.** `MoreTab` (`BottomTabComponents.moreTab`) is a `Tab.Screen` in `BottomTabNavigator` over `MoreStackNavigator`, which hosts `MainDestinationScreens` (the drawer destinations that live beside Today in the Main stack, shared with `MainStackNavigator`) and `CommonScreens`, with the shared `screenOptions` (so the tablet slide-fade push and the tinted header apply). It is never listed: `getTabBarItems` and `getVisibleTabState` (`TabBarItems.ts`) leave it out, so neither the rail's Main section nor the phone bottom bar shows it. `backBehavior` stays `'firstRoute'`: on Android, Back inside a destination pops its stack first, and at a More root goes to Today.

**Mapping.** Each in-app `DrawerItem` carries a typed `target` (`DrawerTarget`: More stack route name plus params), from the pure table `DRAWER_TARGETS` in `src/Libraries/Drawer/DrawerTargets.ts`, keyed by item key and checked against `MoreStackParamList`. A unit test asserts that every destination for a fully privileged user has one and that it names the same screen the row's deep link resolves to. Rows are told apart by route (Performers vs Performer Profile, Puzzle Hunts vs Manage Puzzle Hunts, Your Profile) or by the params that define them (Favorite Users is `UsersListScreen` with `mode: 'favorite'`); `drawerTargetMatchesRoot` compares the route name and the params the target defines. Lighter and the Twitarr Web UI have no target and open as before; Lighter covers the shell and the web UI opens externally.

**Pressing a row** (`useDrawerItemPress`, then `useOpenMoreTarget`; pure rule `getMoreTapAction`):

- A destination that is not the More root, or the More tab is not focused: `tabPress` is emitted for the More tab first (so `useBlockTabPress` guards apply), the More stack is reset to `[target]`, and the tab is focused. If the tab has not mounted yet (tabs are lazy) it opens with the destination as its only route.
- The destination that is already the root while More is focused acts like a tab re-press (mirrors `getRailTapAction`): at the root it sets `scrollToTopIntent` on that screen (a screen that does not consume it ignores it), deeper it pops to top.

**Highlighting.** The source is the tab navigator's own state, which `AppTabBar` publishes through `TabBarPropsContext`: `getMoreTabStatus` reads the first route of the More stack (or, before the stack mounts, the `screen`/`params` it is about to open). `useDrawerTabs` exposes it as `moreRoot` only while the More tab is focused, `buildDrawerSections` sets `active` on the destination whose target matches, and the rail draws `active`. No main tab is focused then, so none highlights. The rail footer's Settings is the same `settings` item, so it highlights when Settings is the More root.

**Account menu.** Your Profile and Settings in `MainAccountMenu` correspond to drawer destinations, so on the rail they go through `useOpenMoreTarget` too (and highlight). Manage Account, Login, Register, Switch Account, Help and every Notifications item keep their behavior.

**Chrome flips.** Split View or rotation can change the rail to `bottomBar` while the More tab is focused, where the bar has no button for it. `useLeaveMoreTabOnBottomBar` (run by `AppTabBar`) then focuses Today and **pushes the More root destination onto Today's stack**, so the screen they were on is still in front, with a Back button and Today highlighted beneath. Anything deeper in the More stack is dropped. The user is never stranded on a hidden tab. While it happens, `getVisibleTabState` keeps the bar from indexing a route it does not draw. Flipping back to the rail leaves the More stack as it was, with Today focused.

**Deep links.** A destination has one home on the rail. A link whose resolved screen is exactly a drawer destination (same route and defining params as its `DRAWER_TARGETS` entry; `/favorites` carries no `mode`, which `UsersListScreen` reads as `favorite`, so that default is applied) opens in the More tab with the stack reset to it, highlighted, like a rail press. The choke point is the linking config in `NavigationProvider`, which every link passes through (cold start, link while running, notification tap, `linkTo`): `getStateFromPath` rewrites the resolved state to the More tab's, so a cold start hydrates from it, and `getActionFromState` turns it into the rail's reset-and-focus (`getOpenMoreActions`). The in-app opener (`openAppUrl`) pushes some routes directly, so it checks the same pure rule (`DrawerLinkRedirect.ts`) first. The chrome is read when the link is dispatched (`getCurrentNavChrome`: window width and device). Not redirected: links to specific content (a thread, a profile by id, a seamail, a settings sub-page), which still resolve into their tab's stack, in-app pushes by code (a tapped username), and every link on the bottom bar chrome. Not emitted for a link: the `tabPress` event the rail sends, so a `useBlockTabPress` guard does not see a link.

**Explicit decision: only the More root is carried over on a flip.** When the window flips from the rail to the phone layout while the More tab is focused, only the More root destination is carried over to Today's stack; anything pushed deeper in the More stack is dropped. This is deliberate. The case is rare (resizing Split View while deep inside a drawer destination) and not worth the complexity of carrying the whole stack across navigators.

### 7.3 The bottom safe-area inset on the rail chrome

On a tablet there is no bottom bar to cover the home indicator. `AppView` used to add `paddingBottom: insets.bottom` whenever there was no tab bar, which painted an opaque strip of background at the bottom of every screen. `getScreenBottomInset` (`src/Libraries/Layout/BottomInset.ts`) now splits the cases:

| Case | Padding strip | Content clears the inset itself |
|---|---|---|
| Above a bottom tab bar (compact tabs) | No | No (the bar covers it) |
| `bottomBar` chrome, outside the tabs (setup, Lighter on a phone) | Yes, as before | No |
| `rail` chrome | **No** | Yes |

In the last case `AppView` provides the inset through `ScreenBottomInsetContext` and the screen runs to the window edge. Consumers:

- `ScrollingContentView`, `AppFlashList`, `ScheduleFlatListBase` and `AppScrollView` (a new plain `ScrollView` wrapper, used by the settings screens that had a bare one) add it as bottom content padding, so the last row rests clear of the home indicator and scrolls under it. `ScrollingContentView` takes `clearBottomInset={false}` for the three screens that pin a `ContentPostForm` under it.
- `ContentPostForm` (the composer) pads the inset while the keyboard is hidden and none while it shows. The surrounding `KeyboardAvoidingView` rests the composer on the keyboard, and the inset is under the keyboard then. Lists above a composer (`ChatList`) add nothing: they are not at the screen edge.
- `BaseFAB` lifts by the inset; `BaseFABGroup` stops cancelling Paper's own bottom inset padding, which now does the clearing. `FloatingScrollButtonsView` takes a `bottomInset` from `AppFlashList`.
- `AppSnackbar` already keeps Paper's own inset padding when nothing covers it, so it sits clear.

Not changed: `useKeyboardVerticalOffset` (the heuristic, #741). Compact phones with the bottom bar are unchanged; the one visible difference in the phone drawer is that its list pads the safe-area insets inside its scroll content instead of around it.

### 7.4 Tablet push animation

`TABLET_PUSH_ANIMATION` in `src/Libraries/Layout/Transitions.ts`, `'slideFade' | 'none'`, currently `'slideFade'`. `getTabletPushOptions(navChrome)` returns stack screen options for `rail` and nothing for `bottomBar`, and `screenOptions` spreads it, so every stack gets it. `slideFade` is a custom `cardStyleInterpolator` (`forSlideFade`) with a 250ms `transitionSpec`: the incoming card translates from `getSlideDistance(width)` (8% of the screen width, held to 60 to 80pt) to 0 while its opacity goes 0 to 1, and the card it covers fades to 85%. It is driven by `progress`, so back reverses it and the iOS back swipe follows the finger. `none` sets `animation: 'none'`. Modal presentations are not touched (none exist today).

---

### 7.5 History

How the tablet chrome got here, for context. None of the earlier designs is built any more.

- **80pt rail with a 260pt overlay.** The first design: a condensed rail of the five tabs, a hamburger expanding it to an overlay with a scrim. Replaced after trying it on an iPad Pro 11.
- **More tab: built, dropped, reinstated.** A hidden More tab hosting the drawer destinations was built, removed for simplicity (a second stack navigator, a shared screen registry, a route-to-row map, a chrome-dependent link rewrite, a stranded-tab fallback after a flip, two homes per destination, deep-link stack growth), then adopted deliberately on user decision. The link rewrite came back, but only for exact destinations (§7.2).
- **Tablet drawer experiment.** No rail and no bottom bar: the five tabs lived in a Main section of a 260pt modal drawer opened by the header hamburger or an edge swipe. Switchable with a `TABLET_NAV_CHROME` constant.
- **Docked Home Assistant rail.** The current design (§7.1): a docked, reflowing rail instead of an overlay.
- **Drawer chrome dropped.** On user decision the docked rail is the way forward. The `'drawer'` `NavChrome` value, `TABLET_NAV_CHROME`, the tablet drawer width and the drawer edge swipe were removed. `NavChrome` is `'bottomBar' | 'rail'`. The phone's modal drawer is unchanged.

---

## 8. Risks and verification

- Recreating `commonStyles` on class change re-renders every `useStyles` consumer once; confirm no jank on rotation.
- FlashList `numColumns` changes require a `key` remount, which would reset grids to the top on rotation. Resolved: `useGridScrollAnchor` tracks the first visible item and passes its row as `initialScrollIndex` to the remounted list (pure rule in `src/Libraries/List/GridScrollAnchor.ts`). Verify on device: scroll Performers or Photostream, rotate and back.
- Horizontal FlashList `contentContainerStyle` restrictions for the schedule header; the no-scroll branch may need a plain `ScrollView` or `View`.
- iPad `scrollsToTop` quirk (`docs/Code Notes.md`): more scroll views visible at once in multi-column layouts.
- Jest snapshot/render tests that mount `AppView` need `FormFactorProvider` in their wrappers.
- `PaddedContentView` passes a style array (violates the style rule); fix in a separate commit while touching it.
- `KeyboardAwareScrollView` (`ScrollingContentView`) must honor `contentContainerStyle` `maxWidth`/`alignSelf` without interfering with its keyboard inset math; verify on a form screen before committing to the `contentContainerStyle` path.
- Bottom sheets and menus that do not yet provide `FormFactorWidthContext` will classify against the window. Audit `BottomSheetProvider`, `AppMenu`, and any `Modal` content in Phase 0.
- `ContentColumnContext` guard: a `ContentColumnView` inside a capped `AppView` must render as a plain View. Add a render test.

### Test matrix

| Target | States |
|---|---|
| iPhone (small + Pro Max) | portrait only (locked, Decision 16) |
| Android foldable | folded (phone), unfolded (tablet layout, rail) |
| iPad mini | portrait (744 — decides Decision 6), landscape |
| iPad 11" | portrait (medium), landscape (expanded), 1/3 and 1/2 Split View, Slide Over |
| iPad 13" | portrait (expanded), landscape |
| Android tablet emulator (Pixel Tablet) | portrait, landscape, freeform resize |
| Dark and light themes | spot-check column gutters use `commonStyles.background` |

---

## 9. Source map

| Path | Role |
|---|---|
| `src/Context/Providers/StyleProvider.tsx` | `styleDefaults`, `createCommonStyles`, `screenOptions` |
| `src/Context/Contexts/StyleContext.ts` | `useStyles()` |
| `src/Components/Views/AppView.tsx` | Universal screen wrapper; content column lands here |
| `src/Components/Views/Content/ScrollingContentView.tsx` | Scroll container |
| `src/Components/Views/Content/PaddedContentView.tsx` | Padding wrapper |
| `src/Libraries/Platform/Detection.ts` | `isIOS` / `isAndroid` / `isWeb` / `isMobileWeb` |
| `src/Context/Providers/ShellProvider.tsx` | Layout / Drawer / Menu / Lightbox / BottomSheet composition |
| `src/Context/Providers/LayoutProvider.tsx` | `headerHeight` / `footerHeight` shared values |
| `src/Navigation/Tabs/Bottom/BottomTabNavigator.tsx` | Five tabs, custom `tabBar` |
| `src/Components/Navigation/AppBottomTabBar.tsx` | Paper `BottomNavigation.Bar`, writes `footerHeight` |
| `src/Libraries/Layout/ShellLayout.ts` | `getShellLayout`, `NavChrome` (`'bottomBar' \| 'rail'`) and the `navChrome*` predicates |
| `src/Components/Navigation/AppTabBar.tsx` | The tab navigator's `tabBar`: bottom bar or rail by `navChrome`; publishes the tabs for the rail |
| `src/Libraries/Layout/BottomInset.ts`, `src/Context/Contexts/ScreenBottomInsetContext.ts` | The bottom safe-area inset rule (§7.3) |
| `src/Components/Navigation/AppNavigationRail.tsx` | The docked rail: header, scrolling destination list, footer, animated width (§7.1) |
| `src/Components/Navigation/NavigationRailRow.tsx`, `NavigationRailHamburger.tsx`, `NavigationRailFooter.tsx` | A rail row, the header hamburger, and the Notifications / Account footer |
| `src/Libraries/Layout/NavRail.ts` | Rail geometry, `getRailWidth`, `getRailTapAction`, the swipe rules (`clampRailDragWidth`, `getRailSnapExpanded`), `withAlpha` |
| `src/Libraries/Drawer/DrawerTargets.ts`, `MoreTab.ts`, `DrawerLinkRedirect.ts`, `DrawerLinking.ts` | Drawer item to More stack route table and matching; reading the More tab's state, `getMoreTapAction`, `getOpenMoreActions`, the chrome-flip target; deep link to More tab redirect and its linking-config glue (§7.2) |
| `src/Navigation/Stacks/More/MoreStackNavigator.tsx`, `src/Navigation/Stacks/Main/MainDestinationScreens.tsx` | The hidden More tab's stack, and the destination screens it shares with the Main stack |
| `src/Hooks/UI/useOpenMoreTarget.ts`, `useLeaveMoreTabOnBottomBar.ts` | Opening a destination in the More tab; leaving it when the chrome flips to the bottom bar |
| `src/Libraries/Drawer/RailEntries.ts` | `buildRailEntries`: the rail's rows, dividers and headers from the drawer sections |
| `src/Hooks/Layout/useRailWidth.ts`, `useStackHeaderHeight.ts` | The rail's settled width (for `RailInsetContext`) and the stack header height its header block matches |
| `src/Libraries/Layout/Transitions.ts` | `TABLET_PUSH_ANIMATION`, `forSlideFade`, `getTabletPushOptions` (§7.4) |
| `src/Libraries/Drawer/DrawerSections.ts` | Drawer rows as data, shared by the modal drawer and the rail |
| `src/Components/Drawers/AppDrawer.tsx`, `DrawerSectionList.tsx` | The phone's `react-native-drawer-layout` modal drawer (hamburger only, no edge swipe) and its single scrolling list |
| `src/Hooks/Layout/useGutterTapCollapse.ts`, `src/Libraries/Layout/ContentGutter.ts` | Tap the gutter beside the content column to collapse the expanded rail (§7.1) |
| `src/Hooks/UI/useDrawerItemPress.ts`, `useDrawerTabs.ts`, `useRailTabPress.ts` | Row and tab presses shared by the rail and the phone drawer |
| `src/Components/Images/AppScaledImage.tsx` | Container-width image with aspect ratio |
| `src/Components/Images/APIImage.tsx`, `AppImage.tsx` | `cardcover` / `image` / `avatar` / `scaledimage` modes |
| `src/Components/Images/ContentPostImages.tsx` | Post image thumbnails (full width) |
| `src/Components/Views/MessageView.tsx` | Chat bubble |
| `src/Components/Lists/Performer/PerformerFlashList.tsx` | Hardcoded `numColumns={2}` |
| `src/Components/Views/Schedule/ScheduleHeaderView.tsx` | Day chips, horizontal FlashList |
| `src/Screens/Main/MapScreen.tsx` | Deck map image |
| `src/Components/Views/UserProfileView.tsx` | Profile layout |
| `src/Components/Buttons/FloatingActionButtons/BaseFAB.tsx`, `BaseFABGroup.tsx` | FABs; clear the bottom inset on the rail chrome |
| `MeasuredBottomSheetView`, `src/Components/Menus/AppMenu.tsx` | Provide their measured width through `FormFactorWidthProvider` |
| `src/Context/Providers/FormFactorWidthProvider.tsx` | `FormFactorWidthContext` plus, when the surface's class differs from the window's, a `StyleContext` with `commonStyles` and `layout` rebuilt for it |

### Bluesky reference (`~/Projects/public/social-app`, as of `ea0aa7ceb`, 2026-11-01)

| Path | What to look at |
|---|---|
| `src/alf/breakpoints.shared.ts` | `BREAKPOINTS`, `getBreakpoints()`, `shouldCenterNativeTabletContent()`, `BreakpointWidthContext` |
| `src/alf/breakpoints.native.ts` | Width-only `useSyncExternalStore` subscription; `rightNavVisible` forced false |
| `src/alf/breakpoints.test.tsx` | Test shape for the pure predicates |
| `src/components/Layout/index.tsx` | `Content` capping via `contentContainerStyle`; `NativeCenterBorders`; `fullBleed` |
| `src/components/Layout/context.ts` | `ScrollbarOffsetContext` nested-center guard |
| `src/view/com/util/List.tsx` | FlatList capping, `disableTabletLayout`, scroll-indicator inset handling, `IS_IPAD` `scrollsToTop` |
| `src/Navigation.tsx` | `NativeTabBar` chrome switch, `SecondaryTabNavigator`, hidden tabs, `LINKING` mapping |
| `src/view/shell/nativeTabBarVisibility.ts` | `showTabletSidebar` / `hideTabBar` predicate |
| `src/view/shell/desktop/LeftNav.tsx` | Native sidebar: positioning, `ScrollView`, `box-none`, `NavItem` with `count`/`hasNew`, `onNavigateTab` |
| `src/view/shell/index.tsx` | Drawer disabled while sidebar is shown; close-on-breakpoint-flip effect |
| `src/view/shell/Drawer.tsx` | Drawer items navigating to secondary tabs |
| `src/view/com/util/fab/FAB.tsx` | FAB hidden on native tablets |
| `src/components/feeds/PostFeedVideoGridRow.tsx` | `useVideoGridColumns` shared by rows and placeholders |
| `src/components/Dialog/sheetSizing.ts` | iPad dialog content measurement |
