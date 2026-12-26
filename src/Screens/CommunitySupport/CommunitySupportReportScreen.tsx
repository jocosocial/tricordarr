import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {CommunitySupportStatusBadge} from '#src/Components/Badges/CommunitySupportStatusBadge';
import {CommunitySupportStatusFAB} from '#src/Components/Buttons/FloatingActionButtons/CommunitySupportStatusFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {CommunitySupportActionListItem} from '#src/Components/Lists/Items/CommunitySupport/CommunitySupportActionListItem';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {CommunitySupportReportIntentHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {useCommunitySupportDiscussion} from '#src/Hooks/CommunitySupport/useCommunitySupportDiscussion';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportReportQuery} from '#src/Queries/CommunitySupport/CommunitySupportQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.communitySupportReportScreen>;

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

/**
 * Detail view of one Community Support report: who filed it and who it concerns, what happened, a
 * button into its private discussion thread, and its timeline. The Status FAB changes its status.
 * Where the page has room, the people and flags sit in a sidebar beside the narrative and timeline.
 */
const CommunitySupportReportScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {reportID} = route.params;
  const {data: report, refetch, isLoading} = useCommunitySupportReportQuery(reportID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {openDiscussion, isPending: isDiscussionPending} = useCommunitySupportDiscussion();

  const {commonStyles} = useStyles();
  const {pageSpace, onLayout} = usePageSpace();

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
            onPress={() => openPath(AppPaths.communitySupportHelp())}
            testID={'headerHelp-headerButton'}
          />
        </MaterialHeaderButtons>
      </View>
    ),
    [forumID, onDiscussion, report, isDiscussionPending, openPath],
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

  const openUser = (userID: string) => openPath(AppPaths.userProfile(userID));
  const hasReporter = !!(report.reporter || report.reporterName || report.reporterHandleText || report.reporterCabin);
  const hasSubject = !!(report.subject || report.subjectName);

  // The people involved and the flags, which the sidebar holds.
  const people = (
    <>
      <RowGroup>
        <DataFieldListItem title={'Filed by'} description={`@${report.author.username} (${report.memberName})`} />
        <DataFieldListItem title={'When'} description={report.experienceTime} />
        <DataFieldListItem title={'Where'} description={report.experienceLocation} />
      </RowGroup>
      {hasReporter && (
        <RowGroup title={'Reporter'}>
          {report.reporter && (
            <UserListItem userHeader={report.reporter} onPress={() => openUser(report.reporter!.userID)} />
          )}
          {report.reporterName ? <DataFieldListItem title={'Name'} description={report.reporterName} /> : null}
          {!report.reporter && report.reporterHandleText ? (
            <DataFieldListItem title={'Handle'} description={report.reporterHandleText} />
          ) : null}
          {report.reporterCabin ? (
            <DataFieldListItem inline={true} title={'Cabin'} description={report.reporterCabin} />
          ) : null}
        </RowGroup>
      )}
      {hasSubject && (
        <RowGroup title={'About'}>
          {report.subject ? (
            <UserListItem userHeader={report.subject} onPress={() => openUser(report.subject!.userID)} />
          ) : (
            <DataFieldListItem title={'Name'} description={report.subjectName} />
          )}
        </RowGroup>
      )}
      <RowGroup title={'Details'}>
        <DataFieldListItem inline={true} title={'Experienced'} description={yesNo(report.reporterExperienced)} />
        <DataFieldListItem inline={true} title={'Witnessed'} description={yesNo(report.reporterWitnessed)} />
        <DataFieldListItem
          inline={true}
          title={'Wants'}
          description={CommunitySupportReportIntentHelpers.getLabel(report.intent)}
        />
        <DataFieldListItem inline={true} title={'May contact'} description={yesNo(report.mayContact)} />
      </RowGroup>
    </>
  );

  // What happened and what has been done since, which take the wide column.
  const story = (
    <>
      <RowGroup title={'Narrative'}>
        <DataFieldListItem title={'What happened'} description={report.experienceDescription} />
        {report.preferredOutcome ? (
          <DataFieldListItem title={'Preferred outcome'} description={report.preferredOutcome} />
        ) : null}
        {report.livedExperiences ? (
          <DataFieldListItem title={'Lived experiences'} description={report.livedExperiences} />
        ) : null}
      </RowGroup>
      {actions.length > 0 && (
        <RowGroup title={'Timeline'}>
          {actions.map(action => (
            <CommunitySupportActionListItem key={action.id} action={action} />
          ))}
        </RowGroup>
      )}
    </>
  );

  const inColumns = pageSpace === 'columns';

  // The page is measured outside the scroll view, whose content column is capped, so the width that decides columns
  // doesn't depend on the cap it then chooses. Columns use the whole page; one column keeps the reading width.
  return (
    <AppView contentWidth={inColumns ? 'full' : 'reading'}>
      <View style={commonStyles.flex} onLayout={onLayout}>
        <ScrollingContentView
          isStack={true}
          overScroll={true}
          fullWidthHeader={
            <ListTitleView title={report.title} icon={<CommunitySupportStatusBadge status={report.status} />} />
          }
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          {inColumns ? (
            <ColumnsView preset={'sidebar'} columns={[people, story]} />
          ) : (
            <>
              {people}
              {story}
            </>
          )}
        </ScrollingContentView>
      </View>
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
