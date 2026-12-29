import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {EventFeedbackReportListItem} from '#src/Components/Lists/Items/Admin/EventFeedbackReportListItem';
import {EventFeedbackLocationFilterMenu} from '#src/Components/Menus/EventFeedback/EventFeedbackLocationFilterMenu';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ScheduleHeaderView} from '#src/Components/Views/Schedule/ScheduleHeaderView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useAppFlashList} from '#src/Hooks/List/useAppFlashList';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useCalcCruiseDayTime} from '#src/Hooks/Time/useCalcCruiseDayTime';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getRoomName, getUniqueRoomNames} from '#src/Libraries/Ship';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventFeedbackReportsQuery} from '#src/Queries/Admin/EventFeedbackQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {EventFeedbackReport} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminEventFeedbackReportsScreen>;

type EventFeedbackReportWithId = EventFeedbackReport & {id: string};

/**
 * Admin list of shadow event feedback reports.
 */
export const AdminEventFeedbackReportsScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.eventFeedback} onlyWhenOffForAll={true}>
          <AdminEventFeedbackReportsScreenInner {...props} />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminEventFeedbackReportsScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const listRef = useRef<FlashListRef<EventFeedbackReportWithId>>(null);
  const {data: reports, refetch, isLoading} = useEventFeedbackReportsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const [locationName, setLocationName] = useState<string | undefined>(undefined);
  const [selectedCruiseDay, setSelectedCruiseDay] = useState(0);
  const calcDayTime = useCalcCruiseDayTime();
  const locationParam = route.params?.location;
  const userIDParam = route.params?.userID;
  const hasQueryFilter = Boolean(locationParam || userIDParam);

  const reportsWithIds = useMemo(
    () => (reports ?? []).filter((report): report is EventFeedbackReportWithId => !!report.id),
    [reports],
  );

  const locations = useMemo(
    () => getUniqueRoomNames(reportsWithIds.map(report => report.eventLocation)),
    [reportsWithIds],
  );

  const filteredReports = useMemo(() => {
    let result = reportsWithIds;
    if (locationParam) {
      const selectedRoom = locationParam.toLowerCase();
      result = result.filter(report => getRoomName(report.eventLocation).toLowerCase() === selectedRoom);
    }
    if (userIDParam) {
      result = result.filter(report => report.reportingUser.userID === userIDParam);
    }
    if (!hasQueryFilter && locationName) {
      const selectedRoom = locationName.toLowerCase();
      result = result.filter(report => getRoomName(report.eventLocation).toLowerCase() === selectedRoom);
    }
    if (!hasQueryFilter && selectedCruiseDay !== 0) {
      result = result.filter(report => calcDayTime(new Date(report.eventTime)).cruiseDay === selectedCruiseDay);
    }
    return result;
  }, [calcDayTime, hasQueryFilter, locationName, locationParam, reportsWithIds, selectedCruiseDay, userIDParam]);

  useEmptyListPane(!!reports && filteredReports.length === 0);

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          {!hasQueryFilter && (
            <>
              <Item
                title={'Stats'}
                iconName={AppIcons.statistics}
                onPress={() => openPath(AppPaths.adminEventFeedbackStats())}
              />
              <EventFeedbackLocationFilterMenu
                locations={locations}
                locationName={locationName}
                onLocationChange={setLocationName}
              />
            </>
          )}
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => openPath(AppPaths.eventFeedbackHelp({mode: 'admin'}))}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [hasQueryFilter, locationName, locations, openPath]);

  const renderItem = useCallback(({item}: {item: EventFeedbackReportWithId}) => {
    return <EventFeedbackReportListItem report={item} />;
  }, []);

  const {getListSeparator, getListFooter} = useAppFlashList({data: filteredReports});

  const keyExtractor = useCallback((item: EventFeedbackReportWithId) => item.id, []);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading && !reports) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      {!hasQueryFilter && (
        <ScheduleHeaderView
          selectedCruiseDay={selectedCruiseDay}
          setCruiseDay={setSelectedCruiseDay}
          enableAll={true}
        />
      )}
      {locationParam && <ListTitleView title={locationParam} />}
      {userIDParam && filteredReports[0]?.reportingUser && (
        <ListTitleView title={getUserBylineString(filteredReports[0].reportingUser, false, true, 'Reports by')} />
      )}
      <AppFlashList<EventFeedbackReportWithId>
        ref={listRef}
        data={filteredReports}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        restoreScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderListFooter={getListFooter}
        renderItemSeparator={getListSeparator}
      />
    </AppView>
  );
};
