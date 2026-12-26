import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ScheduleFlatList} from '#src/Components/Lists/Schedule/ScheduleFlatList';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ScheduleHeaderView} from '#src/Components/Views/Schedule/ScheduleHeaderView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToNow} from '#src/Hooks/List/useScrollToNow';
import {useCruiseDayPicker} from '#src/Hooks/Time/useCruiseDayPicker';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventsQuery} from '#src/Queries/Events/EventQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import type {EventData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.eventLocationScreen>;

/**
 * Events whose location matches a room name. Native counterpart to `/events?location=`. On a tablet the events are the
 * schedule's grid, divided by day when it shows all of them, and an event opens beside it.
 */
export const EventLocationScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.schedule} urlPath={'/events'}>
        <EventLocationScreenInner {...props} />
      </DisabledFeatureScreen>
    </LoggedInScreen>
  );
};

const EventLocationScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {location, cruiseDay: cruiseDayInitial} = route.params;
  const {commonStyles} = useStyles();
  const listRef = useRef<FlashListRef<EventData>>(null);
  const [eventList, setEventList] = useState<EventData[]>([]);

  const {selectedCruiseDay, isSwitchingDays, handleSetCruiseDay, onDataLoaded, onQueryError} = useCruiseDayPicker({
    listRef,
    clearList: useCallback(() => setEventList([]), []),
    defaultCruiseDay: cruiseDayInitial,
  });

  const {data, refetch, isLoading, isError} = useEventsQuery({
    location,
    cruiseDay: selectedCruiseDay === 0 ? undefined : selectedCruiseDay,
  });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {scrollToNow} = useScrollToNow({
    items: eventList,
    listRef,
    selectedCruiseDay,
  });

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.eventHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  useEffect(() => {
    if (data) {
      setEventList(data);
      onDataLoaded();
    }
  }, [data, onDataLoaded]);

  useEffect(() => {
    if (isError) {
      onQueryError();
    }
  }, [isError, onQueryError]);

  return (
    // Full width: on a tablet the list is a grid that uses all of it. Phones and compact windows are unaffected.
    <AppView contentWidth={'full'}>
      <ListTitleView title={location} />
      <ScheduleHeaderView
        selectedCruiseDay={selectedCruiseDay}
        setCruiseDay={handleSetCruiseDay}
        scrollToNow={scrollToNow}
        enableAll={true}
      />
      <View style={commonStyles.flex}>
        {isLoading || isSwitchingDays ? (
          <View style={commonStyles.loadingContainer}>
            <ActivityIndicator size={'large'} />
          </View>
        ) : (
          <ScheduleFlatList
            listRef={listRef}
            items={eventList}
            showDayInDividers={selectedCruiseDay === 0}
            separator={selectedCruiseDay === 0 ? 'day' : 'time'}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            tabletGrid={true}
          />
        )}
      </View>
    </AppView>
  );
};
