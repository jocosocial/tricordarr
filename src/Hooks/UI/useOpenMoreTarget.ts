import {CommonActions, StackActions} from '@react-navigation/native';
import {useCallback} from 'react';

import {useTabBarProps} from '#src/Context/Contexts/TabBarPropsContext';
import type {DrawerTarget} from '#src/Libraries/Drawer/DrawerTargets';
import {getMoreTabStatus, getMoreTapAction} from '#src/Libraries/Drawer/MoreTab';
import {createLogger} from '#src/Libraries/Logger';
import {setParamsOnRoute} from '#src/Libraries/NavigationRef';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

const logger = createLogger('useOpenMoreTarget.ts');

/**
 * Returns a function that opens a drawer destination as a top-level place on a tablet chrome (Layout.md section 7.4):
 * it resets the hidden More tab's stack to exactly that screen and focuses the tab, so there is no Back button to
 * Today at the root. Pressing the destination that is already the More stack's root acts like a tab re-press: at the
 * root it asks the screen to scroll to top (a screen that does not consume the intent ignores it), deeper it pops to
 * the root. It emits `tabPress` for the More tab first, so a screen that guards tab presses (useBlockTabPress) still
 * can. Does nothing until the tab navigator's props exist, which is never the case on the bottom bar chrome (callers
 * keep the deep-link push there).
 */
export const useOpenMoreTarget = () => {
  const {tabBarProps} = useTabBarProps();

  return useCallback(
    (target: DrawerTarget) => {
      if (!tabBarProps) {
        return;
      }
      const {navigation, state} = tabBarProps;
      const status = getMoreTabStatus(state);
      if (!status.routeKey) {
        logger.warn('The tab navigator has no More tab, cannot open', target.name);
        return;
      }
      const event = navigation.emit({type: 'tabPress', target: status.routeKey, canPreventDefault: true});
      if (event.defaultPrevented) {
        return;
      }
      switch (getMoreTapAction(status, target)) {
        case 'scrollToTop':
          if (status.rootKey) {
            setParamsOnRoute(status.rootKey, {scrollToTopIntent: Date.now()});
          }
          return;
        case 'popToTop':
          navigation.dispatch({...StackActions.popToTop(), target: status.stackKey});
          return;
        case 'open':
          if (status.stackKey) {
            // Reset first, while the stack is still behind the focused tab, so the old screen never shows.
            navigation.dispatch({
              ...CommonActions.reset({index: 0, routes: [{name: target.name, params: target.params}]}),
              target: status.stackKey,
            });
            navigation.dispatch({...CommonActions.navigate(BottomTabComponents.moreTab), target: state.key});
          } else {
            // The stack has not mounted yet (tabs are lazy): it opens with the destination as its only route.
            navigation.dispatch({
              ...CommonActions.navigate(BottomTabComponents.moreTab, {
                screen: target.name,
                params: target.params,
                initial: true,
              }),
              target: state.key,
            });
          }
          return;
      }
    },
    [tabBarProps],
  );
};
