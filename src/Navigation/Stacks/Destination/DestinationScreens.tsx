import React from 'react';

import {isForeignDestinationRoot} from '#src/Libraries/Drawer/Destinations';
import {getRouteStacks, type StackId} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';

/**
 * Drops the screens of `screens`, a fragment of `Stack.Screen` elements such as `CommonScreens`, that register another
 * destination's root (Layout.md section 7.2). A destination's root is registered only in its own tab's stack, so each
 * destination has one home and one history. Each stack calls this through `CommonScreens` and `MainDestinationScreens`.
 *
 * @param screens A fragment whose direct children are the stack's `Screen` elements.
 * It also drops a screen the route table does not place in `list`, so the table, not the order of the JSX, decides
 * which list registers a screen (`TestRouteTable` checks the two agree).
 *
 * @param ownRoot The root screen of the destination tab the stack belongs to, which stays. Undefined for any other stack.
 * @param list Which list `screens` is (`common` for `CommonScreens`, `main` for `MainDestinationScreens`). Without it
 * the table is not consulted.
 */
export const withoutForeignDestinationRoots = (
  screens: React.ReactElement<{children?: React.ReactNode}>,
  ownRoot?: string,
  list?: StackId,
) =>
  React.Children.toArray(screens.props.children).filter(
    child =>
      !React.isValidElement<{name?: string}>(child) ||
      typeof child.props.name !== 'string' ||
      (!isForeignDestinationRoot(child.props.name, ownRoot) &&
        (list === undefined ||
          (child.props.name in ROUTES &&
            getRouteStacks(ROUTES[child.props.name as keyof typeof ROUTES]).includes(list)))),
  );
