import {BottomTabBarHeightContext} from '@react-navigation/bottom-tabs';
import {HeaderHeightContext} from '@react-navigation/elements';
import {NavigationRouteContext, useFocusEffect} from '@react-navigation/native';
import React, {type PropsWithChildren, useCallback, useLayoutEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {AppViewColumn} from '#src/Components/Views/Content/AppViewColumn';
import {AppBanners} from '#src/Components/Views/Warnings/AppBanners';
import {EventFeedbackHostWarningView} from '#src/Components/Views/Warnings/EventFeedbackHostWarningView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {UnsavedChangesWarningView} from '#src/Components/Views/Warnings/UnsavedChangesWarningView';
import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {ScreenBottomInsetContext} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {ContentColumnWidth} from '#src/Hooks/Layout/useColumnWidth';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {getScreenBottomInset} from '#src/Libraries/Layout/BottomInset';
import {createLogger} from '#src/Libraries/Logger';
import {isEventHostRoute, isTimeRoute, SplitStateContext, useIsDetailOpen, usePane} from '#src/Navigation/Split/Panes';
import {SplitBannerSpacer} from '#src/Navigation/Split/SplitBannerSpacer';

const logger = createLogger('AppView.tsx');

interface AppViewProps extends PropsWithChildren {
  disablePreRegistrationWarning?: boolean;
  disableMinAccessLevelWarning?: boolean;
  /**
   * Lift the snackbar this far above the bottom of the view. Pass the measured height of a fixed
   * footer (e.g. an action button) so the toast sits above it instead of covering it.
   */
  snackbarBottomOffset?: number;
  /**
   * Leave the snackbar to the screen. A screen with a composer pinned above the keyboard renders
   * its own `AppSnackbar` at the bottom of its content, just above the composer, so the toast
   * moves with the composer instead of covering it.
   */
  disableSnackbar?: boolean;
  /**
   * Width of the centered content column on medium/expanded widths. 'reading' (default) suits
   * text, 'wide' suits card lists, 'document' suits long standalone text, 'full' opts out for screens that manage their own
   * layout (map, pagers, grids, chats). Always a no-op on compact widths.
   */
  contentWidth?: ContentColumnWidth;
}

/**
 * Highest level View container that contains app-specific components that
 * can be utilized by all children. For example, error messages.
 *
 * This used to also own a global KeyboardAvoidingView wrapping every screen —
 * see issue #573. That caused more problems than it solved (a one-size offset
 * heuristic, double keyboard compensation on form screens, and a scroll-correction
 * loop in the chat list fighting the KAV's relayout). Keyboard handling is
 * now per-surface: ScrollingContentView uses KeyboardAwareScrollView for forms,
 * and chat screens wrap ChatList and the composer in a local KeyboardAvoidingView
 * (see "The keyboard" in docs/conventions/interface/screens.md).
 *
 * Banners and warnings stay full-bleed. In a split view they are the split view's to draw, once across both panes, and
 * this leaves room for them. Children are wrapped in a centered, width-capped
 * content column (see docs/architecture/interface/layout.md).
 *
 * The bottom safe-area inset: under a tab bar nothing is needed, and a phone outside the tabs gets padding painted in
 * the background. A tablet without a bottom bar has neither, so content flows under the home indicator and
 * provides the inset through ScreenBottomInsetContext for scroll containers and bottom-pinned UI to clear.
 */
export const AppView = ({
  children,
  disablePreRegistrationWarning = false,
  disableMinAccessLevelWarning = false,
  snackbarBottomOffset = 0,
  disableSnackbar = false,
  contentWidth = 'reading',
}: AppViewProps) => {
  const {commonStyles} = useStyles();
  const {hasUnsavedWork} = useErrorHandler();
  // https://reactnavigation.org/docs/6.x/handling-safe-area
  const insets = useSafeAreaInsets();
  const {headerHeight} = useLayout();
  // Raw context (not useHeaderHeight / useBottomTabBarHeight) because those hooks throw
  // when the provider is absent. Falsy/zero header height means no header above this
  // screen; undefined tab bar height means we are not inside a tab navigator.
  const navHeaderHeight = React.useContext(HeaderHeightContext);
  const tabBarHeight = React.useContext(BottomTabBarHeightContext);
  const navChrome = useNavChrome();
  // A split view shows one toast, in the detail pane, so the list beside an open detail leaves it to that pane.
  const pane = usePane();
  const isDetailOpen = useIsDetailOpen();
  const routeName = React.useContext(NavigationRouteContext)?.name ?? '';
  const showsTimes = isTimeRoute(routeName);
  const forEventHosts = isEventHostRoute(routeName);
  // Beside a list with no times, the time banner is this pane's alone. Across both panes it would push the list down.
  const split = React.useContext(SplitStateContext);
  const listShowsTimes = split?.listShowsTimes ?? false;
  const drawsTimeBanner = pane === 'detail' && showsTimes && !listShowsTimes;
  // The same for the banner of the event host screens.
  const drawsHostBanner = pane === 'detail' && forEventHosts && !split?.listForEventHosts;
  // The split view draws the maintenance banner, so it has to be told that this pane says it already.
  const hideMaintenanceBanner =
    pane === 'list' && disableMinAccessLevelWarning ? split?.hideMaintenanceBanner : undefined;
  useLayoutEffect(() => hideMaintenanceBanner?.(), [hideMaintenanceBanner]);
  const leavesSnackbarToDetail = pane === 'list' && isDetailOpen;
  const bottomInset = getScreenBottomInset({navChrome, hasTabBar: !!tabBarHeight, safeAreaBottom: insets.bottom});

  const styles = useMemo(
    () =>
      StyleSheet.create({
        appView: {
          ...commonStyles.background,
          ...commonStyles.flex,
          // This does not use commonStyles.safePaddingTop/safePaddingBottom etc because
          // those insets changing trigger re-renders.
          ...(!navHeaderHeight ? {paddingTop: insets.top} : undefined),
          // Only phones get the painted strip. A tablet without a bottom bar runs content to the window edge and the
          // content clears the inset itself (ScreenBottomInsetContext).
          ...(bottomInset.padding ? {paddingBottom: bottomInset.padding} : undefined),
        },
      }),
    [bottomInset.padding, commonStyles.background, commonStyles.flex, insets.top, navHeaderHeight],
  );

  /**
   * Any time a screen is focused, set the header height. The value includes any
   * safe area insets since thats handled by React Navigation.
   * CallOverlay (outside the navigator tree) still reads this measured height.
   */
  useFocusEffect(
    useCallback(() => {
      logger.debug('useFocusEffect setting headerHeight', navHeaderHeight);
      headerHeight.set(navHeaderHeight ?? 0);
    }, [navHeaderHeight, headerHeight]),
  );

  // The snackbar is rendered last and inline (not in a Paper Portal) so it paints over the
  // screen content, keeps navigation and screen contexts, and pins to the bottom of this
  // view, which is just above the tab bar. Absolute children ignore this view's padding,
  // so on a tab screen the tab bar covers the bottom inset and Paper's own inset padding
  // is dropped; without a tab bar Paper's padding is kept. It is still outside any
  // per-screen KeyboardAvoidingView, so the keyboard does not shift it; keyboardClearance lifts it
  // above the keyboard instead, or an error raised while typing would render behind it.
  return (
    <View style={styles.appView}>
      {pane ? (
        <>
          <SplitBannerSpacer />
          {drawsTimeBanner && <TimezoneWarningView />}
          {drawsHostBanner && <EventFeedbackHostWarningView />}
        </>
      ) : (
        <AppBanners
          disablePreRegistrationWarning={disablePreRegistrationWarning}
          disableMinAccessLevelWarning={disableMinAccessLevelWarning}
          showsTimes={showsTimes}
          forEventHosts={forEventHosts}
        />
      )}
      <ScreenBottomInsetContext.Provider value={bottomInset.content}>
        <AppViewColumn contentWidth={contentWidth}>{children}</AppViewColumn>
      </ScreenBottomInsetContext.Provider>
      {!pane && <UnsavedChangesWarningView isVisible={hasUnsavedWork} />}
      {!disableSnackbar && !leavesSnackbarToDetail && (
        <AppSnackbar
          ignoreBottomInset={!!tabBarHeight}
          bottomOffset={snackbarBottomOffset}
          keyboardClearance={tabBarHeight ?? 0}
        />
      )}
    </View>
  );
};
