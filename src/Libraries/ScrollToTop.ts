/**
 * Scroll-to-top requests: "the list on that screen should go back to its top", sent by code that is usually somewhere
 * else (a create form that just added a row, a press on the focused tab). A request is an event, not a place, so it
 * does not travel in route params or through the navigators: senders call `requestScrollToTop`, and a mounted screen
 * hears it through `useScrollToTopSignal`, in whichever tab it lives. A screen that is not mounted, or does not
 * listen, ignores it.
 */

/**
 * Limits a request to screens whose route params match, such as the LFG list while it shows the joined LFGs.
 */
export interface ScrollToTopFilter {
  key: string;
  /** The param must equal this. Ignored when `anyOf` is set. */
  value?: unknown;
  /** The param must equal one of these. */
  anyOf?: readonly unknown[];
}

/**
 * Which screens a request is for: every mounted screen with one of `screens` as its route name (and params matching
 * `filter`), or the one route with `routeKey`.
 */
export type ScrollToTopRequest = {screens: readonly string[]; filter?: ScrollToTopFilter} | {routeKey: string};

/**
 * The parts of a screen's route a request is matched against.
 */
export interface ScrollToTopRoute {
  key: string;
  name: string;
  params?: object;
}

type ScrollToTopListener = (request: ScrollToTopRequest) => void;

const listeners = new Set<ScrollToTopListener>();

/**
 * Whether `request` is addressed to the screen at `route`.
 */
export const isScrollToTopRequestFor = (request: ScrollToTopRequest, route: ScrollToTopRoute): boolean => {
  if ('routeKey' in request) {
    return request.routeKey === route.key;
  }
  if (!request.screens.includes(route.name)) {
    return false;
  }
  const {filter} = request;
  if (!filter) {
    return true;
  }
  const value = ((route.params ?? {}) as Record<string, unknown>)[filter.key];
  return filter.anyOf ? filter.anyOf.includes(value) : value === filter.value;
};

/**
 * Listen for scroll-to-top requests. Returns the function that stops listening.
 */
export const subscribeScrollToTop = (listener: ScrollToTopListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const emit = (request: ScrollToTopRequest) => {
  // Copied so a listener that unsubscribes while handling the request does not disturb the iteration.
  for (const listener of [...listeners]) {
    listener(request);
  }
};

/**
 * Ask every mounted screen with one of the given route names to scroll its list to the top, in any tab. An optional
 * filter as the last argument limits it to screens whose route params match.
 */
export const requestScrollToTop = (...args: (string | ScrollToTopFilter)[]): void => {
  const lastArg = args[args.length - 1];
  const filter = typeof lastArg === 'object' ? lastArg : undefined;
  const screens = args.filter((arg): arg is string => typeof arg === 'string');
  emit({screens, filter});
};

/**
 * Ask the screen at one route, by its React Navigation `key`, to scroll its list to the top.
 */
export const requestScrollToTopOfRoute = (routeKey: string): void => {
  emit({routeKey});
};
