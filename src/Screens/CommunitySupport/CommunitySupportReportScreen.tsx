import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {List} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {CommunitySupportStatusBadge} from '#src/Components/Badges/CommunitySupportStatusBadge';
import {CommunitySupportStatusFAB} from '#src/Components/Buttons/FloatingActionButtons/CommunitySupportStatusFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {CommunitySupportActionListItem} from '#src/Components/Lists/Items/CommunitySupport/CommunitySupportActionListItem';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {CommunitySupportReportIntentHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {useCommunitySupportDiscussion} from '#src/Hooks/CommunitySupport/useCommunitySupportDiscussion';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportReportQuery} from '#src/Queries/CommunitySupport/CommunitySupportQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.communitySupportReportScreen>;

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

/**
 * Detail view of one Community Support report: who filed it and who it concerns, what happened, a
 * button into its private discussion thread, and its timeline. The Status FAB changes its status.
 */
const CommunitySupportReportScreenInner = ({navigation, route}: Props) => {
  const {reportID} = route.params;
  const {data: report, refetch, isLoading} = useCommunitySupportReportQuery(reportID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {openDiscussion, isPending: isDiscussionPending} = useCommunitySupportDiscussion();

  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        reportHeader: {
          ...commonStyles.surfaceVariant,
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.justifySpaceBetween,
          ...commonStyles.paddingRightSmall,
        },
      }),
    [commonStyles],
  );

  const forumID = report?.forumID;

  /**
   * Header button handler. Opens the discussion thread, or asks before starting one if the report has none.
   */
  const onDiscussion = useCallback(() => {
    openDiscussion({
      reportID,
      forumID,
      // The discussion endpoint returns only the thread, not the timeline entry it created.
      onStarted: () => {
        void refetch();
      },
    });
  }, [openDiscussion, reportID, forumID, refetch]);

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Discussion'}
            iconName={forumID ? AppIcons.forumActive : AppIcons.forum}
            onPress={onDiscussion}
            disabled={!report || isDiscussionPending}
            testID={'communitySupportDiscussion-headerButton'}
          />
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.communitySupportHelpScreen)}
            testID={'headerHelp-headerButton'}
          />
        </MaterialHeaderButtons>
      </View>
    ),
    [forumID, onDiscussion, report, isDiscussionPending, navigation],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [navigation, getNavButtons]);

  // The timeline reads newest first. createdAt is ISO8601, so the dates compare as strings.
  const actions = useMemo(
    () => [...(report?.actions ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [report?.actions],
  );

  if (isLoading || !report) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListSection>
          <View style={styles.reportHeader}>
            <ListSubheader>Report</ListSubheader>
            <CommunitySupportStatusBadge status={report.status} />
          </View>
          <DataFieldListItem title={'Title'} description={report.title} />
          <DataFieldListItem title={'Filed by'} description={`@${report.author.username} (${report.memberName})`} />
          <DataFieldListItem title={'When'} description={report.experienceTime} />
          <DataFieldListItem title={'Where'} description={report.experienceLocation} />
          {report.reporter ? (
            <>
              <List.Subheader>Reporter</List.Subheader>
              <UserListItem
                userHeader={report.reporter}
                onPress={() =>
                  navigation.push(CommonStackComponents.userProfileScreen, {userID: report.reporter!.userID})
                }
              />
            </>
          ) : null}
          {report.reporterName ? <DataFieldListItem title={'Reporter name'} description={report.reporterName} /> : null}
          {!report.reporter && report.reporterHandleText ? (
            <DataFieldListItem title={'Reporter handle'} description={report.reporterHandleText} />
          ) : null}
          {report.reporterCabin ? <DataFieldListItem title={'Cabin'} description={report.reporterCabin} /> : null}
          {report.subject ? (
            <>
              <List.Subheader>About</List.Subheader>
              <UserListItem
                userHeader={report.subject}
                onPress={() =>
                  navigation.push(CommonStackComponents.userProfileScreen, {userID: report.subject!.userID})
                }
              />
            </>
          ) : report.subjectName ? (
            <DataFieldListItem title={'About'} description={report.subjectName} />
          ) : null}
          <DataFieldListItem title={'Experienced'} description={yesNo(report.reporterExperienced)} />
          <DataFieldListItem title={'Witnessed'} description={yesNo(report.reporterWitnessed)} />
          <DataFieldListItem
            title={'Wants'}
            description={CommunitySupportReportIntentHelpers.getLabel(report.intent)}
          />
          <DataFieldListItem title={'May contact'} description={yesNo(report.mayContact)} />
          <DataFieldListItem title={'What happened'} description={report.experienceDescription} />
          {report.preferredOutcome ? (
            <DataFieldListItem title={'Preferred outcome'} description={report.preferredOutcome} />
          ) : null}
          {report.livedExperiences ? (
            <DataFieldListItem title={'Lived experiences'} description={report.livedExperiences} />
          ) : null}
        </ListSection>
        <ListSection>
          <ListSubheader>Timeline</ListSubheader>
          {actions.map(action => (
            <CommunitySupportActionListItem key={action.id} action={action} />
          ))}
        </ListSection>
      </ScrollingContentView>
      <CommunitySupportStatusFAB report={report} />
    </AppView>
  );
};

export const CommunitySupportReportScreen = (props: Props) => {
  return (
    <CommunitySupportFeatureScreen>
      <CommunitySupportReportScreenInner {...props} />
    </CommunitySupportFeatureScreen>
  );
};
