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

/** The pane the calling screen is drawn in, or undefined where nothing is split. */
export const usePane = (): Pane | undefined => useContext(PaneContext);

/** Whether a screen is a list screen, from `pane` in the route table. */
export const isListRoute = (name: string): boolean => (ROUTES as Record<string, RouteSpec>)[name]?.pane === 'list';
