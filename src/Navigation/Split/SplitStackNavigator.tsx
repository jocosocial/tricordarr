import {
  createNavigatorFactory,
  type ParamListBase,
  type StackActionHelpers,
  StackActions,
  type StackNavigationState,
  StackRouter,
  type StackRouterOptions,
  useIsFocused,
  useLocale,
  useNavigationBuilder,
} from '@react-navigation/native';
import {
  type createStackNavigator,
  type StackNavigationEventMap,
  type StackNavigationOptions,
  type StackNavigatorProps,
  StackView,
} from '@react-navigation/stack';
import React, {type ComponentType, useContext, useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';

import {UnsavedChangesWarningView} from '#src/Components/Views/Warnings/UnsavedChangesWarningView';
import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {FormFactorWidthProvider} from '#src/Context/Providers/FormFactorWidthProvider';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {useWidthBesideClosedRail} from '#src/Hooks/Layout/useWidthBesideClosedRail';
import {getListPaneWidth, shouldSplitView} from '#src/Libraries/Layout/ShellLayout';
import {DetailPaneCloseButton} from '#src/Navigation/Split/DetailPaneCloseButton';
import {EmptyPane, type EmptyPaneContent} from '#src/Navigation/Split/EmptyPane';
import {ListPaneBackButton} from '#src/Navigation/Split/ListPaneBackButton';
import {countListRoutes} from '#src/Navigation/Split/PaneModel';
import {isListRoute, PaneContext, type SplitState, SplitStateContext} from '#src/Navigation/Split/Panes';
import {SplitBanners} from '#src/Navigation/Split/SplitBanners';
import {createSplitRouter} from '#src/Navigation/Split/SplitRouter';

/** What a split stack takes besides a stack's own props. */
export type SplitStackNavigatorProps = Omit<StackNavigatorProps, 'UNSTABLE_router'> & {
  /** What the right pane says while nothing is open in it. */
  emptyPane: EmptyPaneContent;
};

const styles = StyleSheet.create({
  row: {flex: 1, flexDirection: 'row'},
  fill: {flex: 1},
});

type Descriptors = ReturnType<
  typeof useNavigationBuilder<
    StackNavigationState<ParamListBase>,
    StackRouterOptions,
    StackActionHelpers<ParamListBase>,
    StackNavigationOptions,
    StackNavigationEventMap
  >
>['descriptors'];

/**
 * A stack that draws its one history as two panes when the tab has the room (`shouldSplitView`): the leading run of list
 * screens (`pane: 'list'` in the route table) on the left, everything after it on the right, each in its own StackView
 * with its own header. Narrower, it draws the same state as the ordinary single stack, so links, Back and phones behave
 * as they do on any stack. Nothing about the state changes with the layout; only how much of it is drawn where.
 *
 * What is about the whole app (`AppBanners`, the unsaved changes warning) is drawn here once, across both panes.
 *
 * Crossing the threshold remounts the screens (one StackView becomes two), so a screen must keep what the user typed or
 * scrolled to somewhere that outlives it (composer drafts are written to storage).
 */
const SplitStackNavigator = ({
  id,
  initialRouteName,
  UNSTABLE_routeNamesChangeBehavior,
  children,
  layout,
  screenListeners,
  screenOptions,
  screenLayout,
  emptyPane,
  ...rest
}: SplitStackNavigatorProps) => {
  const {direction} = useLocale();
  const {theme} = useAppTheme();
  const {isTabletDevice} = useContext(FormFactorContext);
  // Called here, outside the navigator, this is whether the tab holding the stack is the one on screen.
  const navigatorFocused = useIsFocused();
  const {hasUnsavedWork} = useErrorHandler();
  const availableWidth = useAvailableWidth();
  const widthBesideClosedRail = useWidthBesideClosedRail();
  const hasRoom = shouldSplitView({availableWidth, isTabletDevice});
  const [splitRouter] = useState(() => createSplitRouter(isListRoute));
  useLayoutEffect(() => splitRouter.setSplit(hasRoom), [hasRoom, splitRouter]);

  const {state, describe, descriptors, navigation, render} = useNavigationBuilder<
    StackNavigationState<ParamListBase>,
    StackRouterOptions,
    StackActionHelpers<ParamListBase>,
    StackNavigationOptions,
    StackNavigationEventMap
  >(StackRouter, {
    id,
    initialRouteName,
    UNSTABLE_routeNamesChangeBehavior,
    children,
    layout,
    screenListeners,
    screenOptions,
    screenLayout,
    UNSTABLE_router: splitRouter.override,
  });

  // The same as the stock stack: pressing the current tab goes back to the tab's first screen.
  useEffect(() => {
    let handle: ReturnType<typeof requestAnimationFrame> | undefined;
    // @ts-expect-error: there may not be a tab navigator in parent
    const unsubscribe = navigation.addListener?.('tabPress', (event: {defaultPrevented?: boolean; data?: any}) => {
      const isFocused = navigation.isFocused();
      if (handle !== undefined) {
        cancelAnimationFrame(handle);
      }
      handle = requestAnimationFrame(() => {
        const currentState = navigation.getState();
        if (
          isFocused &&
          event.data?.behavior?.popToTop !== false &&
          currentState.index > 0 &&
          !event.defaultPrevented
        ) {
          navigation.dispatch({...StackActions.popToTop(), target: currentState.key});
        }
      });
    });
    return () => {
      if (handle !== undefined) {
        cancelAnimationFrame(handle);
      }
      unsubscribe?.();
    };
  }, [navigation]);

  const listCount = countListRoutes(state.routes, isListRoute);
  const split = hasRoom && listCount > 0;
  // The same with the rail open or closed. The rail's settled width would make the pane jump when the rail stops moving.
  const listWidth = getListPaneWidth(widthBesideClosedRail);

  // Each pane's own header buttons, over whatever the screen set for itself: the left pane's Back and left-aligned title,
  // and the X on the right pane's first screen.
  const paneDescriptors = useMemo<Descriptors>(() => {
    if (!split) {
      return descriptors;
    }
    return Object.fromEntries(
      Object.entries(descriptors).map(([key, descriptor]) => {
        const index = state.routes.findIndex(route => route.key === key);
        if (index === listCount) {
          return [key, {...descriptor, options: {...descriptor.options, headerLeft: () => <DetailPaneCloseButton />}}];
        }
        if (index === -1 || index > listCount) {
          return [key, descriptor];
        }
        return [
          key,
          {
            ...descriptor,
            options: {
              ...descriptor.options,
              headerTitleAlign: 'left' as const,
              headerLeft: index > 0 ? () => <ListPaneBackButton /> : () => null,
            },
          },
        ];
      }),
    ) as Descriptors;
  }, [descriptors, listCount, split, state.routes]);

  const listPaneStyle = useMemo(
    () =>
      StyleSheet.create({
        pane: {
          width: listWidth,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderRightColor: theme.colors.outlineVariant,
        },
      }).pane,
    [listWidth, theme.colors.outlineVariant],
  );
  const detailOpen = state.routes.length > listCount;
  const [bannerHeight, setBannerHeight] = useState(0);
  const splitState = useMemo<SplitState>(
    () => ({navigatorFocused, detailOpen, bannerHeight}),
    [navigatorFocused, detailOpen, bannerHeight],
  );
  const common = {...rest, direction, describe, navigation};

  if (!split) {
    return render(<StackView {...common} state={state} descriptors={descriptors} />);
  }

  const slice = (routes: typeof state.routes) => ({
    ...state,
    routes,
    index: routes.length - 1,
    preloadedRoutes: [],
  });
  const listRoutes = state.routes.slice(0, listCount);
  const detailRoutes = state.routes.slice(listCount);
  const detailWidth = availableWidth - listWidth;

  return render(
    <SplitStateContext.Provider value={splitState}>
      <View style={styles.row}>
        <View style={listPaneStyle} testID={'splitListPane'}>
          <PaneContext.Provider value={'list'}>
            <FormFactorWidthProvider width={listWidth}>
              <StackView {...common} state={slice(listRoutes)} descriptors={paneDescriptors} />
            </FormFactorWidthProvider>
          </PaneContext.Provider>
        </View>
        <View style={styles.fill} testID={'splitDetailPane'}>
          <PaneContext.Provider value={'detail'}>
            <FormFactorWidthProvider width={detailWidth}>
              {detailRoutes.length > 0 ? (
                <StackView {...common} state={slice(detailRoutes)} descriptors={paneDescriptors} />
              ) : (
                <EmptyPane {...emptyPane} width={detailWidth} />
              )}
            </FormFactorWidthProvider>
          </PaneContext.Provider>
        </View>
        <SplitBanners width={availableWidth} onHeight={setBannerHeight} />
      </View>
      <UnsavedChangesWarningView isVisible={hasUnsavedWork} />
    </SplitStateContext.Provider>,
  );
};

/** What `createSplitStackNavigator` returns: a stack's `Screen` and `Group`, and a `Navigator` that takes `emptyPane`. */
type SplitStack<ParamList extends ParamListBase> = Omit<
  ReturnType<typeof createStackNavigator<ParamList>>,
  'Navigator'
> & {
  Navigator: ComponentType<SplitStackNavigatorProps>;
};

/**
 * `createStackNavigator` for a tab whose first screens are lists: use it in place of it for the Seamail and Forums stacks.
 * Its `Navigator` also takes `emptyPane`, what the right pane shows while nothing is open. Create it once, outside the
 * component that renders it (a navigator made on every render remounts its screens).
 */
export const createSplitStackNavigator = <ParamList extends ParamListBase>(): SplitStack<ParamList> =>
  createNavigatorFactory(SplitStackNavigator)() as unknown as SplitStack<ParamList>;
