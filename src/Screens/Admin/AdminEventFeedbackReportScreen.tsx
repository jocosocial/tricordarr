import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {EventLocationActionsMenu} from '#src/Components/Menus/Events/EventLocationActionsMenu';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useCalcCruiseDayTime} from '#src/Hooks/Time/useCalcCruiseDayTime';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getEventTimeString} from '#src/Libraries/DateTime';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventFeedbackMarkMutation} from '#src/Queries/Admin/EventFeedbackMutations';
import {useEventFeedbackReportQuery} from '#src/Queries/Admin/EventFeedbackQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminEventFeedbackReportScreen>;

/**
 * Full details of a single shadow event feedback report.
 */
export const AdminEventFeedbackReportScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.eventFeedback} onlyWhenOffForAll={true}>
          <AdminEventFeedbackReportScreenInner {...props} />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * A single event feedback report for administrators. Where the page has room, what the host wrote is in a column of its
 * own beside the facts.
 */
const AdminEventFeedbackReportScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {feedbackID} = route.params;
  const {data: report, refetch, isLoading} = useEventFeedbackReportQuery({feedbackID});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const markMutation = useEventFeedbackMarkMutation();
  const {appConfig} = useConfig();
  const {tzAtTime} = useTimeZone();
  const {theme} = useAppTheme();
  const {commonStyles} = useStyles();
  const {pageSpace, onLayout} = usePageSpace();
  const calcDayTime = useCalcCruiseDayTime();
  const isActionable = report?.adminFields?.actionable ?? false;

  const handleActionableToggle = useCallback(() => {
    if (!report?.id || markMutation.isPending) {
      return;
    }
    markMutation.mutate({feedbackID: report.id, actionable: !isActionable});
  }, [isActionable, markMutation, report?.id]);

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          {report && (
            <Item
              title={'Actionable'}
              iconName={AppIcons.actionable}
              color={isActionable ? theme.colors.twitarrNeutralButton : undefined}
              onPress={handleActionableToggle}
              testID={'headerActionable-headerButton'}
            />
          )}
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => openPath(AppPaths.eventFeedbackHelp({mode: 'admin'}))}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [handleActionableToggle, isActionable, openPath, report, theme.colors.twitarrNeutralButton]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading && !report) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (!report) {
    return (
      <AppView>
        <PaddedContentView padTop={true}>
          <Text>Feedback report not found.</Text>
        </PaddedContentView>
      </AppView>
    );
  }

  const formatReportTime = (isoTime: string) =>
    getEventTimeString(
      isoTime,
      report.event?.timeZoneID ?? tzAtTime(new Date(isoTime)),
      appConfig.schedule.timeZoneLabelMode,
    );
  const eventTimeLabel = formatReportTime(report.eventTime);
  const filedAtLabel = report.reportModDate ? formatReportTime(report.reportModDate) : undefined;
  const followCount = report.adminFields?.followCount ?? 0;
  const forumPostCount = report.adminFields?.forumPostCount ?? 0;
  const forumID = report.adminFields?.forumID;
  const eventID = report.event?.eventID;

  /**
   * Opens the deck map for this report's location.
   */
  const handleMap = () => {
    openPath(AppPaths.map({location: report.eventLocation}));
  };

  /**
   * Opens the reports list limited to this reporting user.
   */
  const handleReportingUser = () => {
    openPath(AppPaths.adminEventFeedbackReports({userID: report.reportingUser.userID}));
  };

  // What the report is about and who filed it.
  const about = (
    <>
      <DataFieldListItem
        icon={AppIcons.events}
        title={'Event'}
        description={report.eventTitle}
        onPress={eventID ? () => openPath(AppPaths.event(eventID)) : undefined}
        chevron={!!eventID}
      />
      <EventLocationActionsMenu
        location={report.eventLocation}
        cruiseDay={calcDayTime(new Date(report.eventTime)).cruiseDay}
        onPress={handleMap}
        enableReports={true}
      />
      <DataFieldListItem icon={AppIcons.time} title={'Event Time'} description={eventTimeLabel} />
      <DataFieldListItem
        icon={AppIcons.user}
        title={'Reporting User'}
        description={getUserBylineString(report.reportingUser, true, true)}
        onPress={handleReportingUser}
        chevron={true}
      />
    </>
  );

  // What the host wrote.
  const answers = (
    <>
      <DataFieldListItem icon={AppIcons.user} title={'Host Name'} description={report.hostName} />
      <DataFieldListItem icon={AppIcons.description} title={'Attendance'} description={report.attendance} />
      {!!report.recapString.trim() && (
        <DataFieldListItem icon={AppIcons.description} title={'Recap'} description={report.recapString} />
      )}
      {!!report.issuesString.trim() && (
        <DataFieldListItem icon={AppIcons.description} title={'Issues'} description={report.issuesString} />
      )}
    </>
  );

  // What happened around the event, and when the report was filed.
  const activity = (
    <>
      <DataFieldListItem
        icon={AppIcons.favorite}
        title={'Follow Count'}
        description={`${followCount} ${followCount === 1 ? 'user is' : 'users are'} following this event.`}
      />
      <DataFieldListItem
        icon={AppIcons.forum}
        title={'Forum Posts'}
        description={`${forumPostCount} ${forumPostCount === 1 ? 'post' : 'posts'}`}
        onPress={forumID ? () => openPath(AppPaths.forumThread(forumID)) : undefined}
        chevron={!!forumID}
      />
      {filedAtLabel && <DataFieldListItem icon={AppIcons.time} title={'Filed At'} description={filedAtLabel} />}
    </>
  );

  const inColumns = pageSpace === 'columns';

  return (
    <AppView contentWidth={inColumns ? 'full' : 'reading'}>
      <View style={commonStyles.flex} onLayout={onLayout}>
        <ScrollingContentView
          isStack={true}
          overScroll={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          {inColumns ? (
            <ColumnsView
              preset={'equal'}
              columns={[
                <RowGroup key={'facts'}>
                  {about}
                  {activity}
                </RowGroup>,
                <RowGroup key={'answers'}>{answers}</RowGroup>,
              ]}
            />
          ) : (
            <RowGroup>
              {about}
              {answers}
              {activity}
            </RowGroup>
          )}
        </ScrollingContentView>
      </View>
    </AppView>
  );
};
