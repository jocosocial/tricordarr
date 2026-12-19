import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {CommonActions} from '@react-navigation/native';
import {useMemo} from 'react';
import {View} from 'react-native';
import {BottomNavigation} from 'react-native-paper';

import {TabBarIconBadge} from '#src/Components/Navigation/TabBarIconBadge';
import {getTabBarItems, getVisibleTabState} from '#src/Components/Navigation/TabBarItems';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {createLogger} from '#src/Libraries/Logger';
import {TAB_LABEL_TEXT_SCALE_MAX} from '#src/Libraries/TextScale';

const logger = createLogger('AppBottomTabBar.tsx');

const TABLET_MAX_BOTTOM_INSET = 8;

/** Paper's tab label: 12pt text in a 16pt box. */
const TAB_LABEL_SIZE = 12;
const TAB_LABEL_BOX = 16;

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
  const {theme} = useAppTheme();
  const {followsDevice, scale, deviceScale} = useTextScale();

  // Paper pins a tab label's font multiplier at 1 (labelMaxFontSizeMultiplier), so the OS applies at most
  // min(deviceScale, 1) to it. Compensate by that, not the full device scale, and hold the line height at the box
  // height. Labels stop growing at TAB_LABEL_TEXT_SCALE_MAX so their descenders stay inside the box. At Default the
  // theme's own label font is untouched.
  const tabTheme = useMemo(() => {
    if (followsDevice) {
      return undefined;
    }
    const labelScale = Math.min(scale, TAB_LABEL_TEXT_SCALE_MAX);
    const applied = Math.min(deviceScale, 1);
    return {
      fonts: {
        labelMedium: {
          ...theme.fonts.labelMedium,
          fontSize: (TAB_LABEL_SIZE * labelScale) / applied,
          lineHeight: TAB_LABEL_BOX / applied,
        },
      },
    };
  }, [deviceScale, followsDevice, scale, theme.fonts.labelMedium]);

  const items = useMemo(() => getTabBarItems(props), [props]);
  // The hidden destination tabs are routes of the navigator but never buttons of the bar.
  const navigationState = useMemo(() => getVisibleTabState(props.state), [props.state]);

  // iPad's home indicator inset is small but Paper's bar pads it on top of its own bottom padding,
  // which leaves the bar visibly too tall. Clamp it on tablets; phones keep the full inset.
  const safeAreaInsets = useMemo(
    () =>
      isTabletDevice ? {...props.insets, bottom: Math.min(props.insets.bottom, TABLET_MAX_BOTTOM_INSET)} : props.insets,
    [isTabletDevice, props.insets],
  );

  // Paper hardcodes its badge's color, so a tab with a badge style gets no Paper badge (getBadge) and draws its own
  // over the icon instead (renderIcon).
  //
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
        theme={tabTheme}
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
        renderIcon={({route, focused, color}) => {
          const item = items.find(candidate => candidate.route.key === route.key);
          if (!item) {
            return undefined;
          }
          if (item.badgeStyle && item.badge !== undefined) {
            return (
              <>
                {item.renderIcon(focused, color)}
                <TabBarIconBadge
                  badge={item.badge}
                  badgeStyle={item.badgeStyle}
                  testID={`bottomTab-${route.name}-badge`}
                />
              </>
            );
          }
          return item.renderIcon(focused, color);
        }}
        getLabelText={({route}) => items.find(item => item.route.key === route.key)?.label ?? route.name}
        getBadge={({route}) => {
          const item = items.find(candidate => candidate.route.key === route.key);
          return item?.badgeStyle ? undefined : item?.badge;
        }}
      />
    </View>
  );
};
