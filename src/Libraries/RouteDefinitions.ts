import {isPushable, type RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';

/**
 * A screen and its path, as `AppPaths` and the notification tests read them. Derived from the route table
 * (`RouteTable.ts`); nothing here is written by hand.
 */
export interface RouteDefinition {
  /** The route name of the screen. */
  screen: string;
  /** The URL path pattern, e.g., 'forum/:forumID' */
  path: string;
}

/**
 * Every screen that has a path, in the route table's order. A screen's other patterns (its aliases) are not listed: they
 * are the same screen.
 */
export const allRoutes: RouteDefinition[] = (Object.entries(ROUTES) as [string, RouteSpec][]).flatMap(
  ([screen, spec]) => (spec.path === undefined ? [] : [{screen, path: spec.path}]),
);

/**
 * The routes an in-app link pushes onto whatever stack the user is in, without knowing it: the table's shared content
 * screens, the screens a destination pushes from the common list, and Deck Map (see `isPushable`). A drawer
 * destination's root (Help, Moderator, Admin, ...) is not here: it is registered only in its own tab, so a link to it
 * opens that tab.
 */
export const pushableRoutes: RouteDefinition[] = (Object.entries(ROUTES) as [string, RouteSpec][]).flatMap(
  ([screen, spec]) => (isPushable(spec) && spec.path !== undefined ? [{screen, path: spec.path}] : []),
);

const PATH_BY_SCREEN = new Map(allRoutes.map(route => [route.screen, route.path]));

/**
 * Get the path pattern for a screen.
 * Throws if the screen has no path in the route table (to catch misconfigurations early).
 */
export const getPath = (screen: string): string => {
  const path = PATH_BY_SCREEN.get(screen);
  if (path === undefined) {
    throw new Error(`[RouteDefinitions.ts] Screen "${screen}" has no path in the route table.`);
  }
  return path;
};

/**
 * The pattern a screen's params are written into: its `path`, or for a screen only a link reaches (`ReportScreen`,
 * `UsersListScreen`, which have a `linkPath` and no `path`) that link pattern. Undefined for a screen with neither.
 */
export const getPathPattern = (screen: string): string | undefined => {
  const spec = (ROUTES as Record<string, RouteSpec>)[screen];
  return spec?.path ?? spec?.linkPath;
};

/**
 * Whether an in-app tap opens the screen in its destination's tab rather than on the stack the user is in: a `child`
 * screen the common list registers everywhere but marked `push: false` (Time, Cruise and Notification Log settings).
 */
export const opensInDestination = (screen: string): boolean => {
  const spec = (ROUTES as Record<string, RouteSpec>)[screen];
  return spec !== undefined && spec.place.kind === 'child' && spec.push === false;
};

/** The other patterns that open a screen (its `aliases`), without the leading slash. Empty for a screen with none. */
export const getAliases = (screen: string): readonly string[] =>
  (ROUTES as Record<string, RouteSpec>)[screen]?.aliases ?? [];

/**
 * The functions that write a screen's route params as the path segments of its pattern (the entry's `stringify`), by
 * param name. Empty for a screen that writes them as they are.
 */
export const getPathStringify = (screen: string): Record<string, (value: any) => unknown> =>
  (ROUTES as Record<string, RouteSpec>)[screen]?.stringify ?? {};

/**
 * Convert a path pattern to a regex for URL matching.
 * e.g., 'forum/:forumID' -> /^forum\/([^/]+)$/
 * e.g., 'map/:deckNumber?' -> /^map(?:\/([^/]+))?$/
 */
export const pathToRegex = (path: string): RegExp => {
  let regexStr = path;

  // Handle optional parameters (e.g., :deckNumber?). Consume the slash before the
  // param so `map/:deckNumber?` matches both `map` and `map/3`.
  regexStr = regexStr.replace(/\/:([^/?]+)\?/g, '(?:/([^/]+))?');

  // Handle required parameters (e.g., :forumID)
  regexStr = regexStr.replace(/:([^/]+)/g, '([^/]+)');

  // Escape forward slashes (but not those in non-capturing groups we just added)
  // Split by the optional groups, escape slashes in each part, rejoin
  const parts = regexStr.split(/(\(\?:[^)]+\)\?)/);
  regexStr = parts
    .map((part, i) => {
      // Odd indices are our optional groups, don't escape those
      if (i % 2 === 1) {
        return part;
      }
      return part.replace(/\//g, '\\/');
    })
    .join('');

  return new RegExp(`^${regexStr}$`);
};

/**
 * Whether a screen's path is for the app's own use (`internal` in the route table), so no link from outside the app or
 * from user content may open it.
 */
export const isInternalScreen = (screen: string): boolean =>
  (ROUTES as Record<string, RouteSpec>)[screen]?.internal === true;
