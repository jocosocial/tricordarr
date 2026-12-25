import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ScheduleDayScreenActionsMenu} from '#src/Components/Menus/Schedule/ScheduleDayScreenActionsMenu';
import {ScheduleEventFilterMenu} from '#src/Components/Menus/Schedule/ScheduleEventFilterMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScheduleHeaderView} from '#src/Components/Views/Schedule/ScheduleHeaderView';
import {ScheduleRoomsView} from '#src/Components/Views/Schedule/ScheduleRoomsView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useScheduleCruiseDay} from '#src/Context/Contexts/ScheduleCruiseDayContext';
import {useScheduleFilter} from '#src/Context/Contexts/ScheduleFilterContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {buildScheduleList} from '#src/Libraries/Schedule';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventsQuery} from '#src/Queries/Events/EventQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {EventData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.scheduleRoomsScreen>;

/**
 * The events of one cruise day by room. The day and the event filters are the schedule's own, so going back to the
 * schedule finds the same day. It shows events only: LFGs and private events have no room.
 */
const ScheduleRoomsScreenInner = ({navigation}: Pick<Props, 'navigation'>) => {
  const openPath = useOpenPath();
  const {adjustedCruiseDayToday} = useCruise();
  const {selectedCruiseDay: contextCruiseDay, setSelectedCruiseDay} = useScheduleCruiseDay();
  // All Days is not a day, so it shows today. It is not written back until the user picks a day, as in the Day Planner.
  const cruiseDay = contextCruiseDay === 0 ? adjustedCruiseDayToday : contextCruiseDay;
  const {scheduleFilterSettings} = useScheduleFilter();
  const {data, error, refetch} = useEventsQuery({
    cruiseDay,
    location: scheduleFilterSettings.eventLocationFilter,
  });

  const {refreshing, onRefresh} = useRefresh({refresh: refetch});

  const events = useMemo(
    () =>
      data &&
      buildScheduleList(
        // Whichever sources the schedule list shows, this screen is the events.
        {...scheduleFilterSettings, eventSources: ['officialEvents']},
        undefined,
        undefined,
        undefined,
        data,
      ).filter((item): item is EventData => 'eventID' in item),
    [data, scheduleFilterSettings],
  );

  const scrollToNowRef = useRef<(() => void) | null>(null);
  const registerScrollToNow = useCallback((scrollToNow: (() => void) | null) => {
    scrollToNowRef.current = scrollToNow;
  }, []);
  const scrollToNow = useCallback(() => scrollToNowRef.current?.(), []);

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Search'} iconName={AppIcons.search} onPress={() => openPath(AppPaths.eventSearch())} />
          <ScheduleEventFilterMenu />
          <ScheduleDayScreenActionsMenu onRefresh={onRefresh} />
        </MaterialHeaderButtons>
      </View>
    ),
    [onRefresh, openPath],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  return (
    <AppView contentWidth={'full'}>
      <ScheduleHeaderView selectedCruiseDay={cruiseDay} setCruiseDay={setSelectedCruiseDay} scrollToNow={scrollToNow} />
      {events ? (
        <ScheduleRoomsView events={events} cruiseDay={cruiseDay} onRegisterScrollToNow={registerScrollToNow} />
      ) : error ? (
        <ErrorView
          message={'Unable to load the schedule.'}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onRetry={onRefresh}
        />
      ) : (
        <LoadingView />
      )}
    </AppView>
  );
};

/**
 * The schedule by room, opened from the schedule's menu on a tablet.
 */
export const ScheduleRoomsScreen = ({navigation}: Props) => (
  <DisabledFeatureScreen feature={SwiftarrFeature.schedule} urlPath={'/events'}>
    <ScheduleRoomsScreenInner navigation={navigation} />
  </DisabledFeatureScreen>
);
