import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {ActivityIndicator, Menu, Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {ExpandHeaderButton} from '#src/Components/Buttons/HeaderButtons/ExpandHeaderButton';
import {UserFilterHeaderButton} from '#src/Components/Buttons/HeaderButtons/UserFilterHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ScheduleFlatList} from '#src/Components/Lists/Schedule/ScheduleFlatList';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScheduleOverlapTimelineView} from '#src/Components/Views/Schedule/ScheduleOverlapTimelineView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useFeature} from '#src/Context/Contexts/FeatureContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {ScheduleOverlapViewMode} from '#src/Enums/ScheduleOverlapViewMode';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useFezData} from '#src/Hooks/Fez/useFezData';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useCalcCruiseDayTime} from '#src/Hooks/Time/useCalcCruiseDayTime';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {eventsOverlap} from '#src/Libraries/DateTime';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventQuery, useEventsQuery} from '#src/Queries/Events/EventQueries';
import {useLfgListQuery, usePersonalEventsQuery} from '#src/Queries/Fez/FezQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {EventData, FezData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.scheduleOverlapScreen>;

/**
 * Shows what overlaps one event, LFG or private event. Loads the item by ID, from the cache the caller seeded, then
 * hands it to the timeline. Nothing is requested when the item's feature is known to be off.
 */
export const ScheduleOverlapScreen = (props: Props) => {
  const {getIsDisabled} = useFeature();
  const {fezID, eventID = ''} = props.route.params ?? {};
  if (fezID === undefined) {
    return (
      <DisabledFeatureScreen feature={SwiftarrFeature.schedule} urlPath={`/events/${eventID}`}>
        <ScheduleOverlapEventLoader {...props} eventID={eventID} />
      </DisabledFeatureScreen>
    );
  }
  // With only one of the two off, the loader has to find out which one the item is.
  if (getIsDisabled(SwiftarrFeature.friendlyfez) && getIsDisabled(SwiftarrFeature.personalevents)) {
    return <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} />;
  }
  return <ScheduleOverlapFezLoader {...props} fezID={fezID} />;
};

/**
 * Loads the LFG or private event the overlap view is for.
 */
const ScheduleOverlapFezLoader = ({fezID, ...props}: Props & {fezID: string}) => {
  const {fezData, error, refetch} = useFezData({fezID});
  const isPrivateEvent = !!fezData && FezTypeHelpers.isPrivateEventType(fezData.fezType);
  return (
    <DisabledFeatureScreen feature={isPrivateEvent ? SwiftarrFeature.personalevents : SwiftarrFeature.friendlyfez}>
      <LoadGateView data={fezData} error={error} refetch={refetch} errorMessage={'Unable to load this item.'}>
        {eventData => <ScheduleOverlapScreenInner {...props} eventData={eventData} />}
      </LoadGateView>
    </DisabledFeatureScreen>
  );
};

/**
 * Loads the official or shadow event the overlap view is for.
 */
const ScheduleOverlapEventLoader = ({eventID, ...props}: Props & {eventID: string}) => {
  const {data, error, refetch} = useEventQuery({eventID});
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this event.'}>
      {eventData => <ScheduleOverlapScreenInner {...props} eventData={eventData} />}
    </LoadGateView>
  );
};

const ScheduleOverlapScreenInner = ({
  navigation,
  eventData,
}: Props & {
  eventData: EventData | FezData;
}) => {
  const {commonStyles} = useStyles();
  const {appConfig} = useConfig();
  const {theme} = useAppTheme();
  const {isLoggedIn} = useSession();
  const calcDayTime = useCalcCruiseDayTime();
  const {getIsDisabled} = useFeature();
  const eventsEnabled = !getIsDisabled(SwiftarrFeature.schedule);
  const lfgsEnabled = !getIsDisabled(SwiftarrFeature.friendlyfez);
  const privateEventsEnabled = !getIsDisabled(SwiftarrFeature.personalevents);
  const {preRegistrationMode} = usePreRegistration();
  // Pre-registration users can't list what they've joined, only what they own.
  const fezEndpoint = preRegistrationMode ? 'owner' : 'joined';
  const listRef = useRef<FlashListRef<EventData | FezData>>(null);
  // Logged-out users have no favorites (isFavorite is always false, see the note in
  // src/Queries/Events/EventQueries.ts) and can't favorite, so they start on all events.
  const defaultOnlyYourEvents = isLoggedIn && appConfig.schedule.overlapOnlyYourEvents;
  const [onlyYourEvents, setOnlyYourEvents] = useState(defaultOnlyYourEvents);
  // Fixed-width lanes that scroll sideways on the timeline view. Starts from the user's setting.
  const [expanded, setExpanded] = useState(appConfig.schedule.expandTimelinesByDefault);
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();

  // Extract startTime, endTime, and cruiseDay from eventData
  const inputStartTime = eventData.startTime;
  const inputEndTime = eventData.endTime;
  const cruiseDay = useMemo(() => {
    if (!inputStartTime) {
      return undefined;
    }
    // Use timezone-aware cruise day calculation
    const cruiseDayTime = calcDayTime(new Date(inputStartTime));
    return cruiseDayTime.cruiseDay;
  }, [inputStartTime, calcDayTime]);

  // Query all three data types for the same cruiseDay
  const {
    data: eventDataQuery,
    isFetching: isEventFetching,
    isLoading: isEventLoading,
    refetch: refetchEvents,
  } = useEventsQuery({
    cruiseDay: cruiseDay,
    options: {
      enabled: cruiseDay !== undefined && eventsEnabled,
    },
  });

  const {
    data: lfgOpenData,
    isFetching: isLfgOpenFetching,
    isLoading: isLfgOpenLoading,
    refetch: refetchLfgOpen,
  } = useLfgListQuery({
    cruiseDay: cruiseDay !== undefined ? cruiseDay - 1 : undefined,
    endpoint: 'open',
    hidePast: false,
    options: {
      enabled: cruiseDay !== undefined && lfgsEnabled && !preRegistrationMode && appConfig.schedule.eventsShowOpenLfgs,
    },
  });

  const {
    data: lfgJoinedData,
    isFetching: isLfgJoinedFetching,
    isLoading: isLfgJoinedLoading,
    refetch: refetchLfgJoined,
  } = useLfgListQuery({
    cruiseDay: cruiseDay !== undefined ? cruiseDay - 1 : undefined,
    endpoint: fezEndpoint,
    hidePast: false,
    options: {
      enabled: cruiseDay !== undefined && lfgsEnabled,
    },
  });

  const {
    data: personalEventData,
    isFetching: isPersonalEventFetching,
    isLoading: isPersonalEventLoading,
    refetch: refetchPersonalEvents,
  } = usePersonalEventsQuery({
    cruiseDay: cruiseDay !== undefined ? cruiseDay - 1 : undefined,
    hidePast: false,
    endpoint: fezEndpoint,
    options: {
      enabled: cruiseDay !== undefined && privateEventsEnabled,
    },
  });

  // Get the ID of the route's eventData to ensure it's always included
  const routeEventId = 'fezID' in eventData ? eventData.fezID : eventData.eventID;

  // Combine and filter all items
  const filteredItems = useMemo(() => {
    if (!inputStartTime || !inputEndTime) {
      return [];
    }

    const allItems: (EventData | FezData)[] = [];

    // Add Events
    if (eventsEnabled && eventDataQuery) {
      allItems.push(...eventDataQuery);
    }

    // Add LFGs
    if (lfgOpenData && appConfig.schedule.eventsShowOpenLfgs && !onlyYourEvents) {
      lfgOpenData.pages.forEach(page => {
        allItems.push(...page.fezzes);
      });
    }
    if (lfgJoinedData) {
      lfgJoinedData.pages.forEach(page => {
        allItems.push(...page.fezzes);
      });
    }

    // Add PersonalEvents
    if (personalEventData) {
      personalEventData.pages.forEach(page => {
        allItems.push(...page.fezzes);
      });
    }

    // The opened item may be in no query result, e.g. an unjoined LFG, since the open LFG query is excluded under
    // the Only Your Events filter or by the setting. Gated on eventDataQuery so the loading spinner, which relies on
    // an empty filteredItems, still shows on first load.
    const isFirstLoad = eventsEnabled && !eventDataQuery;
    if (!isFirstLoad && !allItems.some(item => ('fezID' in item ? item.fezID : item.eventID) === routeEventId)) {
      allItems.push(eventData);
    }

    // Filter by time overlap
    const overlappingItems = allItems.filter(item => {
      if (!item.startTime || !item.endTime) {
        return false;
      }
      if (!eventsOverlap(inputStartTime, inputEndTime, item.startTime, item.endTime)) {
        return false;
      }
      // Always include the route's eventData, even if it exceeds overlapExcludeDurationHours
      const itemId = 'fezID' in item ? item.fezID : item.eventID;
      if (itemId === routeEventId) {
        return true;
      }
      // A threshold of 0 disables the duration filter.
      if (appConfig.schedule.overlapExcludeDurationHours <= 0) {
        return true;
      }
      // Filter out events with duration >= overlapExcludeDurationHours
      const durationHours = (new Date(item.endTime).getTime() - new Date(item.startTime).getTime()) / (1000 * 60 * 60);
      if (durationHours >= appConfig.schedule.overlapExcludeDurationHours) {
        return false;
      }
      return true;
    });

    // Filter by feature flags. Preregistration needs no filtering here: the open LFG query is off
    // and the others only return the user's own LFGs and events.
    const featureFilteredItems = overlappingItems.filter(item => {
      // Only filter FezData items (LFGs and personal events)
      if ('fezID' in item) {
        // Exclude LFGs if feature is disabled
        if (FezTypeHelpers.isLFGType(item.fezType)) {
          if (!lfgsEnabled) {
            return false;
          }
        }
        // Exclude private events if feature is disabled
        if (FezTypeHelpers.isPrivateEventType(item.fezType)) {
          if (!privateEventsEnabled) {
            return false;
          }
        }
      }
      return true;
    });

    // Only your events: keep joined/personal items, favorited events, and always the opened item itself.
    if (onlyYourEvents) {
      const userFilteredItems = featureFilteredItems.filter(item => {
        if (('fezID' in item ? item.fezID : item.eventID) === routeEventId) {
          return true;
        }
        if ('fezID' in item) {
          return true; // already from joined/personal queries
        }
        return item.isFavorite === true;
      });
      // Sort by startTime
      return userFilteredItems.sort((a, b) => {
        if (a.startTime && b.startTime) {
          return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
        }
        // Return 0 if both startTime are undefined (order remains unchanged)
        return 0;
      });
    }

    // Sort by startTime
    return featureFilteredItems.sort((a, b) => {
      if (a.startTime && b.startTime) {
        return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      }
      // Return 0 if both startTime are undefined (order remains unchanged)
      return 0;
    });
  }, [
    inputStartTime,
    inputEndTime,
    eventData,
    routeEventId,
    eventDataQuery,
    lfgOpenData,
    lfgJoinedData,
    personalEventData,
    onlyYourEvents,
    appConfig.schedule.overlapExcludeDurationHours,
    appConfig.schedule.eventsShowOpenLfgs,
    eventsEnabled,
    lfgsEnabled,
    privateEventsEnabled,
  ]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        hint: {
          ...commonStyles.paddingVerticalSmall,
          ...commonStyles.paddingHorizontal,
        },
        hintText: {
          textAlign: 'center',
          color: theme.colors.onSurfaceVariant,
        },
      }),
    [commonStyles, theme.colors.onSurfaceVariant],
  );

  const isFetching = isEventFetching || isLfgOpenFetching || isLfgJoinedFetching || isPersonalEventFetching;

  const {refreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      // A refetch ignores `enabled`, so this leaves out the queries that are off.
      await Promise.all([
        eventsEnabled && refetchEvents(),
        lfgsEnabled && refetchLfgJoined(),
        privateEventsEnabled && refetchPersonalEvents(),
        lfgsEnabled && !preRegistrationMode && appConfig.schedule.eventsShowOpenLfgs && refetchLfgOpen(),
      ]);
    }, [
      eventsEnabled,
      lfgsEnabled,
      privateEventsEnabled,
      refetchEvents,
      refetchLfgOpen,
      refetchLfgJoined,
      refetchPersonalEvents,
      preRegistrationMode,
      appConfig.schedule.eventsShowOpenLfgs,
    ]),
    isRefreshing: isFetching,
  });

  const isLoading = isEventLoading || isLfgOpenLoading || isLfgJoinedLoading || isPersonalEventLoading;

  // Nothing but the opened item is left, so point at the filter. `every` is also true for an empty list.
  // Gated on the first load, not on fetching, so the hint stays put through a pull-to-refresh.
  const showFilterHint =
    onlyYourEvents &&
    !isLoading &&
    filteredItems.every(item => ('fezID' in item ? item.fezID : item.eventID) === routeEventId);

  // Rendered inside the timeline or list rather than above it, so it scrolls and refreshes with the content.
  const filterHint = showFilterHint ? (
    <View style={styles.hint}>
      <Text style={styles.hintText}>
        No other events of yours overlap with this one. Turn off the Only Your Events filter in the header above to see
        all events.
      </Text>
    </View>
  ) : undefined;

  // Changing the default in Settings (reachable from this screen's Actions menu) or logging in applies when you come
  // back; the effect only fires when the default's value changes, so it never undoes a toggle otherwise.
  useEffect(() => setOnlyYourEvents(defaultOnlyYourEvents), [defaultOnlyYourEvents]);

  // Expand only applies to the timeline; the list view has no lanes.
  const isTimelineMode = appConfig.schedule.overlapViewMode === ScheduleOverlapViewMode.timeline;

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          {isTimelineMode && <ExpandHeaderButton expanded={expanded} onPress={() => setExpanded(!expanded)} />}
          <UserFilterHeaderButton
            title={'Only Your Events'}
            active={onlyYourEvents}
            onPress={() => setOnlyYourEvents(!onlyYourEvents)}
          />
          <AppMenu
            visible={visible}
            onDismiss={closeMenu}
            anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
            <Menu.Item
              title={'Settings'}
              leadingIcon={AppIcons.settings}
              onPress={() => {
                closeMenu();
                openPath(AppPaths.eventSettings());
              }}
            />
            <Menu.Item
              title={'Help'}
              leadingIcon={AppIcons.help}
              onPress={() => {
                closeMenu();
                openPath(AppPaths.scheduleOverlapHelp());
              }}
            />
          </AppMenu>
        </MaterialHeaderButtons>
      </View>
    );
  }, [isTimelineMode, expanded, onlyYourEvents, visible, closeMenu, openMenu, openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <AppView contentWidth={'full'}>
      <View style={commonStyles.flex}>
        {isFetching && filteredItems.length === 0 ? (
          <View style={commonStyles.loadingContainer}>
            <ActivityIndicator size={'large'} />
          </View>
        ) : isTimelineMode && cruiseDay !== undefined && filteredItems.length > 0 ? (
          <ScheduleOverlapTimelineView
            items={filteredItems}
            cruiseDay={cruiseDay}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            pinnedItemId={routeEventId}
            header={filterHint}
            expanded={expanded}
          />
        ) : (
          <ScheduleFlatList
            items={filteredItems}
            listRef={listRef}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            separator={'time'}
            highlightedItemId={routeEventId}
            tabletGrid={true}
            headerContent={filterHint}
          />
        )}
      </View>
    </AppView>
  );
};
