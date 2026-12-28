/**
 * The rules of a split view, as pure functions of a tab's history. A tab keeps one stack; a wide window draws it as two
 * panes (the leading run of list screens on the left, everything after it on the right) and a narrow one draws it as the
 * single stack it is. Nothing here knows about React Navigation beyond a route's key and name. See
 * `docs/architecture/interface/tabs-and-back.md`, "Split view".
 */

/** The part of a route the rules read. */
export interface PaneRoute {
  key: string;
  name: string;
}

/** Whether a route name is a list screen. `isListRoute` (`Panes.ts`) answers it from the route table. */
export type IsListRoute = (name: string) => boolean;

/** The routes of the left pane and of the right pane. */
export interface PaneRoutes<R extends PaneRoute> {
  list: R[];
  detail: R[];
}

/** How many routes at the start of the history are list screens. The first detail ends the run. */
export const countListRoutes = (routes: readonly PaneRoute[], isList: IsListRoute): number => {
  const firstDetail = routes.findIndex(route => !isList(route.name));
  return firstDetail === -1 ? routes.length : firstDetail;
};

/** Splits a history into what the left pane draws and what the right pane draws. */
export const splitRoutes = <R extends PaneRoute>(routes: readonly R[], isList: IsListRoute): PaneRoutes<R> => {
  const count = countListRoutes(routes, isList);
  return {list: routes.slice(0, count), detail: routes.slice(count)};
};

/** Whether a route is one of `screens` with the ID `id` in its param `param`, in any letter case. */
export const routeHasID = (
  route: {name: string; params?: object} | undefined,
  screens: readonly string[],
  param: string,
  id: string,
): boolean => {
  if (!route || !screens.includes(route.name)) {
    return false;
  }
  const value = (route.params as Record<string, unknown> | undefined)?.[param];
  return typeof value === 'string' && value.toLowerCase() === id.toLowerCase();
};

/** The screen the right pane shows: the last detail, with nothing on top of it. Undefined while nothing is open. */
export const getShownDetail = <R extends PaneRoute>(routes: readonly R[], isList: IsListRoute): R | undefined =>
  routes.slice(countListRoutes(routes, isList)).at(-1);

/**
 * The history after a tap in the list pane. Whatever the right pane held is replaced by the tapped screen, so a second
 * tap never stacks details and tapping a category closes the open thread. A list screen joins the left pane; a detail
 * is the right pane's only screen.
 */
export const openFromListPane = <R extends PaneRoute>(routes: readonly R[], route: R, isList: IsListRoute): R[] => [
  ...routes.slice(0, countListRoutes(routes, isList)),
  route,
];

/**
 * The history after a screen of the main pane is opened from the side pane, such as an event's room from the event: it
 * joins the main pane, after the screens already there, and the side pane keeps what it shows. Only for a side pane
 * stack (`pane: 'main'`); a detail pane pushes as usual.
 */
export const openMainFromSidePane = <R extends PaneRoute>(routes: readonly R[], route: R, isList: IsListRoute): R[] => {
  const count = countListRoutes(routes, isList);
  return [...routes.slice(0, count), route, ...routes.slice(count)];
};

/**
 * The history after Back in the list pane: the list screen goes and the right pane is left alone, so the open thread
 * stays open. The first list screen has nothing to go back to, and a key that is not in the left pane is not a list
 * screen's Back; both leave the history as it is.
 */
export const closeListRoute = <R extends PaneRoute>(routes: readonly R[], key: string, isList: IsListRoute): R[] => {
  const index = routes.findIndex(route => route.key === key);
  if (index <= 0 || index >= countListRoutes(routes, isList)) {
    return [...routes];
  }
  return routes.filter((_, at) => at !== index);
};

/**
 * The history after a link opens a detail: the list pane drops back to the tab's first list screen, so a link to a thread
 * shows the categories beside it and not whichever category the user last drilled into. A tap in the list pane does not
 * come here (`openFromListPane`).
 */
export const openFromLink = <R extends PaneRoute>(routes: readonly R[], route: R, isList: IsListRoute): R[] => {
  const count = countListRoutes(routes, isList);
  return [...routes.slice(0, Math.min(count, 1)), route];
};

/** What a person sees of a history, in each layout. */
export interface PaneView {
  /** The screen the left pane ends on. */
  list?: string;
  /** Whether the left pane has a Back button (a list screen beneath the one it shows). */
  listHasBack: boolean;
  /** The screen the right pane ends on, or undefined for "nothing selected". */
  detail?: string;
  /** Whether the right pane has a Back button (a detail beneath the one it shows). */
  detailHasBack: boolean;
  /** The one screen a narrow window shows. */
  narrow?: string;
}

/** A history as the two panes and as a narrow window draw it. */
export const getPaneView = (routes: readonly PaneRoute[], isList: IsListRoute): PaneView => {
  const {list, detail} = splitRoutes(routes, isList);
  return {
    list: list[list.length - 1]?.name,
    listHasBack: list.length > 1,
    detail: detail[detail.length - 1]?.name,
    detailHasBack: detail.length > 1,
    narrow: routes[routes.length - 1]?.name,
  };
};
