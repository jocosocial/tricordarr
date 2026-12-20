import moment from 'moment-timezone';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {MainTimeZoneScreenActionsMenu} from '#src/Components/Menus/Main/MainTimeZoneScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useClockSkewMs} from '#src/Hooks/Time/useClockSkewMs';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {AppPaths} from '#src/Libraries/AppPaths';
import useDateTime from '#src/Libraries/DateTime';
import {describeClockSkewStatus, getClockCorrectionMs} from '#src/Libraries/Time/ClockSkew';
import {formatUtcOffset, getDeviceTimeZoneID, getDeviceUtcOffsetSeconds} from '#src/Libraries/Time/DeviceTime';
import {describeZoneTableAge} from '#src/Libraries/Time/ZoneTable';
import {appSiteUrl} from '#src/Libraries/UrlParser';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useTimeZoneChangesQuery} from '#src/Queries/Admin/TimeZoneQueries';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {TimeZoneChangeRecord} from '#src/Structs/AdminControllerStructs';

const getCleanISOString = (dateString: string): string => {
  return new Date(dateString).toISOString().split('.')[0] + 'Z';
};

const TimeZoneListItem = ({record}: {record: TimeZoneChangeRecord}) => {
  const {setString} = useClipboard();
  return (
    <DataFieldListItem
      title={`${record.timeZoneID} (${record.timeZoneAbbrev}, UTC${moment.tz(record.timeZoneID).utcOffset()})`}
      description={`Effective at ${getCleanISOString(record.activeDate)}`}
      onLongPress={() => setString(record.timeZoneID)}
    />
  );
};

export const MainTimeZoneScreen = () => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.timeZoneHelp()}>
      <TimeZoneScreen />
    </PreRegistrationScreen>
  );
};

const TimeZoneScreen = () => {
  const openUrl = useOpenExternalUrl();
  const {data, refetch, dataUpdatedAt} = useTimeZoneChangesQuery();
  const {portTimeZoneID} = useServerProfile();
  const clockSkewMs = useClockSkewMs();
  // Ticks every minute and on resume, so a device zone change shows without restarting the app.
  const now = useDateTime('minute');
  // The device clock, for the table's fetch time, which was read from it: the corrected now with the correction taken off.
  const deviceNowMs = now.getTime() - getClockCorrectionMs(clockSkewMs);
  const deviceZoneID = getDeviceTimeZoneID();
  const deviceZoneDescription = `${deviceZoneID || 'Unknown'} (${formatUtcOffset(getDeviceUtcOffsetSeconds(now))})`;
  const navigation = useCommonStack();
  const {data: notificationData, refetch: refetchNotificationData} = useUserNotificationDataQuery();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchNotificationData()]);
    setRefreshing(false);
  };

  const getNavBarIcons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <MainTimeZoneScreenActionsMenu />
        </MaterialHeaderButtons>
      </View>
    ),
    [],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavBarIcons,
    });
  }, [getNavBarIcons, navigation]);

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <ListSection>
          <ListSubheader>Device Time</ListSubheader>
        </ListSection>
        <PaddedContentView padTop={true}>
          <Text>
            You can compare your device time to the server with the button below. Remember that if there is a
            discrepancy between the ship clocks and Twitarr, the ship clocks are always right and Twitarr is wrong.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'checkDeviceTime-button'}
            buttonText={'Check Device Time'}
            onPress={() => openUrl(appSiteUrl('time'))}
          />
        </PaddedContentView>
        <ListSection>
          <ListSubheader>Time Zone Changes</ListSubheader>
        </ListSection>
        {data ? (
          <DataFieldListItem
            title={'Last Updated'}
            description={dataUpdatedAt ? describeZoneTableAge(dataUpdatedAt, deviceNowMs) : 'Unknown'}
          />
        ) : (
          <DataFieldListItem
            title={'Not Loaded'}
            description={`The list of time zone changes has not been loaded, so port time (${portTimeZoneID}) is being used.`}
          />
        )}
        {data?.records.map((record, index) => {
          return <TimeZoneListItem key={index} record={record} />;
        })}
        {notificationData && (
          <View>
            <ListSection>
              <ListSubheader>Server Time Information</ListSubheader>
            </ListSection>
            <DataFieldListItem title={'Time'} description={notificationData.serverTime} />
            <DataFieldListItem title={'Device Clock'} description={describeClockSkewStatus(clockSkewMs)} />
            <DataFieldListItem title={'Device Time Zone'} description={deviceZoneDescription} />
            <DataFieldListItem title={'Time Zone ID'} description={notificationData.serverTimeZoneID} />
            <DataFieldListItem title={'Time Zone Abbreviation'} description={notificationData.serverTimeZone} />
            <DataFieldListItem title={'UTC Offset'} description={notificationData.serverTimeOffset / 60} />
          </View>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
