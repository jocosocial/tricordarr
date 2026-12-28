import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {type ReactElement, useCallback, useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {LfgFAB} from '#src/Components/Buttons/FloatingActionButtons/LfgFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {LFGFlatList} from '#src/Components/Lists/Schedule/LFGFlatList';
import {LfgFilterMenu} from '#src/Components/Menus/LFG/LfgFilterMenu';
import {LfgListActionsMenu} from '#src/Components/Menus/LFG/LfgListActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScheduleHeaderView} from '#src/Components/Views/Schedule/ScheduleHeaderView';
import {LfgPreRegistrationEmptyView} from '#src/Components/Views/Static/LfgPreRegistrationEmptyView';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useLfgFilter} from '#src/Context/Contexts/LfgFilterContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {SocketNotificationDataHelpers} from '#src/Helpers/Structs/SocketStructsHelpers';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useHeldOrder} from '#src/Hooks/List/useHeldOrder';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToNow} from '#src/Hooks/List/useScrollToNow';
import {useScrollToTopSignal} from '#src/Hooks/List/useScrollToTopSignal';
import {useCruiseDayPicker} from '#src/Hooks/Time/useCruiseDayPicker';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {parseSocketMessage} from '#src/Libraries/Network/Websockets';
import {LfgListParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {useIsShown} from '#src/Navigation/Split/useIsShown';
import {
  type LfgStackComponents,
  type LfgStackParamList,
  useLFGStackNavigation,
} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {useLfgSourceQuery} from '#src/Queries/Fez/LfgListQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {FezData} from '#src/Structs/ControllerStructs';
import {NotificationTypeData, SocketNotificationDataSchema} from '#src/Structs/SocketStructs';
import type {LfgListEndpoint, ScheduleFlatListSeparator} from '#src/Types';

interface LfgListScreenInnerProps {
  endpoint: LfgListEndpoint;
  enableFilters?: boolean;
  enableReportOnly?: boolean;
  listHeader?: ReactElement;
  showFab?: boolean;
  onlyNewInitial?: boolean;
  cruiseDayInitial?: number;
  scrollToTopIntent?: number;
}

/** Outside the component, because a list that holds its order needs the same function on every render. */
const fezKey = (fez: FezData) => fez.fezID;

/**
 * Inner component containing the actual LFG list logic.
 * This assumes LoggedIn, PreRegistration, and Disabled checkpoints have been handled.
 */
const LfgListScreenInner = ({
  endpoint,
  enableFilters = true,
  enableReportOnly,
  listHeader,
  showFab = true,
  onlyNewInitial,
  cruiseDayInitial,
  scrollToTopIntent,
}: LfgListScreenInnerProps) => {
  const {lfgTypeFilter, lfgHidePastFilter, lfgCancelledFilter, lfgOnlyNew, setLfgOnlyNew, lfgFavoriteFilter} =
    useLfgFilter();
  // Former has no FezParticipant pivot, so ?favorite and ?onlynew are meaningless there. On 'all'
  // they make the list query joined only (useLfgSourceQuery), since open LFGs can never match.
  const supportsMemberFilters = endpoint !== 'former';
  const {commonStyles} = useStyles();
  const {preRegistrationMode} = usePreRegistration();
  const [fezList, setFezList] = useState<FezData[]>([]);
  const listRef = useRef<FlashListRef<FezData>>(null);

  const {selectedCruiseDay, isSwitchingDays, handleSetCruiseDay, onDataLoaded, onQueryError} = useCruiseDayPicker({
    listRef,
    clearList: useCallback(() => setFezList([]), []),
    defaultCruiseDay: cruiseDayInitial,
  });
  const {fezzes, refetch, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage, isFetching} =
    useLfgSourceQuery({
      endpoint: endpoint,
      fezType: lfgTypeFilter,
      // @TODO we intend to change this some day. Upstream Swiftarr issue.
      // Don't pass cruiseDay for 'former' endpoint to show all days
      // selectedCruiseDay === 0 means "All Days" in the UI, pass undefined to API to get all days
      cruiseDay: endpoint === 'former' || selectedCruiseDay === 0 ? undefined : selectedCruiseDay - 1,
      hidePast: lfgHidePastFilter,
      cancelledOnly: endpoint !== 'former' && lfgCancelledFilter,
      onlyNew: supportsMemberFilters ? lfgOnlyNew : undefined,
      favorite: supportsMemberFilters ? lfgFavoriteFilter : undefined,
    });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });
  // Everything that makes this another list. Kept beside the rows it produced, because the rows arrive in state one
  // render after the filters change and the held order must change with the rows.
  const orderKey = JSON.stringify([
    endpoint,
    selectedCruiseDay,
    lfgTypeFilter,
    lfgHidePastFilter,
    lfgCancelledFilter,
    lfgOnlyNew,
    lfgFavoriteFilter,
  ]);
  const [shownOrderKey, setShownOrderKey] = useState(orderKey);
  const refreshedSinceShown = useRef(false);
  // Joined and Owned are in order of activity, which every message changes, so they hold the order they were shown
  // in. All and Former are in start order under day and time dividers, where a held row would sit under the wrong one.
  const {rows: shownFezList, releaseOrder} = useHeldOrder({
    data: fezList,
    getKey: fezKey,
    enabled: endpoint === 'joined' || endpoint === 'owner',
    following: refreshing,
    orderKey: shownOrderKey,
  });
  const {scrollToNow} = useScrollToNow({
    items: shownFezList,
    listRef,
    // The list is filtered to the selected day, so "now" must be placed on that day, not the real one.
    selectedCruiseDay,
  });
  const navigation = useLFGStackNavigation();
  const openPath = useOpenPath();
  const isShown = useIsShown();
  const {notificationSocket} = useSocket();
  const {invalidateFez} = useFezCacheReducer();

  // We used to show the time separators for all days all lists. However since realizing that sorting
  // LFGs is highly variable by endpoint (joined and owned differ from each other) that divider is kinda
  // meaningless. Especially since we already show the time in the card.
  // The merged All list and Former sort by startTime so those are the only ones we potentially want
  // to show the dividers in.
  const showDayInDividers = (selectedCruiseDay === 0 && endpoint === 'all') || endpoint === 'former';
  const listSeparator: ScheduleFlatListSeparator = showDayInDividers ? 'day' : 'none';

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          {enableFilters && (
            <>
              {/* Search isn't available to pre-registration users. */}
              {!preRegistrationMode && (
                <Item
                  title={'Search'}
                  iconName={AppIcons.search}
                  onPress={() => openPath(AppPaths.lfgSearch(endpoint))}
                />
              )}
              <LfgFilterMenu />
            </>
          )}
          <LfgListActionsMenu endpoint={endpoint} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [enableFilters, endpoint, openPath, preRegistrationMode]);

  const notificationHandler = useCallback(
    (event: WebSocketMessageEvent) => {
      const socketMessage = parseSocketMessage(event.data, SocketNotificationDataSchema);
      if (!socketMessage) {
        return;
      }
      if (SocketNotificationDataHelpers.getType(socketMessage) === NotificationTypeData.fezUnreadMsg) {
        void invalidateFez();
      } else {
        void refetch();
      }
    },
    [invalidateFez, refetch],
  );

  useEffect(() => {
    if (notificationSocket && isShown) {
      notificationSocket.addEventListener('message', notificationHandler);
    } else if (notificationSocket && !isShown) {
      notificationSocket.removeEventListener('message', notificationHandler);
    }
    return () => {
      if (notificationSocket) {
        notificationSocket.removeEventListener('message', notificationHandler);
      }
    };
  }, [isShown, notificationHandler, notificationSocket]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  useEffect(() => {
    if (!isLoading) {
      setFezList(fezzes);
      setShownOrderKey(orderKey);
      // The rows of a refresh reach the list here, a render after the refresh may have ended, so its order is
      // released with them.
      if (refreshedSinceShown.current) {
        refreshedSinceShown.current = false;
        releaseOrder();
      }
      onDataLoaded();
    }
  }, [fezzes, isLoading, onDataLoaded, orderKey, releaseOrder]);

  // Must stay below the effect above: a refresh that ends in the same render as its rows arrive is seen there first.
  useEffect(() => {
    refreshedSinceShown.current = refreshing;
  }, [refreshing]);

  /**
   * This operates more like an intent than a state.
   * When the user navigates from the NotificationsMenu it's almost certainly
   * because they want to see unread LFGs. All other cases should be normal.
   */
  useEffect(() => {
    if (onlyNewInitial !== undefined) {
      setLfgOnlyNew(onlyNewInitial);
    }
  }, [onlyNewInitial, setLfgOnlyNew]);

  // Reset switching state on error to prevent stuck loading spinner
  useEffect(() => {
    if (isError) {
      onQueryError();
    }
  }, [isError, onQueryError]);

  useEffect(() => {
    if (scrollToTopIntent) {
      listRef.current?.scrollToOffset({offset: 0, animated: false});
      // Going to the top and taking the cache's order are one request.
      releaseOrder();
    }
  }, [releaseOrder, scrollToTopIntent]);

  /**
   * Scroll to top when the endpoint changes.
   */
  useEffect(() => {
    listRef.current?.scrollToOffset({offset: 0, animated: false});
  }, [endpoint]);

  /**
   * showDayInCard used to be false for all lists. But with the added complexity of dividers
   * (see above) I think the consistency is more better with true.
   */
  return (
    // Full width: on a tablet the list is a grid that uses all of it. Phones and compact windows are unaffected.
    <AppView contentWidth={'full'}>
      {endpoint !== 'former' && (
        <ScheduleHeaderView
          selectedCruiseDay={selectedCruiseDay}
          setCruiseDay={handleSetCruiseDay}
          scrollToNow={endpoint === 'all' ? scrollToNow : undefined}
          enableAll={true}
        />
      )}
      <View style={[commonStyles.flex]}>
        {isLoading || isSwitchingDays ? (
          <View style={commonStyles.loadingContainer}>
            <ActivityIndicator size={'large'} />
          </View>
        ) : (
          <LFGFlatList
            listRef={listRef}
            items={shownFezList}
            showDayInDividers={showDayInDividers}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            separator={listSeparator}
            handleLoadNext={handleLoadNext}
            hasNextPage={hasNextPage}
            enableReportOnly={enableReportOnly}
            showDayInCard={true}
            listHeader={preRegistrationMode && fezList.length === 0 ? <LfgPreRegistrationEmptyView /> : listHeader}
            overScroll={true}
            tabletGrid={true}
            // The merged All list is in start order, so its grid groups by start time.
            gridSeparator={endpoint === 'all' && selectedCruiseDay !== 0 ? 'time' : undefined}
          />
        )}
      </View>
      {showFab && <LfgFAB cruiseDay={selectedCruiseDay} />}
    </AppView>
  );
};

interface LfgListScreenWithEndpointProps extends StackScreenProps<
  LfgStackParamList,
  typeof LfgStackComponents.lfgListScreen
> {}

/**
 * Middle component that handles route parameters and state management.
 *
 * The All/Joined/Owned source now lives in `LfgFilterContext` (it's a filter, selected from the
 * LfgFilterMenu), not local state. The route param is kept in sync in both directions so deep
 * links (`lfg/:endpoint?`) and the navigator's title keep working unchanged. 'former' is a separate
 * pushed screen and never writes into the context.
 */
const LfgListScreenWithEndpoint = ({navigation}: LfgListScreenWithEndpointProps) => {
  const params = useRouteParamsValue(LfgListParamsSchema);
  const scrollToTopIntent = useScrollToTopSignal();
  const {lfgSourceFilter, setLfgSourceFilter} = useLfgFilter();
  const isFormer = params.endpoint === 'former';
  // In pre-registration mode LfgFilterProvider holds the source on Owned, so this (and the
  // route param and title it syncs to) follows the source like any other selection.
  const endpoint: LfgListEndpoint = isFormer ? 'former' : lfgSourceFilter;

  // Tracks the last value written by either direction, so the two effects below don't fight.
  const lastSyncedRef = useRef<LfgListEndpoint | undefined>(undefined);

  // Adopt an externally-set route param (initial mount, deep link) into the context.
  useEffect(() => {
    // A link to /lfg replaces the params without one, and initialParams only applies on first mount.
    const param = params.endpoint ?? 'all';
    if (param !== 'former' && param !== lastSyncedRef.current) {
      lastSyncedRef.current = param;
      setLfgSourceFilter(param);
    }
  }, [params.endpoint, setLfgSourceFilter]);

  // Mirror context changes (from the filter menu) back onto the route param.
  useEffect(() => {
    if (!isFormer && lastSyncedRef.current !== lfgSourceFilter) {
      lastSyncedRef.current = lfgSourceFilter;
      navigation.setParams({endpoint: lfgSourceFilter});
    }
  }, [lfgSourceFilter, isFormer, navigation]);

  // Determine endpoint-specific props
  const enableFilters = endpoint !== 'former';
  const enableReportOnly = endpoint === 'former';
  const showFab = endpoint !== 'former';

  // Determine urlPath based on endpoint
  const urlPathMap: Record<LfgListEndpoint, string> = {
    all: '/lfg',
    joined: '/lfg/joined',
    owner: '/lfg/owned',
    former: '/lfg/former',
  };

  return (
    <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} urlPath={urlPathMap[endpoint]}>
      <LfgListScreenInner
        key={params.intent}
        endpoint={endpoint}
        enableFilters={enableFilters}
        enableReportOnly={enableReportOnly}
        showFab={showFab}
        onlyNewInitial={params.onlyNew}
        cruiseDayInitial={params.cruiseDay}
        scrollToTopIntent={scrollToTopIntent}
      />
    </DisabledFeatureScreen>
  );
};

export type Props = StackScreenProps<LfgStackParamList, typeof LfgStackComponents.lfgListScreen>;

/**
 * Main LFG list screen that handles route props and checkpoints.
 * This screen consolidates LfgFindScreen, LfgJoinedScreen, LfgOwnedScreen, and LfgFormerScreen.
 */
export const LfgListScreen = (props: Props) => {
  const params = useRouteParamsValue(LfgListParamsSchema);
  const {getLeftMainHeaderButtons, getLeftBackHeaderButtons} = useDrawer();

  useEffect(() => {
    const shouldShowBackButton = params.endpoint === 'former' && props.navigation.canGoBack();
    props.navigation.setOptions({
      headerLeft: shouldShowBackButton ? getLeftBackHeaderButtons : getLeftMainHeaderButtons,
    });
  }, [getLeftMainHeaderButtons, getLeftBackHeaderButtons, props.navigation, params.endpoint]);

  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.lfgHelp()} allowed={params.endpoint !== 'former'}>
        <LfgListScreenWithEndpoint {...props} />
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};
