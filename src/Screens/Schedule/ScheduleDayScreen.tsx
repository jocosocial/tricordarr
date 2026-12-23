import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {DayPlannerFAB} from '#src/Components/Buttons/FloatingActionButtons/DayPlannerFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ScheduleViewSwitch} from '#src/Components/Buttons/SegmentedButtons/ScheduleViewSwitch';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ScheduleFlatList} from '#src/Components/Lists/Schedule/ScheduleFlatList';
import {ScheduleDayScreenActionsMenu} from '#src/Components/Menus/Schedule/ScheduleDayScreenActionsMenu';
import {ScheduleEventFilterMenu} from '#src/Components/Menus/Schedule/ScheduleEventFilterMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScheduleHeaderView} from '#src/Components/Views/Schedule/ScheduleHeaderView';
import {ScheduleRoomsView} from '#src/Components/Views/Schedule/ScheduleRoomsView';
import {ScheduleYourDayView} from '#src/Components/Views/Schedule/ScheduleYourDayView';
import {TimezoneWarningView} from '#src/Components/Views/Warnings/TimezoneWarningView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useScheduleCruiseDay} from '#src/Context/Contexts/ScheduleCruiseDayContext';
import {useScheduleFilter} from '#src/Context/Contexts/ScheduleFilterContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useScheduleViewMode} from '#src/Hooks/Events/useScheduleViewMode';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToNow} from '#src/Hooks/List/useScrollToNow';
import {usePendingScheduleItems} from '#src/Hooks/Outbox/usePendingScheduleItems';
import {useCruiseDayPicker} from '#src/Hooks/Time/useCruiseDayPicker';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {mergePendingScheduleItems, type ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {buildScheduleList, resolveScheduleSources} from '#src/Libraries/Schedule';
import {getScheduleViewLayout, isViewSwitchBeside, YOUR_DAY_PANEL_WIDTH} from '#src/Libraries/ScheduleViewLayout';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventsQuery} from '#src/Queries/Events/EventQueries';
import {useLfgListQuery, usePersonalEventsQuery} from '#src/Queries/Fez/FezQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import type {EventData, FezData} from '#src/Structs/ControllerStructs';

const logger = createLogger('ScheduleDayScreen.tsx');

const styles = StyleSheet.create({
  switchBeside: {flexDirection: 'row', alignItems: 'center'},
  switchWrapBeside: {paddingRight: 16},
  switchWrapBelow: {alignItems: 'center', paddingBottom: 8},
  body: {flex: 1, flexDirection: 'row'},
});

interface ScheduleDayScreenActualProps {
  onlyNewInitial?: boolean;
  cruiseDayInitial?: number;
  setPersonalFilterInitial?: boolean;
  navigation: any;
}

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.scheduleDayScreen>;

/**
 * Inner component containing the actual schedule day logic.
 * This assumes MaintenanceMode and Disabled checkpoints have been handled. LFGs, personal events,
 * and the Day Planner FAB require an account and are gated on isLoggedIn individually below.
 */
const ScheduleDayScreenActual = ({
  navigation,
  onlyNewInitial,
  cruiseDayInitial,
  setPersonalFilterInitial,
}: ScheduleDayScreenActualProps) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {isTabletLayout} = useFormFactor();
  const {adjustedCruiseDayToday} = useCruise();
  const [viewMode, setViewMode] = useScheduleViewMode();
  // The space beside the rail, measured, since it decides how the views are laid out.
  const [contentWidth, setContentWidth] = useState(0);
  const handleContentLayout = useCallback((event: LayoutChangeEvent) => {
    setContentWidth(event.nativeEvent.layout.width);
  }, []);
  const listRef = useRef<FlashListRef<ScheduleListItem>>(null);
  // The Rooms view's own scroll to now, while it is on screen.
  const roomsScrollToNowRef = useRef<(() => void) | null>(null);
  const registerRoomsScrollToNow = useCallback((scrollToNow: (() => void) | null) => {
    roomsScrollToNowRef.current = scrollToNow;
  }, []);
  const [scheduleList, setScheduleList] = useState<(EventData | FezData)[]>([]);

  const {selectedCruiseDay: contextCruiseDay, setSelectedCruiseDay: setContextCruiseDay} = useScheduleCruiseDay();
  const {selectedCruiseDay, isSwitchingDays, handleSetCruiseDay, onDataLoaded, onQueryError} = useCruiseDayPicker({
    listRef,
    clearList: useCallback(() => setScheduleList([]), []),
    defaultCruiseDay: cruiseDayInitial,
    selectedCruiseDay: contextCruiseDay,
    setSelectedCruiseDay: setContextCruiseDay,
  });
  const {preRegistrationMode} = usePreRegistration();
  const {isLoggedIn} = useSession();
  const {scheduleFilterSettings, setEventSources, setEventPersonalUnreadFilter} = useScheduleFilter();
  const scheduleSources = useMemo(() => resolveScheduleSources(scheduleFilterSettings), [scheduleFilterSettings]);

  const {
    data: eventData,
    isFetching: isEventFetching,
    isError: isEventError,
    refetch: refetchEvents,
  } = useEventsQuery({
    cruiseDay: selectedCruiseDay === 0 ? undefined : selectedCruiseDay,
    location: scheduleFilterSettings.eventLocationFilter,
  });
  const {
    data: lfgOpenData,
    isFetching: isLfgOpenFetching,
    isError: isLfgOpenError,
    refetch: refetchLfgOpen,
    hasNextPage: openHasNextPage,
    fetchNextPage: openFetchNextPage,
  } = useLfgListQuery({
    cruiseDay: selectedCruiseDay === 0 ? undefined : selectedCruiseDay - 1,
    endpoint: 'open',
    hidePast: false,
    options: {
      enabled: scheduleSources.has('lfgOpen') && !preRegistrationMode && isLoggedIn,
    },
  });
  const {
    data: lfgJoinedData,
    isFetching: isLfgJoinedFetching,
    isError: isLfgJoinedError,
    refetch: refetchLfgJoined,
    hasNextPage: joinedHasNextPage,
    fetchNextPage: joinedFetchNextPage,
  } = useLfgListQuery({
    cruiseDay: selectedCruiseDay === 0 ? undefined : selectedCruiseDay - 1,
    endpoint: 'joined',
    hidePast: false,
    options: {
      enabled: scheduleSources.has('lfgJoined') && !preRegistrationMode && isLoggedIn,
    },
  });
  const {
    data: lfgOwnedData,
    isFetching: isLfgOwnedFetching,
    isError: isLfgOwnedError,
    refetch: refetchLfgOwned,
    hasNextPage: ownedHasNextPage,
    fetchNextPage: ownedFetchNextPage,
  } = useLfgListQuery({
    cruiseDay: selectedCruiseDay === 0 ? undefined : selectedCruiseDay - 1,
    endpoint: 'owner',
    hidePast: false,
    options: {
      enabled: scheduleSources.has('lfgOwned') && isLoggedIn,
    },
  });
  const {
    data: personalEventData,
    isFetching: isPersonalEventFetching,
    isError: isPersonalEventError,
    refetch: refetchPersonalEvents,
    hasNextPage: personalHasNextPage,
    fetchNextPage: personalFetchNextPage,
  } = usePersonalEventsQuery({
    cruiseDay: selectedCruiseDay === 0 ? undefined : selectedCruiseDay - 1,
    // Adding this one line (hidePast: false) does some magic to prevent SchedulePrivateEventsScreen
    // from not refetching private event data even though it is stale. I suspect React Query may be
    // seeing the staleTime from the other instance of the query and thinking that its data is still
    // valid even though it totally isn't. My other guess is that by making it align with the options
    // in SchedulePrivateEventsScreen it somehow fixes this because it makes the queryKeys the same
    // and subject to correct refetching.
    // https://github.com/jocosocial/tricordarr/issues/253
    hidePast: false,
    // Pre-registration users can only list the events they own, and have nothing unread.
    endpoint: preRegistrationMode ? 'owner' : 'joined',
    onlyNew: scheduleFilterSettings.eventPersonalUnreadFilter && !preRegistrationMode ? true : undefined,
    options: {
      enabled: scheduleSources.has('privateEvents') && isLoggedIn,
    },
  });

  const isFetching =
    isEventFetching || isLfgOpenFetching || isLfgJoinedFetching || isLfgOwnedFetching || isPersonalEventFetching;

  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      let refreshes: Promise<any>[] = [refetchEvents()];
      // LFGs and personal events require an account; skip refetching a source entirely while
      // it isn't enabled, mirroring the query `enabled` gates above. Pre-registration users only
      // have the sources they own.
      if (isLoggedIn) {
        if (scheduleSources.has('lfgOwned')) {
          refreshes.push(refetchLfgOwned());
        }
        if (scheduleSources.has('privateEvents')) {
          refreshes.push(refetchPersonalEvents());
        }
        if (!preRegistrationMode) {
          if (scheduleSources.has('lfgJoined')) {
            refreshes.push(refetchLfgJoined());
          }
          if (scheduleSources.has('lfgOpen')) {
            refreshes.push(refetchLfgOpen());
          }
        }
      }
      await Promise.all(refreshes);
    }, [
      refetchEvents,
      refetchLfgJoined,
      refetchLfgOwned,
      refetchLfgOpen,
      refetchPersonalEvents,
      preRegistrationMode,
      isLoggedIn,
      scheduleSources,
    ]),
    isRefreshing: isFetching,
  });

  // Private events queued on this device and not yet on the server, shown in their place in the day. Left
  // out when the list is narrowed to unread private events, which an unsent event cannot be.
  const pendingItems = usePendingScheduleItems(
    selectedCruiseDay === 0 ? undefined : selectedCruiseDay,
    scheduleSources.has('privateEvents') && isLoggedIn && !scheduleFilterSettings.eventPersonalUnreadFilter,
  );
  const displayList = useMemo(
    () => mergePendingScheduleItems(scheduleList, pendingItems),
    [scheduleList, pendingItems],
  );

  const {scrollToNow, scrollNowIndex} = useScrollToNow({
    items: displayList,
    listRef,
    selectedCruiseDay,
  });

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Search'} iconName={AppIcons.search} onPress={() => openPath(AppPaths.eventSearch())} />
          <ScheduleEventFilterMenu />
          <ScheduleDayScreenActionsMenu onRefresh={onRefresh} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [onRefresh, openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * This operates more like an intent than a state.
   * When the user navigates from the NotificationsMenu it's almost certainly
   * because they want to see personal events. All other cases should be normal.
   */
  useEffect(() => {
    if (setPersonalFilterInitial !== undefined) {
      setEventSources(setPersonalFilterInitial ? ['privateEvents'] : []);
    }
  }, [setPersonalFilterInitial, setEventSources]);

  /**
   * This operates more like an intent than a state.
   * When the user navigates from the NotificationsMenu it's almost certainly
   * because they want to see unread personal events. All other cases should be normal.
   */
  useEffect(() => {
    if (onlyNewInitial !== undefined) {
      // Reset to an explicit Private Events source first; setEventPersonalUnreadFilter(true)
      // then adds it back via the same rule the filter menu uses, keeping this one code path.
      setEventSources([]);
      setEventPersonalUnreadFilter(onlyNewInitial);
    }
  }, [onlyNewInitial, setEventSources, setEventPersonalUnreadFilter]);

  useEffect(() => {
    logger.debug('Starting buildScheduleList useEffect.');
    const listData = buildScheduleList(
      scheduleFilterSettings,
      lfgJoinedData,
      lfgOwnedData,
      lfgOpenData,
      eventData,
      personalEventData,
    );
    setScheduleList(listData);
    onDataLoaded();
    logger.debug('Finished buildScheduleList useEffect.');
  }, [scheduleFilterSettings, lfgJoinedData, lfgOwnedData, lfgOpenData, eventData, personalEventData, onDataLoaded]);

  // Reset switching state on error to prevent stuck loading spinner
  useEffect(() => {
    if (isEventError || isLfgOpenError || isLfgJoinedError || isLfgOwnedError || isPersonalEventError) {
      onQueryError();
    }
  }, [isEventError, isLfgOpenError, isLfgJoinedError, isLfgOwnedError, isPersonalEventError, onQueryError]);

  useEffect(() => {
    logger.debug('Firing pagination useEffect');
    if (scheduleSources.has('lfgOpen') && openHasNextPage) {
      void openFetchNextPage();
    }
    if (joinedHasNextPage) {
      void joinedFetchNextPage();
    }
    if (ownedHasNextPage) {
      void ownedFetchNextPage();
    }
    if (personalHasNextPage) {
      void personalFetchNextPage();
    }
  }, [
    scheduleSources,
    joinedFetchNextPage,
    joinedHasNextPage,
    openFetchNextPage,
    openHasNextPage,
    ownedFetchNextPage,
    ownedHasNextPage,
    personalFetchNextPage,
    personalHasNextPage,
  ]);

  // Tapping the selected day jumps to now in whichever view is showing.
  const handleScrollToNow = useCallback(() => {
    if (roomsScrollToNowRef.current) {
      roomsScrollToNowRef.current();
    } else {
      scrollToNow();
    }
  }, [scrollToNow]);

  // On tablets the view switch replaces the Day Planner button, which would cover cards and Rooms blocks.
  const viewLayout = getScheduleViewLayout({
    // Phones and compact windows have no switch and always show the list.
    mode: isTabletLayout ? viewMode : 'list',
    width: contentWidth,
    canShowYourDay: isLoggedIn,
  });
  const roomsEvents = useMemo(() => displayList.filter((item): item is EventData => 'eventID' in item), [displayList]);
  const switchBeside = isTabletLayout && isViewSwitchBeside(contentWidth);
  // All Days is not a day, so Your day and Rooms show today.
  const yourDayCruiseDay = selectedCruiseDay === 0 ? adjustedCruiseDayToday : selectedCruiseDay;
  const panelStyle = useMemo(
    () => ({
      width: YOUR_DAY_PANEL_WIDTH,
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderLeftColor: theme.colors.outline,
    }),
    [theme.colors.outline],
  );

  return (
    // Full width: on a tablet the list is a grid that uses all of it. Phones and compact windows are unaffected.
    <AppView contentWidth={'full'}>
      <TimezoneWarningView />
      <View style={commonStyles.flex} onLayout={handleContentLayout}>
        <View style={switchBeside ? styles.switchBeside : undefined}>
          <View style={switchBeside ? commonStyles.flex : undefined}>
            <ScheduleHeaderView
              selectedCruiseDay={selectedCruiseDay}
              setCruiseDay={handleSetCruiseDay}
              scrollToNow={handleScrollToNow}
              enableAll={true}
            />
          </View>
          {isTabletLayout && (
            <View style={switchBeside ? styles.switchWrapBeside : styles.switchWrapBelow}>
              <ScheduleViewSwitch value={viewMode} onChange={setViewMode} showYourDay={isLoggedIn} showRooms={true} />
            </View>
          )}
        </View>
        <View style={styles.body}>
          {viewLayout.showList && (
            <View style={commonStyles.flex}>
              {isSwitchingDays ? (
                <View style={commonStyles.loadingContainer}>
                  <ActivityIndicator size={'large'} />
                </View>
              ) : (
                <ScheduleFlatList
                  listRef={listRef}
                  items={displayList}
                  showDayInDividers={selectedCruiseDay === 0}
                  refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} enabled={false} />}
                  setRefreshing={setRefreshing}
                  initialScrollIndex={scrollNowIndex}
                  tabletGrid={true}
                  foldLongItems={selectedCruiseDay !== 0}
                />
              )}
            </View>
          )}
          {viewLayout.showRooms && (
            <View style={commonStyles.flex}>
              <ScheduleRoomsView
                events={roomsEvents}
                cruiseDay={yourDayCruiseDay}
                onRegisterScrollToNow={registerRoomsScrollToNow}
              />
            </View>
          )}
          {viewLayout.yourDay === 'panel' && (
            <View style={panelStyle}>
              <ScheduleYourDayView cruiseDay={yourDayCruiseDay} />
            </View>
          )}
          {viewLayout.yourDay === 'full' && (
            <View style={commonStyles.flex}>
              <ScheduleYourDayView cruiseDay={yourDayCruiseDay} />
            </View>
          )}
        </View>
      </View>
      {/* Day Planner is personal-event based and requires an account. */}
      {isLoggedIn && !isTabletLayout && <DayPlannerFAB selectedDay={selectedCruiseDay} />}
    </AppView>
  );
};

/**
 * Middleware component that handles route parameters.
 */
const ScheduleDayScreenInner = ({navigation, route}: Props) => {
  return (
    <ScheduleDayScreenActual
      key={route.params?.intent}
      navigation={navigation}
      onlyNewInitial={route.params?.onlyNew}
      cruiseDayInitial={route.params?.cruiseDay}
      setPersonalFilterInitial={route.params?.setPersonalFilter}
    />
  );
};

/**
 * Main schedule day screen that handles checkpoints.
 */
export const ScheduleDayScreen = (props: Props) => {
  const {getLeftMainHeaderButtons, getLeftBackHeaderButtons} = useDrawer();

  useEffect(() => {
    props.navigation.setOptions({
      headerLeft: props.route.params?.noDrawer ? getLeftBackHeaderButtons : getLeftMainHeaderButtons,
    });
  }, [getLeftMainHeaderButtons, getLeftBackHeaderButtons, props.navigation, props.route.params?.noDrawer]);

  return (
    <MaintenanceModeScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.schedule} urlPath={'/events'}>
        <ScheduleDayScreenInner {...props} />
      </DisabledFeatureScreen>
    </MaintenanceModeScreen>
  );
};
