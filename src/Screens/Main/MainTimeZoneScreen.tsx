import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {MainTimeZoneScreenActionsMenu} from '#src/Components/Menus/Main/MainTimeZoneScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {TimeComparisonView} from '#src/Components/Views/Time/TimeComparisonView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useClockSkewMs} from '#src/Hooks/Time/useClockSkewMs';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {AppPaths} from '#src/Libraries/AppPaths';
import useDateTime, {getTimeZoneLabel} from '#src/Libraries/DateTime';
import {describeClockSkewStatus, getClockCorrectionMs} from '#src/Libraries/Time/ClockSkew';
import {formatGmtOffset, getDeviceTimeZoneID, getDeviceUtcOffsetSeconds} from '#src/Libraries/Time/DeviceTime';
import {describeZoneTableAge} from '#src/Libraries/Time/ZoneTable';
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
      title={`${record.timeZoneID} (${record.timeZoneAbbrev}, ${getTimeZoneLabel(record.timeZoneID, record.activeDate)})`}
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

/**
 * The ship's clock beside the device's, with the facts behind them. On a tablet the clocks take one half and the facts
 * the other.
 */
const TimeZoneScreen = () => {
  const {commonStyles} = useStyles();
  const {pageSpace, onLayout} = usePageSpace();
  const {data, refetch, dataUpdatedAt} = useTimeZoneChangesQuery();
  const {portTimeZoneID} = useServerProfile();
  const clockSkewMs = useClockSkewMs();
  // Ticks every minute and on resume, so a device zone change shows without restarting the app.
  const now = useDateTime('minute');
  // The device clock, for the table's fetch time, which was read from it: the corrected now with the correction taken off.
  const deviceNowMs = now.getTime() - getClockCorrectionMs(clockSkewMs);
  const deviceZoneID = getDeviceTimeZoneID();
  const deviceZoneDescription = `${deviceZoneID || 'Unknown'} (${formatGmtOffset(getDeviceUtcOffsetSeconds(now))})`;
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

  const deviceInformation = (
    <RowGroup title={'Device Time Information'}>
      <DataFieldListItem title={'Time Zone'} description={deviceZoneDescription} />
      <DataFieldListItem title={'Clock'} description={describeClockSkewStatus(clockSkewMs)} />
    </RowGroup>
  );
  const serverInformation = notificationData && (
    <RowGroup title={'Server Time Information'}>
      <DataFieldListItem title={'Time'} description={notificationData.serverTime} />
      <DataFieldListItem
        title={'Time Zone'}
        description={`${notificationData.serverTimeZoneID} (${notificationData.serverTimeZone}, ${formatGmtOffset(notificationData.serverTimeOffset)})`}
      />
    </RowGroup>
  );
  const timeZoneChanges = (
    <RowGroup title={'Time Zone Changes'}>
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
    </RowGroup>
  );

  // Measured outside the scroll view, whose content column is capped, so the width that decides columns doesn't depend
  // on the cap it then chooses.
  const inColumns = pageSpace === 'columns';

  return (
    <AppView contentWidth={inColumns ? 'full' : 'reading'}>
      <View style={commonStyles.flex} onLayout={onLayout}>
        <ScrollingContentView
          isStack={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={refresh} />}>
          {inColumns ? (
            <ColumnsView
              preset={'equal'}
              columns={[
                <TimeComparisonView key={'clocks'} />,
                <React.Fragment key={'information'}>
                  {serverInformation}
                  {deviceInformation}
                  {timeZoneChanges}
                </React.Fragment>,
              ]}
            />
          ) : (
            <>
              <TimeComparisonView />
              {deviceInformation}
              {serverInformation}
              {timeZoneChanges}
            </>
          )}
        </ScrollingContentView>
      </View>
    </AppView>
  );
};
