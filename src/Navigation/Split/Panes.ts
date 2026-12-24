import {createContext, useContext} from 'react';

import type {RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';

/** The pane of a split view. */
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
}

/** The split view's shared state, or undefined where nothing is split. */
export const SplitStateContext = createContext<SplitState | undefined>(undefined);

/** Whether something is open in the detail pane of the split view the caller is in. False where nothing is split. */
export const useIsDetailOpen = (): boolean => useContext(SplitStateContext)?.detailOpen ?? false;

/** The pane the calling screen is drawn in, or undefined where nothing is split. */
export const usePane = (): Pane | undefined => useContext(PaneContext);

/** Whether a screen is a list screen, from `pane` in the route table. */
export const isListRoute = (name: string): boolean => (ROUTES as Record<string, RouteSpec>)[name]?.pane === 'list';
