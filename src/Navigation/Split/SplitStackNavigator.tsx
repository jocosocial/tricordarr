import {
  createNavigatorFactory,
  NavigationProvider,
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
import React, {type ComponentType, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';

import {UnsavedChangesWarningView} from '#src/Components/Views/Warnings/UnsavedChangesWarningView';
import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {FormFactorWidthProvider} from '#src/Context/Providers/FormFactorWidthProvider';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {getPaneWidth} from '#src/Libraries/Layout/LayoutPresets';
import {shouldSplitView} from '#src/Libraries/Layout/ShellLayout';
import {DetailPaneCloseButton} from '#src/Navigation/Split/DetailPaneCloseButton';
import {EmptyPane, type EmptyPaneContent} from '#src/Navigation/Split/EmptyPane';
import {ListPaneBackButton} from '#src/Navigation/Split/ListPaneBackButton';
import {countListRoutes} from '#src/Navigation/Split/PaneModel';
import {
  isEventHostRoute,
  isListRoute,
  isMainRoute,
  isMaintenanceRoute,
  isTimeRoute,
  PaneContext,
  type SplitState,
  SplitStateContext,
} from '#src/Navigation/Split/Panes';
import {SplitBanners} from '#src/Navigation/Split/SplitBanners';
import {createSplitRouter} from '#src/Navigation/Split/SplitRouter';

/** What a split stack takes besides a stack's own props. */
export type SplitStackNavigatorProps = Omit<StackNavigatorProps, 'UNSTABLE_router'> & {
  /** What the right pane says while nothing is open in it. */
  emptyPane: EmptyPaneContent;
};

/** What a side pane stack takes: a stack's own props. Its side pane is not there while nothing is open. */
export type SidePaneStackNavigatorProps = Omit<StackNavigatorProps, 'UNSTABLE_router'>;

/** The two arrangements. Without `emptyPane` it is the wide main pane with a side pane that comes and goes. */
type PanesNavigatorProps = SidePaneStackNavigatorProps & Partial<Pick<SplitStackNavigatorProps, 'emptyPane'>>;

const styles = StyleSheet.create({
  row: {flex: 1, flexDirection: 'row'},
  fill: {flex: 1},
});

/** The longest a closing side pane waits for the main screen, in ms. It is normally ready well before. */
const MAX_HOLD_MS = 500;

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
 * screens (`pane` in the route table) on the left, everything after it on the right, each in its own StackView with its
 * own header. With `emptyPane` the left is a narrow list and the right is always there. Without it the left is the wide
 * main pane and the right a narrow side pane, there only while something is open in it. Narrower, it draws the same state as the ordinary single stack, so links, Back and phones behave
 * as they do on any stack. Nothing about the state changes with the layout; only how much of it is drawn where.
 *
 * What is about the whole app (`AppBanners`, the unsaved changes warning) is drawn here once, across both panes.
 *
 * Crossing the threshold remounts the screens (one StackView becomes two), so a screen must keep what the user typed or
 * scrolled to somewhere that outlives it (composer drafts are written to storage).
 */
const PanesNavigator = ({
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
}: PanesNavigatorProps) => {
  const isSidePane = emptyPane === undefined;
  const isList = isSidePane ? isMainRoute : isListRoute;
  const {direction} = useLocale();
  const {theme} = useAppTheme();
  const {isTabletDevice} = useContext(FormFactorContext);
  // Called here, outside the navigator, this is whether the tab holding the stack is the one on screen.
  const navigatorFocused = useIsFocused();
  const {hasUnsavedWork} = useErrorHandler();
  const availableWidth = useAvailableWidth();
  const hasRoom = shouldSplitView({availableWidth, isTabletDevice});
  const [splitRouter] = useState(() => createSplitRouter(isList));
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

  const listCount = countListRoutes(state.routes, isList);
  const split = hasRoom && listCount > 0;
  // The narrow pane: the list, or the side pane.
  const narrowWidth = getPaneWidth(isSidePane ? 'side' : 'list', availableWidth);

  // Each pane's own header buttons, over whatever the screen set for itself: the left pane's Back, and the X on the right
  // pane's first screen. A narrow list also has its title at the left. The main pane's first screen keeps its own button.
  const paneDescriptors = useMemo<Descriptors>(() => {
    if (!split) {
      return descriptors;
    }
    return Object.fromEntries(
      Object.entries(descriptors).map(([key, descriptor]) => {
        const index = state.routes.findIndex(route => route.key === key);
        if (index === -1) {
          return [key, descriptor];
        }
        if (index >= listCount) {
          const options = {
            ...descriptor.options,
            // A side pane is too narrow for a centered title: it would run under the header's buttons.
            ...(isSidePane && {headerTitleAlign: 'left' as const}),
            ...(index === listCount && {headerLeft: () => <DetailPaneCloseButton />}),
          };
          return [key, {...descriptor, options}];
        }
        if (isSidePane) {
          return index === 0
            ? [key, descriptor]
            : [key, {...descriptor, options: {...descriptor.options, headerLeft: () => <ListPaneBackButton />}}];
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
  }, [descriptors, isSidePane, listCount, split, state.routes]);

  const paneStyles = useMemo(
    () =>
      StyleSheet.create({
        list: {
          width: narrowWidth,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderRightColor: theme.colors.outlineVariant,
        },
        side: {
          width: narrowWidth,
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderLeftColor: theme.colors.outlineVariant,
        },
      }),
    [narrowWidth, theme.colors.outlineVariant],
  );
  const detailOpen = state.routes.length > listCount;
  const [bannerHeight, setBannerHeight] = useState(0);
  const listWidthBesideDetail = isSidePane ? availableWidth - narrowWidth : narrowWidth;
  const listWidth = isSidePane && !detailOpen ? availableWidth : listWidthBesideDetail;
  const shownList = state.routes[listCount - 1]?.name ?? '';
  const listShowsTimes = isTimeRoute(shownList);
  const listForEventHosts = isEventHostRoute(shownList);

  // Closing the side pane. The main screen can ask for the pane to stay, as it last was, until it has laid itself out for
  // the full width (`holdPane`), so both change in one frame. Without it the pane's place is blank meanwhile.
  const [paneShown, setPaneShown] = useState(detailOpen);
  if (detailOpen && !paneShown) {
    setPaneShown(true);
  }
  // Holders, not state: they change on every render, or without one.
  const [lastDetail] = useState<{routes: typeof state.routes; descriptors: Descriptors; isOpen: boolean}>(() => ({
    routes: [],
    descriptors: {},
    isOpen: false,
  }));
  const [holds] = useState(() => new Set<object>());
  const holdPane = useCallback(() => {
    const hold = {};
    holds.add(hold);
    return () => {
      if (holds.delete(hold) && holds.size === 0 && !lastDetail.isOpen) {
        setPaneShown(false);
      }
    };
  }, [holds, lastDetail]);
  useLayoutEffect(() => {
    lastDetail.isOpen = detailOpen;
    if (detailOpen) {
      lastDetail.routes = state.routes.slice(listCount);
      lastDetail.descriptors = paneDescriptors;
    }
  }, [detailOpen, lastDetail, listCount, paneDescriptors, state.routes]);
  // The main screen's own layout effects have run by now, so a hold it needs is already there.
  useLayoutEffect(() => {
    if (detailOpen || !paneShown) {
      return;
    }
    if (holds.size === 0) {
      setPaneShown(false);
      return;
    }
    const timer = setTimeout(() => setPaneShown(false), MAX_HOLD_MS);
    return () => clearTimeout(timer);
  }, [detailOpen, holds, paneShown]);

  // A count, because a covered list screen can say it too.
  const [maintenanceHides, setMaintenanceHides] = useState(0);
  const hideMaintenanceBanner = useCallback(() => {
    setMaintenanceHides(count => count + 1);
    return () => setMaintenanceHides(count => count - 1);
  }, []);

  // A count for the same reason.
  const [emptyTextHides, setEmptyTextHides] = useState(0);
  const hideEmptyPaneText = useCallback(() => {
    setEmptyTextHides(count => count + 1);
    return () => setEmptyTextHides(count => count - 1);
  }, []);

  const splitState = useMemo<SplitState>(
    () => ({
      navigatorFocused,
      detailOpen,
      bannerHeight,
      isList,
      listWidth,
      listWidthBesideDetail,
      listShowsTimes,
      listForEventHosts,
      hideMaintenanceBanner,
      hideEmptyPaneText,
      holdPane,
    }),
    [
      navigatorFocused,
      detailOpen,
      bannerHeight,
      isList,
      listWidth,
      listWidthBesideDetail,
      listShowsTimes,
      listForEventHosts,
      hideMaintenanceBanner,
      hideEmptyPaneText,
      holdPane,
    ],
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
  const isHeld = isSidePane && !detailOpen && paneShown && lastDetail.routes.length > 0;
  const detailRoutes = isHeld ? lastDetail.routes : state.routes.slice(listCount);
  const detailDescriptors = isHeld ? lastDetail.descriptors : paneDescriptors;
  const showsDetail = detailOpen || isHeld;
  const detailWidth = isSidePane ? narrowWidth : availableWidth - narrowWidth;
  // The banners are outside every screen, where navigation would be the tab navigator's, which has none of this stack's
  // screens. They act as part of the top screen instead, as they do when `AppView` draws them.
  const topDescriptor = descriptors[state.routes[state.index].key];
  const listStack = <StackView {...common} state={slice(listRoutes)} descriptors={paneDescriptors} />;

  // The main pane keeps the window's own width class. It is never a phone's list, and a class that changed as the side
  // pane came and went would swap the schedule's grid for the phone's list and lose the reader's place.
  return render(
    <SplitStateContext.Provider value={splitState}>
      <View style={styles.row}>
        <View style={isSidePane ? styles.fill : paneStyles.list} testID={'splitListPane'}>
          <PaneContext.Provider value={'list'}>
            {isSidePane ? (
              listStack
            ) : (
              <FormFactorWidthProvider width={narrowWidth}>{listStack}</FormFactorWidthProvider>
            )}
          </PaneContext.Provider>
        </View>
        {(showsDetail || !isSidePane) && (
          <View
            style={isSidePane ? paneStyles.side : styles.fill}
            pointerEvents={isHeld ? 'none' : 'auto'}
            testID={'splitDetailPane'}>
            <PaneContext.Provider value={'detail'}>
              <FormFactorWidthProvider width={detailWidth}>
                {showsDetail && <StackView {...common} state={slice(detailRoutes)} descriptors={detailDescriptors} />}
                {!showsDetail && emptyPane && (
                  <EmptyPane
                    {...emptyPane}
                    hidesText={emptyTextHides > 0}
                    listOpensInMaintenance={isMaintenanceRoute(listRoutes[0]?.name ?? '')}
                    width={detailWidth}
                  />
                )}
              </FormFactorWidthProvider>
            </PaneContext.Provider>
          </View>
        )}
        <NavigationProvider route={topDescriptor.route} navigation={topDescriptor.navigation}>
          <SplitBanners
            width={availableWidth}
            listShowsTimes={listShowsTimes}
            listForEventHosts={listForEventHosts}
            hidesMaintenance={maintenanceHides > 0}
            onHeight={setBannerHeight}
          />
        </NavigationProvider>
      </View>
      <UnsavedChangesWarningView isVisible={hasUnsavedWork} />
    </SplitStateContext.Provider>,
  );
};

/** The arrangement with a narrow list on the left. */
const SplitStackNavigator = (props: SplitStackNavigatorProps) => <PanesNavigator {...props} />;

/** The arrangement with a side pane on the right. */
const SidePaneStackNavigator = (props: SidePaneStackNavigatorProps) => <PanesNavigator {...props} />;

/** What the functions below return: a stack's `Screen` and `Group`, and a `Navigator` that takes `Props`. */
type SplitStack<ParamList extends ParamListBase, Props> = Omit<
  ReturnType<typeof createStackNavigator<ParamList>>,
  'Navigator'
> & {
  Navigator: ComponentType<Props>;
};

/**
 * `createStackNavigator` for a tab whose first screens are lists: use it in place of it, as the Seamail and Forums stacks do.
 * Its `Navigator` also takes `emptyPane`, what the right pane shows while nothing is open. Create it once, outside the
 * component that renders it (a navigator made on every render remounts its screens).
 */
export const createSplitStackNavigator = <ParamList extends ParamListBase>(): SplitStack<
  ParamList,
  SplitStackNavigatorProps
> => createNavigatorFactory(SplitStackNavigator)() as unknown as SplitStack<ParamList, SplitStackNavigatorProps>;

/**
 * `createStackNavigator` for a tab whose first screens use the whole width: use it in place of it for the Schedule, LFG
 * and performer stacks. What is opened from a `pane: 'main'` screen shows in a narrow pane on its right, and closing it gives the width
 * back. Create it once, outside the component that renders it.
 */
export const createSidePaneStackNavigator = <ParamList extends ParamListBase>(): SplitStack<
  ParamList,
  SidePaneStackNavigatorProps
> => createNavigatorFactory(SidePaneStackNavigator)() as unknown as SplitStack<ParamList, SidePaneStackNavigatorProps>;
