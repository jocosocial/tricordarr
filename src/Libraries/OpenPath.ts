import {
  CommonActions,
  findFocusedRoute,
  getActionFromState,
  getStateFromPath,
  type NavigationAction,
  StackActions,
} from '@react-navigation/native';

import {TAB_ROOT_SCREENS} from '#src/Components/Navigation/TabBarItems';
import {DESTINATION_SCREENS, type DestinationKey, isForeignDestinationRoot} from '#src/Libraries/Drawer/Destinations';
import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {navigationLinking} from '#src/Libraries/Linking';
import {createLogger} from '#src/Libraries/Logger';
import {navigateToDestinationTab} from '#src/Libraries/Navigation';
import {getFocusedNavigatorState, navigationRef, type WalkableStackState} from '#src/Libraries/NavigationRef';
import {stripLinkAccount} from '#src/Libraries/Notifications/AccountLink';
import {getPathPattern} from '#src/Libraries/RouteDefinitions';
import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';

const logger = createLogger('OpenPath.ts');

/**
 * How a path opens when it is a screen in the current stack:
 * - `push` (default): a new entry on top, `navigation.push`.
 * - `replace`: in place of the current screen, `navigation.replace`, for a form that hands over to what it created. For a
 *   main tab's root it replaces the root stack's current screen with the tabs, which is how the setup flow ends.
 * - `popToOrPush`: back to the same screen (same path params) if it is already below the current one, else a push, so a
 *   chat and its LFG do not stack up as the user moves between them. Same stack only, like `popToOrPush` in
 *   `Navigation.ts`, which this replaces for path callers.
 * A path that is not a screen of the current stack (a destination, a tab root, a screen of another tab) opens the way
 * that screen does everywhere, whatever the mode.
 */
export type OpenPathMode = 'push' | 'replace' | 'popToOrPush';

/** Options of `openPath` and the function `useOpenPath` returns. */
export interface OpenPathOptions {
  mode?: OpenPathMode;
  /**
   * Go to the screen in its own tab, the way a link does (`navigate` into the tab and onto the screen), instead of pushing
   * it onto the current stack or only focusing a tab. For a tap that means "show me that tab's screen", such as the
   * Schedule from a Today card.
   */
  inTab?: boolean;
}

/** What opening a path does, decided from the path and the screens of the current stack. See `planPath`. */
export type PathPlan =
  | {kind: 'none'}
  | {kind: 'destination'; key: DestinationKey}
  | {kind: 'tab'; tab: string}
  | {kind: 'stack'; screen: string; params?: object; pathParams: string[]}
  | {kind: 'link'};

/** The part of a navigator the plan runs on: a screen's `navigation`, or the container's focused navigator. */
export interface PathNavigator {
  dispatch: (action: NavigationAction) => void;
  getState: () => WalkableStackState | undefined;
}

/** What `executePathPlan` needs from its caller. */
export interface PathPlanContext {
  navigator?: PathNavigator;
  openDestination: (key: DestinationKey) => boolean;
}

/** The name of a path pattern's params: `forum/:forumID` gives `['forumID']`. */
const patternParamNames = (pattern: string): string[] => [...pattern.matchAll(/:(\w+)/g)].map(match => match[1]);

/**
 * The params of a resolved link without the ones that came out undefined (an optional path param that was left off, a
 * query value that did not decode), or undefined if none are left.
 */
const compactParams = (params?: object): object | undefined => {
  const entries = Object.entries(params ?? {}).filter(([, value]) => value !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

/**
 * The destination whose root is `screen`, if it is one that is opened by switching to its tab (not Deck Map, which
 * content screens push).
 */
const getDestinationOfRoot = (screen: string): DestinationKey | undefined =>
  isForeignDestinationRoot(screen)
    ? (Object.keys(DESTINATION_SCREENS) as DestinationKey[]).find(key => DESTINATION_SCREENS[key] === screen)
    : undefined;

/** The main tab whose stack starts at `screen`, if any. */
const getTabOfRoot = (screen: string): string | undefined =>
  Object.keys(TAB_ROOT_SCREENS).find(tab => TAB_ROOT_SCREENS[tab] === screen);

/**
 * Decide what opening `path` does, from React Navigation's own reading of it (`resolveInAppLink`), so it can never
 * disagree with a link that arrives from outside. In order:
 * 1. A drawer destination's root, with no params, opens its hidden tab (`destination`), as `useOpenDestination` does.
 * 2. A main tab's root, with no params, focuses the tab (`tab`).
 * 3. A common screen, or one registered in the current stack (a Forums-only list from the Forums tab), is a screen of
 *    that stack (`stack`): the same push the call site made on its own `navigation` before.
 * 4. Anything else, such as a Forums-only list from another tab, navigates the way a link does, through the linking
 *    config (`link`).
 * A path that matches no route is `none`. With `options.inTab` every path but that is rule 4.
 *
 * @param path The in-app path, e.g. `/forum/<id>?initialReadCount=3`.
 * @param routeNames The screens of the current stack, if it is known.
 * @param options `inTab` navigates the way a link does, whatever the current stack holds.
 */
export const planPath = (path: string, routeNames?: readonly string[], options: OpenPathOptions = {}): PathPlan => {
  const resolved = resolveInAppLink(path);
  if (!resolved) {
    return {kind: 'none'};
  }
  if (options.inTab) {
    return {kind: 'link'};
  }
  const params = compactParams(resolved.params);
  const destination = getDestinationOfRoot(resolved.screen);
  // A destination's own params (Quartermaster's filters) ride the link, which the tab switch alone would drop.
  if (destination && !params) {
    return {kind: 'destination', key: destination};
  }
  const tab = getTabOfRoot(resolved.screen);
  if (tab && !params) {
    return {kind: 'tab', tab};
  }
  if (resolved.pushable || routeNames?.includes(resolved.screen)) {
    return {
      kind: 'stack',
      screen: resolved.screen,
      params,
      pathParams: patternParamNames(getPathPattern(resolved.screen) ?? ''),
    };
  }
  return {kind: 'link'};
};

/**
 * Pop to the same screen below the current one (same name, same path params), or push it. The same walk as
 * `popToOrPush` in `Navigation.ts`, with the match taken from the path's own params instead of a caller-chosen key.
 */
const popToOrPushPlan = (navigator: PathNavigator, plan: Extract<PathPlan, {kind: 'stack'}>): void => {
  const state = navigator.getState();
  if (!state) {
    navigator.dispatch(StackActions.push(plan.screen, plan.params));
    return;
  }
  const wanted = plan.params as Record<string, unknown> | undefined;
  for (let i = state.index - 1; i >= 0; i--) {
    const route = state.routes[i];
    if (route.name !== plan.screen) {
      continue;
    }
    const have = route.params as Record<string, unknown> | undefined;
    if (plan.pathParams.every(name => String(have?.[name]) === String(wanted?.[name]))) {
      navigator.dispatch(StackActions.pop(state.index - i));
      return;
    }
  }
  navigator.dispatch(StackActions.push(plan.screen, plan.params));
};

/**
 * Carry out a plan.
 *
 * @returns Whether anything could be done (false for a path that matches no route, or navigation that is not ready).
 */
export const executePathPlan = (
  plan: PathPlan,
  path: string,
  options: OpenPathOptions,
  context: PathPlanContext,
): boolean => {
  switch (plan.kind) {
    case 'none':
      logger.warn('No route for path', path);
      return false;
    case 'destination':
      return context.openDestination(plan.key);
    case 'tab': {
      if (options.mode === 'replace' && context.navigator) {
        // The setup flow handing over to the app: the root stack's setup navigator is replaced, so Back cannot return to it.
        context.navigator.dispatch(StackActions.replace(RootStackComponents.rootContentScreen, {screen: plan.tab}));
        return true;
      }
      if (!navigationRef.isReady()) {
        return false;
      }
      navigationRef.dispatch(CommonActions.navigate(RootStackComponents.rootContentScreen, {screen: plan.tab}));
      return true;
    }
    case 'stack': {
      const {navigator} = context;
      if (!navigator) {
        return false;
      }
      if (options.mode === 'replace') {
        navigator.dispatch(StackActions.replace(plan.screen, plan.params));
      } else if (options.mode === 'popToOrPush') {
        popToOrPushPlan(navigator, plan);
      } else {
        navigator.dispatch(StackActions.push(plan.screen, plan.params));
      }
      return true;
    }
    case 'link': {
      if (!navigationRef.isReady()) {
        return false;
      }
      const state = getStateFromPath(stripLinkAccount(path), navigationLinking.config);
      const action = state ? getActionFromState(state, navigationLinking.config) : undefined;
      if (!action) {
        logger.warn('Linking config gave no action for path', path);
        return false;
      }
      navigationRef.dispatch(action);
      return true;
    }
  }
};

/**
 * Open an in-app path from code that is not inside a stack: a menu in the rail, a notification handler, the
 * `NavigationRef` helpers. A component uses `useOpenPath` instead, which pushes on its own screen's stack. This pushes
 * on the stack the user is looking at, so it is the same as calling `push` on the container.
 *
 * A destination root switches to its tab, but without `useOpenDestination`'s tab press and scroll-to-top, which need
 * the tab navigator's props (the same limit as `navigateToDestinationTab`).
 *
 * @param path A path from `AppPaths`.
 * @param options How to open a screen of the current stack.
 * @returns Whether navigation took it.
 */
export const openPath = (path: string, options: OpenPathOptions = {}): boolean => {
  if (!navigationRef.isReady()) {
    logger.warn('Navigation not ready, cannot open', path);
    return false;
  }
  const state = getFocusedNavigatorState();
  const navigator: PathNavigator | undefined = state && {
    dispatch: action => navigationRef.dispatch(action),
    getState: () => state,
  };
  return executePathPlan(planPath(path, state?.routeNames, options), path, options, {
    navigator,
    openDestination: navigateToDestinationTab,
  });
};

/** The screens a link opens on top of whatever the user is looking at, rather than in their own tab. */
const IN_PLACE_SCREENS = ['KrakenTalkReceiveScreen'];

/**
 * How a link that arrives while the app is running moves to its state: the `getActionFromState` of the linking config.
 * An incoming call opens in the current stack, so that ending it returns the user to where they were. A screen that
 * can't take it, such as a setup step, leaves the link to open as usual.
 *
 * The action must name its `target`: a link is otherwise dispatched to the root navigator, which has no such screen.
 *
 * @param state The state the link resolved to.
 * @param config The linking config.
 */
export const getExternalLinkAction = (
  state: Parameters<typeof getActionFromState>[0],
  config: Parameters<typeof getActionFromState>[1],
): ReturnType<typeof getActionFromState> => {
  const route = findFocusedRoute(state);
  if (route && IN_PLACE_SCREENS.includes(route.name)) {
    const focused = getFocusedNavigatorState();
    if (focused?.routeNames.includes(route.name)) {
      return {...CommonActions.navigate(route.name, route.params), target: focused.key};
    }
  }
  return getActionFromState(state, config);
};
