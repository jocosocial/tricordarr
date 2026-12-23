import type {NavigationAction, ParamListBase, Router, StackNavigationState} from '@react-navigation/native';

import {type IsListRoute, openFromLink} from '#src/Navigation/Split/PaneModel';

type StackState = StackNavigationState<ParamListBase>;

/**
 * The router of one split stack. It makes a `navigate` into the stack open its screen the way a link does
 * (`openFromLink`): a link, a notification or another tab lands beside the tab's first list screen, not beside whichever
 * category the user was in. A tap inside the tab is a push or a reset, which this leaves alone, and so is anything while
 * the tab is drawn as one stack, where a link goes on top of the history as it always has.
 *
 * A navigator makes its router once, so the layout is told to it with `setSplit` after each change.
 */
export const createSplitRouter = (isList: IsListRoute) => {
  let split = false;
  return {
    setSplit: (value: boolean) => {
      split = value;
    },
    override: <Action extends NavigationAction>(
      original: Router<StackState, Action>,
    ): Partial<Router<StackState, Action>> => ({
      getStateForAction: (state, action, options) => {
        const next = original.getStateForAction(state, action, options);
        if (action.type !== 'NAVIGATE' || !next || !split) {
          return next;
        }
        const routes = next.routes as StackState['routes'];
        const target = routes[routes.length - 1];
        if (target.key === undefined || target.name === routes[0].name) {
          return next;
        }
        const linked = openFromLink(routes.slice(0, -1), target, isList);
        return {...next, routes: linked, index: linked.length - 1} as typeof next;
      },
    }),
  };
};
