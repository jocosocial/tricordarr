import {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Chip, List} from 'react-native-paper';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {CommunitySupportActionListItem} from '#src/Components/Lists/Items/CommunitySupport/CommunitySupportActionListItem';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {CommunitySupportReportActionsMenu} from '#src/Components/Menus/CommunitySupport/CommunitySupportReportActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommunitySupportReportIntent} from '#src/Enums/CommunitySupport';
import {useCommunitySupportCacheReducer} from '#src/Hooks/CommunitySupport/useCommunitySupportCacheReducer';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {createLogger} from '#src/Libraries/Logger';
import {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportDiscussionMutation} from '#src/Queries/CommunitySupport/CommunitySupportMutations';
import {useCommunitySupportReportQuery} from '#src/Queries/CommunitySupport/CommunitySupportQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';

const logger = createLogger('CommunitySupportReportScreen.tsx');

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.communitySupportReportScreen>;

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

/**
 * Detail view of one Community Support report: who filed it and who it concerns, what happened, a
 * button into its private discussion thread, and its timeline. The actions menu changes its status.
 */
const CommunitySupportReportScreenInner = ({navigation, route}: Props) => {
  const {reportID} = route.params;
  const {commonStyles} = useStyles();
  const {data: report, refetch, isLoading} = useCommunitySupportReportQuery(reportID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const discussionMutation = useCommunitySupportDiscussionMutation();
  const {startDiscussion} = useCommunitySupportCacheReducer();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.gapSmall,
        },
        discussion: {
          ...commonStyles.marginVerticalSmall,
        },
      }),
    [commonStyles],
  );

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <CommunitySupportReportActionsMenu reportID={reportID} />
        </MaterialHeaderButtons>
      </View>
    ),
    [reportID],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [navigation, getNavButtons]);

  const forumID = report?.forumID;

  /**
   * Opens the discussion thread, starting it first if the report has none. Starting is idempotent
   * on the server, so two people asking at once end up in the same thread. A failure has already
   * raised the error snackbar via useTokenAuthMutation, so it is only logged here.
   */
  const onDiscussion = useCallback(async () => {
    if (forumID) {
      navigation.push(CommonStackComponents.forumThreadScreen, {forumID});
      return;
    }
    try {
      const response = await discussionMutation.mutateAsync({reportID});
      startDiscussion(reportID, response.data.forumID);
      // The discussion endpoint returns only the thread, not the timeline entry it created.
      void refetch();
      navigation.push(CommonStackComponents.forumThreadScreen, {forumID: response.data.forumID});
    } catch (error) {
      logger.error('Community Support discussion start failed.', error);
    }
  }, [forumID, navigation, discussionMutation, reportID, startDiscussion, refetch]);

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
        <PaddedContentView padTop={true}>
          <View style={styles.header}>
            <Chip compact={true}>{report.statusLabel}</Chip>
          </View>
        </PaddedContentView>
        <DataFieldListItem title={'Report'} description={report.title} />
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
              onPress={() => navigation.push(CommonStackComponents.userProfileScreen, {userID: report.subject!.userID})}
            />
          </>
        ) : report.subjectName ? (
          <DataFieldListItem title={'About'} description={report.subjectName} />
        ) : null}
        <DataFieldListItem title={'Experienced'} description={yesNo(report.reporterExperienced)} />
        <DataFieldListItem title={'Witnessed'} description={yesNo(report.reporterWitnessed)} />
        <DataFieldListItem title={'Wants'} description={CommunitySupportReportIntent.getLabel(report.intent)} />
        <DataFieldListItem title={'May contact'} description={yesNo(report.mayContact)} />
        <DataFieldListItem title={'What happened'} description={report.experienceDescription} />
        {report.preferredOutcome ? (
          <DataFieldListItem title={'Preferred outcome'} description={report.preferredOutcome} />
        ) : null}
        {report.livedExperiences ? (
          <DataFieldListItem title={'Lived experiences'} description={report.livedExperiences} />
        ) : null}
        <PaddedContentView padTop={true}>
          <View style={styles.discussion}>
            <PrimaryActionButton
              buttonText={forumID ? 'Go to Discussion' : 'Start Discussion'}
              onPress={onDiscussion}
              disabled={discussionMutation.isPending}
              isLoading={discussionMutation.isPending}
              testID={'communitySupportDiscussion-button'}
            />
          </View>
        </PaddedContentView>
        <List.Subheader>Timeline</List.Subheader>
        {report.actions.map(action => (
          <CommunitySupportActionListItem key={action.id} action={action} />
        ))}
      </ScrollingContentView>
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
