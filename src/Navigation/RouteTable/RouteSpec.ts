import type {z} from 'zod';

import type {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * The types and builders of the route table (`RouteTable.ts`), the one place a screen's identity is written down. See
 * `docs/conventions/navigation/navigation.md`, "The route table".
 */

/** The route name of one of the five main tabs: `HomeTab`, `ForumsTab` and the rest. */
export type MainTab = `${BottomTabComponents}`;

/**
 * A stack, or group of stacks, that registers a screen. `common` is `CommonScreens`, which every content stack and the
 * setup flow render; `main` is Today's own stack, which lists only Today's screens;
 * `settings` is `SettingsDestinationScreens`, the pages only the Settings destination tab's stack renders. The rest are
 * the navigators that list their own screens.
 */
export type StackId = 'root' | 'oobe' | 'common' | 'main' | 'forum' | 'chat' | 'lfg' | 'schedule' | 'settings';

/**
 * Where a screen lives, which decides how a link opens it, what Back does and which stacks hold it.
 * - `root`: directly under the root container, outside the tabs (the setup flow's welcome screen, Lighter, a call).
 * - `tabRoot`: the first screen of a main tab's stack.
 * - `tab`: a screen only one main tab's stack registers (the Forums-only lists). A link opens that tab.
 * - `shared`: a content screen every stack registers, so it is pushed in place onto whichever stack the user is in. A
 *   link from outside opens it in `tab`, with that tab's root beneath.
 * - `destination`: the root of a drawer destination, which is a hidden tab of its own. A link, or a tap, opens that
 *   tab. `pushed` is for the root content screens also push (Deck Map).
 * - `child`: a screen a destination pushes. A link opens the destination's tab with its root beneath.
 * - `none`: registered, with no place in a link (the setup flow's steps, developer tools).
 */
export type Place =
  | {kind: 'root'; navigator?: 'OobeStackNavigator'}
  | {kind: 'tabRoot'; tab: MainTab}
  | {kind: 'tab'; tab: MainTab}
  | {kind: 'shared'; tab: MainTab}
  | {kind: 'destination'; key: string; pushed?: boolean}
  | {kind: 'child'; key: string}
  | {kind: 'none'};

/** The param lists a screen can host the navigator of. See `RouteSpec.nested`. */
export type NestedId = 'oobe' | 'tabs';

/** A route's `parse` or `stringify` entries, as React Navigation's linking config takes them. */
export type LinkCodec = Record<string, (value: any) => unknown>;

/** One screen of the app. `RouteTable.ts` has one per route name. */
export interface RouteSpec {
  place: Place;
  /**
   * The stacks that register the screen, when not what `place` implies (see `defaultStacks`): a screen of the Main stack
   * that is a `child`, or a name two navigators both register.
   */
  stack?: StackId | readonly StackId[];
  /**
   * The path pattern without its leading slash, `forum/:forumID`, as a link and `AppPaths` write it. Absent for a
   * screen no link opens. A param with `?` is optional.
   */
  path?: string;
  /** Every param of `path` is a UUID, so `/forum/search` does not open the thread screen with the word as its ID. */
  uuid?: boolean;
  /** A regular expression per path param, for the ones that are not UUIDs (a numeric ID). */
  constraints?: Record<string, string>;
  /** Other patterns that open the same screen, written as the linking config takes them, with their own regexes. */
  aliases?: readonly string[];
  /**
   * The pattern the linking config reads, when it is not `path` with its constraints: the constant segment of the web
   * UI's blocks page, the catch-all `*`. Such a screen is not built by `AppPaths` from `path`.
   */
  linkPath?: string;
  /** A schema of the query params a link may carry, and which of its fields to read back from the URL. */
  query?: {schema: z.ZodType; keys: readonly string[]};
  /** How a path param or query value becomes a route param, beyond `query` (the LFG endpoint, the report kind). */
  parse?: LinkCodec;
  /** The reverse of `parse`, for writing a state back to a path. */
  stringify?: LinkCodec;
  /**
   * The schema of all the route's params, which `ParamListFor` (`RouteTypes.ts`) takes the type of: an object schema,
   * wrapped in `.optional()` when the screen can open with no params at all. A screen with none leaves it out. Every
   * param of `path` and `query.keys` must be one of its fields (checked by `TestRouteTable`).
   */
  params?: z.ZodType;
  /**
   * Set on a screen that hosts the navigator of another param list: the setup flow's, the tabs. Its
   * params are that navigator's `NavigatorScreenParams`.
   */
  nested?: NestedId;
  /**
   * The path is for the app's own use (`AppPaths` and `openPath`) and no link opens it: a link from outside the app
   * and a link in user content are refused when they resolve to it (`getExternalLinkState`, `openAppUrl`). For the
   * screens that have no counterpart on the web UI and carry state a link must not be able to set: the setup flow's
   * steps, a phone call, a form that is only reached from another screen.
   */
  internal?: boolean;
  /**
   * Which pane of a split view the screen belongs to (`docs/architecture/interface/tabs-and-back.md`, "Split view"):
   * - `list` for a screen that is a list to pick from, which stays in the narrow left pane while the pick opens beside it.
   * - `main` for a wide screen, such as the schedule or the performers, which keeps the full width until a pick opens in the narrow
   *   side pane on its right.
   *
   * Absent for everything else, which is a detail and opens in the right pane. Each kind of stack reads only its own
   * value, so a `main` screen opened from Forums is a detail there. A narrow window ignores it: the same history is one
   * stack.
   */
  pane?: 'list' | 'main';
  /**
   * The screen's subject is a time on the ship: a schedule, an event, a form that sets one. It gets the banner that warns
   * of a wrong time zone or clock (`AppBanners`), which the screen never draws itself.
   */
  showsTimes?: boolean;
  /**
   * The screen is for the hosts of events and not the people who attended. It gets the banner that says so
   * (`AppBanners`), which the screen never draws itself.
   */
  forEventHosts?: boolean;
  /**
   * The screen still works while maintenance mode keeps the user out, because it needs nothing from the API: help, the
   * app's settings, signing in, content bundled with the app or served as a public file. Every other screen is replaced
   * by the maintenance card (`MaintenanceLayout.tsx`), so leaving this out is always safe.
   */
  opensInMaintenance?: boolean;
}

/** The options of a route besides where it lives. */
export type RouteOptions = Omit<RouteSpec, 'place'>;

/** The root of the app's navigation outside the tabs. */
export const root = <const O extends RouteOptions & {navigator?: 'OobeStackNavigator'} = {}>(options?: O) => {
  const {navigator, ...rest} = (options ?? {}) as O;
  return {...rest, place: {kind: 'root', navigator}} as Omit<O, 'navigator'> & {
    place: {kind: 'root'; navigator: O extends {navigator: infer N} ? N : undefined};
  };
};

/** The first screen of a main tab's stack. */
export const tabRoot = <const T extends MainTab, const O extends RouteOptions = {}>(tab: T, options?: O) =>
  ({...options, place: {kind: 'tabRoot', tab}}) as O & {place: {kind: 'tabRoot'; tab: T}};

/** A screen only one main tab's stack registers. */
export const tabOnly = <const T extends MainTab, const O extends RouteOptions = {}>(tab: T, options?: O) =>
  ({...options, place: {kind: 'tab', tab}}) as O & {place: {kind: 'tab'; tab: T}};

/** A content screen every stack registers; a link from outside opens it in `tab`. */
export const shared = <const T extends MainTab, const O extends RouteOptions = {}>(tab: T, options?: O) =>
  ({...options, place: {kind: 'shared', tab}}) as O & {place: {kind: 'shared'; tab: T}};

/** The root of the drawer destination `key`. */
export const destination = <const K extends string, const O extends RouteOptions & {pushed?: boolean} = {}>(
  key: K,
  options?: O,
) => {
  const {pushed, ...rest} = (options ?? {}) as O;
  return {...rest, place: {kind: 'destination', key, pushed}} as Omit<O, 'pushed'> & {
    place: {kind: 'destination'; key: K; pushed: boolean | undefined};
  };
};

/** A screen the destination `key` pushes. */
export const child = <const K extends string, const O extends RouteOptions = {}>(key: K, options?: O) =>
  ({...options, place: {kind: 'child', key}}) as O & {place: {kind: 'child'; key: K}};

/** A screen with no place in a link. */
export const unlinked = <const O extends RouteOptions = {}>(options?: O) =>
  ({...options, place: {kind: 'none'}}) as O & {place: {kind: 'none'}};

/**
 * The stacks that register a screen, from its `stack` or else from its place: the common list for a shared screen, and
 * the stack of the tab for the rest.
 */
export const getRouteStacks = (spec: RouteSpec): readonly StackId[] => {
  if (spec.stack) {
    return Array.isArray(spec.stack) ? spec.stack : [spec.stack as StackId];
  }
  switch (spec.place.kind) {
    case 'root':
      return [spec.place.navigator ? 'oobe' : 'root'];
    case 'tabRoot':
    case 'tab':
      return [TAB_STACK[spec.place.tab]];
    case 'none':
    case 'shared':
    case 'destination':
    case 'child':
      return ['common'];
  }
};

/** The stack of each main tab. Today's is `main`, which also holds the destination screens. */
export const TAB_STACK = {
  HomeTab: 'main',
  SeamailTab: 'chat',
  LfgTab: 'lfg',
  ScheduleTab: 'schedule',
  ForumsTab: 'forum',
} as const satisfies Record<MainTab, StackId>;

/**
 * Whether an in-app tap pushes the screen onto the current stack even before that stack is known: a shared or child
 * screen the common list registers everywhere, and a destination root that is `pushed`.
 */
export const isPushable = (spec: RouteSpec): boolean => {
  if (spec.path === undefined) {
    return false;
  }
  const stacks = getRouteStacks(spec);
  switch (spec.place.kind) {
    case 'shared':
      return true;
    case 'child':
      return stacks.includes('common');
    case 'destination':
      return spec.place.pushed === true;
    default:
      return false;
  }
};

/** The regular expression of a UUID path segment, as the linking config's route syntax takes it. */
const UUID_SEGMENT = '[0-9a-fA-F-]{36}';

/**
 * The pattern React Navigation matches for a route: `path` with each param followed by the regex it must satisfy.
 * Without constraints it is `path` itself.
 */
export const getLinkPattern = (spec: RouteSpec): string | undefined => {
  if (spec.linkPath !== undefined) {
    return spec.linkPath;
  }
  if (spec.path === undefined) {
    return undefined;
  }
  return spec.path.replace(/:(\w+)/g, (match, name: string) => {
    const regex = spec.constraints?.[name] ?? (spec.uuid ? UUID_SEGMENT : undefined);
    return regex === undefined ? match : `:${name}(${regex})`;
  });
};
