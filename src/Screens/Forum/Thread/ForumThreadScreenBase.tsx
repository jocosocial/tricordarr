import type {InfiniteData, QueryObserverResult} from '@tanstack/react-query';
import type {FormikHelpers, FormikProps} from 'formik';
import pluralize from 'pluralize';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, type TextInputInstance, View} from 'react-native';
import {replaceTriggerValues} from 'react-native-controlled-mentions';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {ActivityIndicator} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ContentPostForm} from '#src/Components/Forms/ContentPostForm';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import type {TChatListRef} from '#src/Components/Lists/ChatList';
import {ForumConversationListV2} from '#src/Components/Lists/Forums/ForumConversationListV2';
import {ForumThreadScreenActionsMenu} from '#src/Components/Menus/Forum/ForumThreadScreenActionsMenu';
import {ForumThreadPinnedPostsItem} from '#src/Components/Menus/Forum/Items/ForumThreadPinnedPostsItem';
import {ForumThreadSearchPostsItem} from '#src/Components/Menus/Forum/Items/ForumThreadSearchPostsItem';
import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ForumLockedView} from '#src/Components/Views/Static/ForumLockedView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {PostAsUserWarningView} from '#src/Components/Views/Warnings/PostAsUserWarningView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {ElevationProvider} from '#src/Context/Providers/ElevationProvider';
import {ForumComposerProvider} from '#src/Context/Providers/ForumComposerProvider';
import {AppIcons} from '#src/Enums/Icons';
import type {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useForumData} from '#src/Hooks/Forum/useForumData';
import {useKeyboardVerticalOffset} from '#src/Hooks/Keyboard/useKeyboardVerticalOffset';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useFirstDefined} from '#src/Hooks/Util/useFirstDefined';
import {AppPaths} from '#src/Libraries/AppPaths';
import {paginatedHighWaterMark} from '#src/Libraries/CacheReduction';
import {type ForumReadState, getForumInitialScrollIndex} from '#src/Libraries/ChatList/InitialScroll';
import {createLogger} from '#src/Libraries/Logger';
import {cancelSecondaryNotifications} from '#src/Libraries/Notifications/Content';
import {requestScrollToTop} from '#src/Libraries/ScrollToTop';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {ForumStackComponents} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {useForumPostCreateMutation} from '#src/Queries/Forum/ForumPostMutations';
import {useForumMarkReadMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {useForumThreadPinnedPostsQuery} from '#src/Queries/Forum/ForumThreadQueries';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import type {ForumData, PostContentData, PostData} from '#src/Structs/ControllerStructs';

const logger = createLogger('ForumThreadScreenBase.tsx');

interface Props {
  data?: InfiniteData<ForumData>;
  refetch: () => Promise<QueryObserverResult>;
  isLoading: boolean;
  fetchNextPage: () => Promise<QueryObserverResult>;
  fetchPreviousPage: () => Promise<QueryObserverResult>;
  isFetchingNextPage: boolean;
  isFetchingPreviousPage: boolean;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  getListHeader?: () => React.JSX.Element;
  /**
   * How far the user had read: from the forum list entry the thread was opened from, else from the
   * thread fetch (see `ForumReadState`). Undefined when neither is available, which is treated as
   * fully read.
   */
  readState?: ForumReadState;
  /**
   * Unmasked title from a moderation View in Context. Public thread
   * payloads replace quarantined titles with placeholder copy.
   */
  titleOverride?: string;
  initialElevation?: keyof typeof PrivilegedUserAccounts;
  /**
   * True when this thread was opened from a specific post. `startPost` returns that
   * post as the first item, so we must not treat a missing readState as fully-read
   * and scroll to the end.
   */
  startFromPost?: boolean;
}

/**
 * Used for a regular forum thread display. This is shared between viewing a thread
 * from the forum list or from a particular post.
 *
 * @TODO test that this doesn't jump around, especially with the "thread from post".
 */
export const ForumThreadScreenBase = ({initialElevation, ...props}: Props) => {
  return (
    <ElevationProvider initialElevation={initialElevation}>
      <ForumThreadScreenBaseInner {...props} />
    </ElevationProvider>
  );
};

/**
 * The thread list, composer and header shared by the screens that show a thread.
 */
const ForumThreadScreenBaseInner = ({
  data,
  refetch,
  isLoading,
  fetchNextPage,
  fetchPreviousPage,
  isFetchingNextPage,
  isFetchingPreviousPage,
  hasNextPage,
  hasPreviousPage,
  getListHeader,
  readState,
  titleOverride,
  startFromPost,
}: Props) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const postFormRef = useRef<FormikProps<PostContentData>>(null);
  const postInputRef = useRef<TextInputInstance | null>(null);
  const postCreateMutation = useForumPostCreateMutation();
  const markReadMutation = useForumMarkReadMutation();
  const flatListRef = useRef<TChatListRef<PostData>>(null);
  const {hasModerator} = usePrivilege();
  const {asModerator, asTwitarrTeam, asCommunitySupport} = useElevation();
  const {maxForumPostImages} = useClientSettings();
  const {appConfig} = useConfig();
  // This is used deep in the FlatList to star posts by favorite users.
  // Will trigger an initial load if the data is empty else a background refetch on staleTime.
  const {isLoading: isLoadingFavorites} = useUserFavoritesQuery();
  // Key of the list instance that reported ready. A remount via `listKey` yields a new key, so the
  // overlay comes back until the new instance is at its initial position.
  const [readyListKey, setReadyListKey] = useState<string>();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const keyboardVerticalOffset = useKeyboardVerticalOffset();

  // Derive unified ForumData from the React Query cache (no local state).
  const forumData = useForumData(data);
  const forumPosts = forumData?.posts ?? [];
  const {data: pinnedPosts, refetch: refetchPinnedPosts} = useForumThreadPinnedPostsQuery(forumData?.forumID);
  const pinnedPostCount = pinnedPosts?.length ?? 0;
  const pinnedPostsSubtitle =
    pinnedPostCount > 0 ? `${pinnedPostCount} pinned ${pluralize('post', pinnedPostCount)}` : undefined;

  // Cache reducer -- operates directly on queryClient.
  const {markRead} = useForumCacheReducer();

  // Mark forum as read in local caches when thread data loads.
  // Only mark as many posts read as have actually been fetched.
  // Pass paginator.total so a stale list postCount is raised to the server
  // value; otherwise readCount can exceed postCount and the unread badge
  // goes negative (issue #515).
  useEffect(() => {
    if (forumData && data) {
      const fetchedUpTo = paginatedHighWaterMark(
        data,
        page => page.paginator.start,
        page => page.posts.length,
      );
      const serverPostCount = forumData.paginator.total;
      if (
        readState &&
        readState.readCount === readState.postCount &&
        readState.postCount >= serverPostCount &&
        readState.readCount >= fetchedUpTo
      ) {
        return;
      }
      markRead(forumData.forumID, forumData.categoryID, fetchedUpTo, serverPostCount);
    }
  }, [forumData, readState, markRead, data]);

  // Viewing the thread dismisses any displayed mention/alertword notifications for it, like opening a seamail does.
  const forumID = forumData?.forumID;
  useEffect(() => {
    if (forumID && appConfig.markReadCancelPush) {
      void cancelSecondaryNotifications(forumID);
    }
  }, [forumID, appConfig.markReadCancelPush]);

  const fullRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchPinnedPosts()]);
    // After refetch, the server may report more posts than we have pages for
    // (e.g. optimistically-added posts that crossed a page boundary).
    // fetchNextPage is a no-op when getNextPageParam returns undefined.
    await fetchNextPage();
  }, [refetch, refetchPinnedPosts, fetchNextPage]);
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: fullRefresh,
  });

  const {handleLoadNext, handleLoadPrevious} = usePagination({
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
    setRefreshing,
  });

  const getNavButtons = useCallback(() => {
    if (!forumData) {
      return <></>;
    }

    return (
      <View>
        <MaterialHeaderButtons>
          {forumData.eventID && (
            <Item
              title={'Event'}
              iconName={AppIcons.events}
              onPress={() => openPath(AppPaths.event(forumData.eventID!))}
            />
          )}
          <ForumThreadPinnedPostsItem forumID={forumData.forumID} navigation={navigation} />
          <ForumThreadSearchPostsItem forum={forumData} />
          <ForumThreadScreenActionsMenu forumData={forumData} onRefresh={onRefresh} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [forumData, navigation, onRefresh, openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * Creates a forum post and resets the composer, keeping the current elevation flags.
   *
   * Awaits the mutation so Formik holds isSubmitting (and the submit button stays disabled)
   * for the full round trip. See #533.
   */
  const onPostSubmit = async (values: PostContentData, formikHelpers: FormikHelpers<PostContentData>) => {
    if (!forumData) {
      return;
    }
    values.text = replaceTriggerValues(values.text, ({name}) => `@${name}`);
    try {
      await postCreateMutation.mutateAsync({
        forumID: forumData.forumID,
        postData: values,
        categoryID: forumData.categoryID,
      });

      formikHelpers.resetForm({
        values: {
          text: '',
          images: [],
          postAsModerator: asModerator,
          postAsTwitarrTeam: asTwitarrTeam,
          postAsCommunitySupport: asCommunitySupport,
        },
      });

      // Signal screens to scroll to the top when the user navigates back.
      requestScrollToTop(
        CommonStackComponents.forumCategoryScreen,
        ForumStackComponents.forumPostSelfScreen,
        ForumStackComponents.forumFavoritesScreen,
        ForumStackComponents.forumMutesScreen,
        ForumStackComponents.forumOwnedScreen,
        ForumStackComponents.forumRecentScreen,
      );

      // Clear server unread status (fire-and-forget).
      markReadMutation.mutate({forumID: forumData.forumID, categoryID: forumData.categoryID});

      // No scroll here: ChatList scrolls to the user's own post itself once it reaches the list
      // (it knows when the data landed; this handler fires a render or more too early).
    } catch (error) {
      // The error snackbar is raised by useTokenAuthMutation's onError. Swallow here so the
      // rejection doesn't escape into Formik's submit handling.
      logger.error('Forum post create failed.', error);
    }
  };

  // Frozen once computable so later page loads and reads don't move the anchor; the list is
  // remounted via `key` when the index first becomes known, because FlashList only honors its
  // initial scroll position at mount. Computed above the early return below so the hook runs on
  // every render, but only once loading has finished, as before.
  const isLoaded = !!data && !isLoading && !isLoadingFavorites;
  const computedScrollIndex = isLoaded
    ? getForumInitialScrollIndex(forumPosts.length, forumData?.paginator.start ?? 0, readState, startFromPost)
    : undefined;
  const frozenScrollIndex = useFirstDefined(computedScrollIndex);
  const initialScrollIndex = frozenScrollIndex ?? computedScrollIndex;

  const listKey = `${forumData?.forumID ?? 'forum'}-${initialScrollIndex ?? 'bottom'}`;
  const readyToShow = readyListKey === listKey;

  /** Marks the currently mounted list instance as ready, hiding the overlay. */
  const onReadyToShow = useCallback(() => {
    logger.debug('Forum thread list ready to show');
    setReadyListKey(listKey);
  }, [listKey]);

  const overlayStyles = useMemo(
    () =>
      StyleSheet.create({
        overlay: {
          ...commonStyles.positionAbsolute,
          ...commonStyles.flex,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: theme.colors.background,
          zIndex: 1,
        },
        keyboardView: {
          ...commonStyles.flex,
        },
      }),
    [commonStyles, theme.colors.background],
  );

  if (!isLoaded) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const showForm = !forumData?.isLocked || hasModerator;

  // AppView leaves the snackbar to this screen: drawn at the bottom of the content area, it sits
  // just above the composer and rides up with it when the keyboard opens instead of covering it.
  return (
    <ForumComposerProvider formRef={postFormRef} inputRef={postInputRef} enabled={showForm}>
      <AppView disableSnackbar={true}>
        <PostAsUserWarningView />
        <ListTitleView
          title={titleOverride ?? forumData?.title ?? ''}
          subtitle={pinnedPostsSubtitle}
          icon={forumData?.isFavorite ? <AppIcon icon={AppIcons.favorite} small={true} /> : undefined}
        />
        {forumData?.isLocked && <ForumLockedView />}
        <KeyboardAvoidingView
          style={overlayStyles.keyboardView}
          behavior={'padding'}
          keyboardVerticalOffset={keyboardVerticalOffset}>
          <View style={commonStyles.flex}>
            <ForumConversationListV2
              key={listKey}
              postList={forumPosts}
              handleLoadNext={handleLoadNext}
              handleLoadPrevious={handleLoadPrevious}
              refreshControl={<AppRefreshControl enabled={false} refreshing={refreshing} onRefresh={onRefresh} />}
              forumData={forumData}
              hasPreviousPage={hasPreviousPage}
              getListHeader={getListHeader}
              listRef={flatListRef}
              hasNextPage={hasNextPage}
              readState={readState}
              initialScrollIndex={initialScrollIndex}
              onReadyToShow={onReadyToShow}
              startFromPost={startFromPost}
            />
            {!readyToShow && (
              <View style={overlayStyles.overlay}>
                <ActivityIndicator size={'large'} />
              </View>
            )}
            <AppSnackbar ignoreBottomInset={true} />
          </View>
          {showForm && (
            <ContentPostForm
              onSubmit={onPostSubmit}
              formRef={postFormRef}
              inputRef={postInputRef}
              enablePhotos={true}
              enableMentions={true}
              maxLength={2000}
              maxPhotos={maxForumPostImages}
              draftTarget={forumData ? {kind: 'forum', forumID: forumData.forumID, title: forumData.title} : undefined}
            />
          )}
        </KeyboardAvoidingView>
      </AppView>
    </ForumComposerProvider>
  );
};
