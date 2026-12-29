import {createContext, useContext, useLayoutEffect} from 'react';

import type {RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import type {IsListRoute} from '#src/Navigation/Split/PaneModel';

/**
 * The pane of a split view. `list` is the pane that holds the leading run of screens: the narrow list on the left, as
 * in Seamail and Forums, or a wide main pane such as the schedule's. `detail` is the pane that a pick opens in.
 */
export type Pane = 'list' | 'detail';

/**
 * Which pane the screen is drawn in, or undefined when it is one stack: a phone, a narrow window, or a stack that never
 * splits. A screen reads it with `usePane`, so it can behave as part of a list beside a detail.
 */
export const PaneContext = createContext<Pane | undefined>(undefined);

/** What the panes share about the split view they are drawn in. */
export interface SplitState {
  /** The tab's stack is the one on screen: its tab is selected and nothing in the root stack covers it. */
  navigatorFocused: boolean;
  /** Something is open in the detail pane. */
  detailOpen: boolean;
  /** The height of the banners drawn across both panes, which each pane leaves empty below its header. */
  bannerHeight: number;
  /** Which screens this stack keeps in the `list` pane. */
  isList: IsListRoute;
  /**
   * The width in dp the `list` pane is to have, known as soon as the other pane opens or closes. While the closing pane is
   * held (`holdPane`) it is not that wide yet.
   */
  listWidth: number;
  /** The width in dp the `list` pane has while something is open beside it, whether or not anything is now. */
  listWidthBesideDetail: number;
  /** The screen in the `list` pane shows times, so the time banner is drawn across both panes. */
  listShowsTimes: boolean;
  /** The screen in the `list` pane is for event hosts, so the banner that says so is drawn across both panes. */
  listForEventHosts: boolean;
  /**
   * Hides the maintenance banner until the returned function is called. For a screen in the `list` pane that says the same
   * in place of its content.
   */
  hideMaintenanceBanner: () => () => void;
  /**
   * Leaves only the title in the empty detail pane until the returned function is called. For a list with nothing in it
   * to choose.
   */
  hideEmptyPaneText: () => () => void;
  /**
   * Keeps a side pane that closes on screen until the returned function is called. For a main screen that needs a few
   * frames to fill the width it gets back, which would otherwise be blank until then.
   */
  holdPane: () => () => void;
}

/** The split view's shared state, or undefined where nothing is split. */
export const SplitStateContext = createContext<SplitState | undefined>(undefined);

/** Whether something is open in the detail pane of the split view the caller is in. False where nothing is split. */
export const useIsDetailOpen = (): boolean => useContext(SplitStateContext)?.detailOpen ?? false;

/** The pane the calling screen is drawn in, or undefined where nothing is split. */
export const usePane = (): Pane | undefined => useContext(PaneContext);

/**
 * The width in dp of the `list` pane, for a screen in it, or undefined elsewhere. It changes in the same render that opens
 * or closes the pane beside it. A measured width comes some frames later, which shows as a jump.
 */
export const useListPaneWidth = (): number | undefined => {
  const pane = usePane();
  const split = useContext(SplitStateContext);
  return pane === 'list' ? split?.listWidth : undefined;
};

/**
 * The width in dp the `list` pane has while something is open beside it, for a screen in it, or undefined elsewhere. It
 * is the same whether or not anything is open, so a grid can pick a card size that fits both.
 */
export const useListPaneWidthBesideDetail = (): number | undefined => {
  const pane = usePane();
  const split = useContext(SplitStateContext);
  return pane === 'list' ? split?.listWidthBesideDetail : undefined;
};

/**
 * A function that keeps a closing side pane on screen until the main screen is ready for its width, for a screen in the
 * `list` pane. Undefined elsewhere. See `SplitState.holdPane`.
 */
export const useHoldPane = (): SplitState['holdPane'] | undefined => {
  const pane = usePane();
  const split = useContext(SplitStateContext);
  return pane === 'list' ? split?.holdPane : undefined;
};

/** For a list screen: while `isEmpty`, the detail pane beside it doesn't say to pick something from the list. */
export const useEmptyListPane = (isEmpty: boolean): void => {
  const pane = usePane();
  const hideEmptyPaneText = useContext(SplitStateContext)?.hideEmptyPaneText;
  useLayoutEffect(
    () => (isEmpty && pane === 'list' ? hideEmptyPaneText?.() : undefined),
    [hideEmptyPaneText, isEmpty, pane],
  );
};

/** Whether a screen shows times on the ship, from `showsTimes` in the route table. */
export const isTimeRoute = (name: string): boolean => (ROUTES as Record<string, RouteSpec>)[name]?.showsTimes === true;

/** Whether a screen is for the hosts of events, from `forEventHosts` in the route table. */
export const isEventHostRoute = (name: string): boolean =>
  (ROUTES as Record<string, RouteSpec>)[name]?.forEventHosts === true;

/** Whether a screen still works in maintenance mode, such as Settings, from `opensInMaintenance` in the route table. */
export const isMaintenanceRoute = (name: string): boolean =>
  (ROUTES as Record<string, RouteSpec>)[name]?.opensInMaintenance === true;

/** Whether a screen is a list to pick from, such as the Seamail list, from `pane` in the route table. */
export const isListRoute = (name: string): boolean => (ROUTES as Record<string, RouteSpec>)[name]?.pane === 'list';

/** Whether a screen is a main screen with a side pane, such as the schedule, from `pane` in the route table. */
export const isMainRoute = (name: string): boolean => (ROUTES as Record<string, RouteSpec>)[name]?.pane === 'main';

/** Which screens stay in the `list` pane of the split view the caller is in. */
export const useIsListRoute = (): IsListRoute => useContext(SplitStateContext)?.isList ?? isListRoute;
