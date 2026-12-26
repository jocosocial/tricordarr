import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect} from 'react';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ModerateForumThreadListItem} from '#src/Components/Lists/Items/Moderation/ModerateForumThreadListItem';
import {ModerationEditListItem} from '#src/Components/Lists/Items/Moderation/ModerationEditListItem';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ModerationContentAuthorSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentAuthorSectionView';
import {ModerationContentHistorySectionView} from '#src/Components/Views/Moderation/Content/ModerationContentHistorySectionView';
import {ModerationContentLayoutView} from '#src/Components/Views/Moderation/Content/ModerationContentLayoutView';
import {ModerationContentReportsSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentReportsSectionView';
import {ModerationContentSectionView} from '#src/Components/Views/Moderation/Content/ModerationContentSectionView';
import {ModerationContentVisibilitySectionView} from '#src/Components/Views/Moderation/Content/ModerationContentVisibilitySectionView';
import {ModeratorForumThreadChangeCategoryButtonView} from '#src/Components/Views/Moderation/ModeratorForumThreadChangeCategoryButtonView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ModerationDeletedWarningView} from '#src/Components/Views/Warnings/ModerationDeletedWarningView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useOpenUserContent} from '#src/Hooks/User/useOpenUserContent';
import {alertDeleteModeratedContent} from '#src/Libraries/Alerts/ModerationAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumCategoriesQuery} from '#src/Queries/Forum/ForumCategoryQueries';
import {useForumDeleteMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {getForumModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useForumModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';
import type {ForumEditLogData} from '#src/Structs/ControllerStructs';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateForumThreadScreen>;

/**
 * A single forum thread for moderators.
 */
const ModerateForumThreadScreenInner = ({route}: Props) => {
  const openPath = useOpenPath();
  const {id} = route.params;
  const navigation = useCommonStack();
  const openUserContent = useOpenUserContent();
  const {setSnackbarPayload} = useSnackbar();
  const {data, refetch, isLoading} = useForumModerationQuery(id);
  const {data: categories} = useForumCategoriesQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(getForumModerationCacheKeys(id));
  const deleteMutation = useForumDeleteMutation();
  const getNavButtons = useModerationHeaderButtons({
    contentType: ShareContentType.forum,
    contentID: id,
    contentIcon: AppIcons.forum,
    moderateType: ShareContentType.forumModerate,
    moderateID: id,
  });

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * Renders one previous forum title as a compact content row.
   */
  const renderEdit = useCallback((edit: ForumEditLogData) => {
    return <ModerationEditListItem author={edit.author} timestamp={edit.createdAt} text={edit.title} />;
  }, []);

  if (isLoading || !data) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  const currentCategory = categories?.find(category => category.categoryID === data.categoryID);

  const onDelete = () => {
    alertDeleteModeratedContent('forum', () => {
      deleteMutation.mutate(
        {forumID: id, categoryID: data.categoryID, moderationKeys: actions.moderationKeys},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Forum deleted.', messageType: 'info'});
          },
        },
      );
    });
  };

  const onEdit = () => {
    openPath(AppPaths.forumThreadEdit(data.forumID, {intent: 'moderate'}));
  };

  /**
   * Pass the unmasked title. Public `/forum/{id}` replaces quarantined
   * titles with "Forum Title is under moderator review".
   */
  const onViewInContext = () => {
    openPath(AppPaths.forumThread(data.forumID, {titleOverride: data.title}));
  };

  return (
    <AppView>
      <ModerationDeletedWarningView contentLabel={'forum'} visible={data.isDeleted} />
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          content={
            <ModerationContentSectionView
              testIDPrefix={'forumModerate'}
              onViewInContext={onViewInContext}
              disabled={data.isDeleted}>
              <ModerateForumThreadListItem data={data} categoryTitle={currentCategory?.title} />
            </ModerationContentSectionView>
          }
          actions={
            <ModerationContentVisibilitySectionView
              data={data}
              testIDPrefix={'forumModerate'}
              onEdit={onEdit}
              onDelete={onDelete}
              isDeleting={deleteMutation.isPending}>
              <ModeratorForumThreadChangeCategoryButtonView
                forumID={id}
                currentCategoryID={data.categoryID}
                isDeleted={data.isDeleted}
              />
            </ModerationContentVisibilitySectionView>
          }
          history={
            <ModerationContentHistorySectionView header={'Title History'} edits={data.edits} renderEdit={renderEdit} />
          }
          reports={<ModerationContentReportsSectionView reports={data.reports} />}
          author={
            <ModerationContentAuthorSectionView moderateUserID={data.creator.userID}>
              <NavigationListItem
                title={'All Forum Threads'}
                description={'View all forums by this user.'}
                onPress={() => openUserContent('forumThreads', data.creator)}
              />
            </ModerationContentAuthorSectionView>
          }
        />
      </ScrollingContentView>
      <ModeratorReportFAB
        reports={data.reports}
        testIDPrefix={'forumModerate'}
        onHandleAll={() => actions.handleAll(data.reports)}
        onCloseAll={() => actions.closeAll(data.reports)}
      />
    </AppView>
  );
};

export const ModerateForumThreadScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateForumThreadScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
