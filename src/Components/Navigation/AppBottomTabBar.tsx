import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {CommonActions} from '@react-navigation/native';
import {useMemo} from 'react';
import {View} from 'react-native';
import {BottomNavigation} from 'react-native-paper';

import {getTabBarItems, isVisibleTab} from '#src/Components/Navigation/TabBarItems';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('AppBottomTabBar.tsx');

const TABLET_MAX_BOTTOM_INSET = 8;

/**
 * Holy fuck what a regression this was.
 * https://callstack.github.io/react-native-paper/docs/components/BottomNavigation/BottomNavigationBar
 * https://reactnavigation.org/docs/6.x/material-bottom-tab-navigator/
 *
 * I suspect the React Navigation people were like "we're done with this crap" and made the Material
 * styling Paper's problem.
 *
 * The half-width active indicator (https://github.com/callstack/react-native-paper/issues/4767,
 * https://github.com/jocosocial/tricordarr/issues/366) is fixed upstream in 5.15.5:
 * https://github.com/callstack/react-native-paper/pull/5206
 */
export const AppBottomTabBar = (props: BottomTabBarProps) => {
  const {footerHeight} = useLayout();
  const {isTabletDevice} = useFormFactor();

  // The More tab hosts the drawer destinations for rail chrome and has no entry here. If it is still focused after
  // the chrome swapped back to the bottom bar, the first entry stands in as highlighted until the next tab press.
  const navigationState = useMemo(() => {
    const routes = props.state.routes.filter(route => isVisibleTab(route.name));
    const focusedKey = props.state.routes[props.state.index]?.key;
    return {
      ...props.state,
      routes,
      index: Math.max(
        0,
        routes.findIndex(route => route.key === focusedKey),
      ),
    };
  }, [props.state]);
  const items = useMemo(() => getTabBarItems(props), [props]);

  // iPad's home indicator inset is small but Paper's bar pads it on top of its own bottom padding,
  // which leaves the bar visibly too tall. Clamp it on tablets; phones keep the full inset.
  const safeAreaInsets = useMemo(
    () =>
      isTabletDevice ? {...props.insets, bottom: Math.min(props.insets.bottom, TABLET_MAX_BOTTOM_INSET)} : props.insets,
    [isTabletDevice, props.insets],
  );

  // keyboardHidesNavigationBar defaults to true on Android. Paper then pulls the bar out of the
  // layout (position absolute) only after keyboardDidShow and puts it back only after
  // keyboardDidHide, so every screen with a composer resizes twice per keyboard cycle and a chat
  // list briefly draws at the full height with the bar sliding over the composer. The keyboard
  // already covers the bar (the window does not resize under react-native-keyboard-controller), and
  // the KeyboardAvoidingView padding is measured from its own frame, so nothing needs the bar hidden.
  return (
    <View
      collapsable={false}
      onLayout={e => {
        const height = e.nativeEvent.layout.height;
        logger.debug('onLayout found height', height);
        footerHeight.set(height);
      }}>
      <BottomNavigation.Bar
        navigationState={navigationState}
        safeAreaInsets={safeAreaInsets}
        keyboardHidesNavigationBar={false}
        onTabPress={({route, preventDefault}) => {
          const event = props.navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (event.defaultPrevented) {
            preventDefault();
          } else {
            props.navigation.dispatch({
              ...CommonActions.navigate(route.name, route.params),
              target: props.state.key,
            });
          }
        }}
        renderIcon={({route, focused, color}) =>
          items.find(item => item.route.key === route.key)?.renderIcon(focused, color)
        }
        getLabelText={({route}) => items.find(item => item.route.key === route.key)?.label ?? route.name}
        getBadge={({route}) => items.find(item => item.route.key === route.key)?.badge}
      />
    </View>
  );
};
