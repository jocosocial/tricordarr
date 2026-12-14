import React from 'react';

import {isForeignDestinationRoot} from '#src/Libraries/Drawer/Destinations';

/**
 * Drops the screens of `screens`, a fragment of `Stack.Screen` elements such as `CommonScreens`, that register another
 * destination's root (Layout.md section 7.2). A destination's root is registered only in its own tab's stack, so each
 * destination has one home and one history. Each stack calls this through `CommonScreens` and `MainDestinationScreens`.
 *
 * @param screens A fragment whose direct children are the stack's `Screen` elements.
 * @param ownRoot The root screen of the destination tab the stack belongs to, which stays. Undefined for any other stack.
 */
export const withoutForeignDestinationRoots = (
  screens: React.ReactElement<{children?: React.ReactNode}>,
  ownRoot?: string,
) =>
  React.Children.toArray(screens.props.children).filter(
    child =>
      !React.isValidElement<{name?: string}>(child) ||
      typeof child.props.name !== 'string' ||
      !isForeignDestinationRoot(child.props.name, ownRoot),
  );
