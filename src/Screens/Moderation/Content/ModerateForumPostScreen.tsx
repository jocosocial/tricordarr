import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {ModeratorReportFAB} from '#src/Components/Buttons/FloatingActionButtons/ModeratorReportFAB';
import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ForumPostListItem} from '#src/Components/Lists/Items/Forum/ForumPostListItem';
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
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ModerationDeletedWarningView} from '#src/Components/Views/Warnings/ModerationDeletedWarningView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useModerationContentActions} from '#src/Hooks/Moderation/useModerationContentActions';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useOpenUserContent} from '#src/Hooks/User/useOpenUserContent';
import {alertDeleteModeratedContent} from '#src/Libraries/Alerts/ModerationAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {postDataFromDetail} from '#src/Libraries/Moderation/Content';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumPostDeleteMutation} from '#src/Queries/Forum/ForumPostMutations';
import {getForumPostModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useForumPostModerationQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';
import type {PostEditLogData} from '#src/Structs/ControllerStructs';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateForumPostScreen>;

/**
 * A single forum post for moderators.
 */
const ModerateForumPostScreenInner = ({route}: Props) => {
  const openPath = useOpenPath();
  const {id} = route.params;
  const navigation = useCommonStack();
  const openUserContent = useOpenUserContent();
  const {setSnackbarPayload} = useSnackbar();
  const {commonStyles} = useStyles();
  const {data, refetch, isLoading} = useForumPostModerationQuery(id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const actions = useModerationContentActions(getForumPostModerationCacheKeys(id));
  const deleteMutation = useForumPostDeleteMutation();
  const getNavButtons = useModerationHeaderButtons({
    contentType: ShareContentType.forumPost,
    contentID: id,
    contentIcon: AppIcons.forum,
    moderateType: ShareContentType.forumPostModerate,
    moderateID: id,
  });

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        post: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingTopSmall,
          ...commonStyles.paddingBottomSmall,
        },
      }),
    [commonStyles],
  );

  /**
   * Renders one previous forum-post edit as a compact content row.
   */
  const renderEdit = useCallback((edit: PostEditLogData) => {
    return (
      <ModerationEditListItem author={edit.author} timestamp={edit.createdAt} text={edit.text} images={edit.images} />
    );
  }, []);

  if (isLoading || !data) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  const postData = postDataFromDetail(data.forumPost);

  const onDelete = () => {
    alertDeleteModeratedContent('forum post', () => {
      deleteMutation.mutate(
        {postID: id, forumID: data.forumPost.forumID, moderationKeys: actions.moderationKeys},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Forum post deleted.', messageType: 'info'});
          },
        },
      );
    });
  };

  const onEdit = () => {
    openPath(AppPaths.forumPostEdit(data.forumPost.postID, {intent: 'moderate'}));
  };

  /**
   * Pass forumID so the thread screen uses /forum/{forumID}?startPost=
   * instead of /forum/post/{id}/forum, which 404s on deleted posts.
   */
  const onViewInContext = () => {
    openPath(AppPaths.forumThreadPost(data.forumPost.postID, {forumID: data.forumPost.forumID}));
  };

  return (
    <AppView>
      <ModerationDeletedWarningView contentLabel={'forum post'} visible={data.isDeleted} />
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          content={
            <ModerationContentSectionView testIDPrefix={'forumPostModerate'} onViewInContext={onViewInContext}>
              <View style={styles.post}>
                <ForumPostListItem postData={postData} enableShowInThread={!data.isDeleted} />
              </View>
            </ModerationContentSectionView>
          }
          actions={
            <ModerationContentVisibilitySectionView
              data={data}
              testIDPrefix={'forumPostModerate'}
              onEdit={onEdit}
              onDelete={onDelete}
              isDeleting={deleteMutation.isPending}
            />
          }
          history={<ModerationContentHistorySectionView edits={data.edits} renderEdit={renderEdit} />}
          reports={<ModerationContentReportsSectionView reports={data.reports} />}
          author={
            <ModerationContentAuthorSectionView moderateUserID={data.forumPost.author.userID}>
              <NavigationListItem
                title={'All Forum Posts'}
                description={'View all forum posts by this user.'}
                onPress={() => openUserContent('forumPosts', data.forumPost.author)}
              />
            </ModerationContentAuthorSectionView>
          }
        />
      </ScrollingContentView>
      <ModeratorReportFAB
        reports={data.reports}
        testIDPrefix={'forumPostModerate'}
        onHandleAll={() => actions.handleAll(data.reports)}
        onCloseAll={() => actions.closeAll(data.reports)}
      />
    </AppView>
  );
};

export const ModerateForumPostScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateForumPostScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
