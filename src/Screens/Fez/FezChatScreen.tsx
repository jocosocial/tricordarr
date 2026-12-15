import type {StackScreenProps} from '@react-navigation/stack';
import {notifyManager} from '@tanstack/react-query';
import type {FormikHelpers} from 'formik';
import React, {type PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {replaceTriggerValues} from 'react-native-controlled-mentions';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {ActivityIndicator} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';
import type ReconnectingWebSocket from 'reconnecting-websocket';
import {z} from 'zod';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ContentPostForm} from '#src/Components/Forms/ContentPostForm';
import type {TChatListRef} from '#src/Components/Lists/ChatList';
import {FezConversationListV2} from '#src/Components/Lists/Fez/FezConversationListV2';
import {FezChatScreenActionsMenu} from '#src/Components/Menus/Fez/FezChatScreenActionsMenu';
import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {NavHeaderTitle} from '#src/Components/Text/NavHeaderTitle';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {FezMutedView} from '#src/Components/Views/Static/FezMutedView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {PostAsUserWarningView} from '#src/Components/Views/Warnings/PostAsUserWarningView';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {ElevationProvider} from '#src/Context/Providers/ElevationProvider';
import {WebSocketStorageActions} from '#src/Context/Reducers/Fez/FezSocketReducer';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useFezData, useMarkFezReadEffect} from '#src/Hooks/Fez/useFezData';
import {useKeyboardVerticalOffset} from '#src/Hooks/Keyboard/useKeyboardVerticalOffset';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {useFirstDefined} from '#src/Hooks/Util/useFirstDefined';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getFezInitialScrollIndex} from '#src/Libraries/ChatList/InitialScroll';
import {createLogger} from '#src/Libraries/Logger';
import {parseSocketMessage} from '#src/Libraries/Network/Websockets';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import {FezChatParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {
  CommonStackComponents,
  type CommonStackParamList,
  type HelpScreenComponents,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {lfgJoinedListScrollFilter, LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {useFezPostMutation} from '#src/Queries/Fez/FezPostMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {FezPostData, PostContentData} from '#src/Structs/ControllerStructs';
import {
  SocketFezMemberChangeDataSchema,
  SocketFezPostDataSchema,
  SocketFezReactionDataSchema,
} from '#src/Structs/SocketStructs';

const logger = createLogger('FezChatScreen.tsx');

/** Everything the fez socket sends: a new post, a membership change, or a reaction update. */
const fezSocketMessageSchema = z.union([
  SocketFezPostDataSchema,
  SocketFezMemberChangeDataSchema,
  SocketFezReactionDataSchema,
]);

type Props = StackScreenProps<
  CommonStackParamList,
  | typeof CommonStackComponents.lfgChatScreen
  | typeof CommonStackComponents.seamailChatScreen
  | typeof CommonStackComponents.privateEventChatScreen
>;

/**
 * Common screen for Fez chats. All features [Seamail, LFG, PrivateEvent] can
 * be enabled/disabled independently so the typing logic above is a bit different.
 */
export const FezChatScreen = (props: Props) => {
  const {route} = props;
  const routeName = route.name;

  // Determine feature and urlPath based on route name
  // Fallback (shouldn't happen)
  let feature: SwiftarrFeature = SwiftarrFeature.seamail;
  let urlPath: string = '/seamail';
  let helpScreen: HelpScreenComponents = CommonStackComponents.seamailHelpScreen;

  if (routeName === CommonStackComponents.seamailChatScreen) {
    feature = SwiftarrFeature.seamail;
    urlPath = `/seamail/${route.params.fezID}`;
    helpScreen = CommonStackComponents.seamailHelpScreen;
  } else if (routeName === CommonStackComponents.lfgChatScreen) {
    feature = SwiftarrFeature.friendlyfez;
    urlPath = `/lfg/${route.params.fezID}`;
    helpScreen = CommonStackComponents.lfgHelpScreen;
  } else if (routeName === CommonStackComponents.privateEventChatScreen) {
    feature = SwiftarrFeature.personalevents;
    urlPath = `/privateevent/${route.params.fezID}`;
    helpScreen = CommonStackComponents.scheduleHelpScreen;
  }

  return (
    <PreRegistrationScreen helpScreen={helpScreen}>
      <RouteParamsScreen schema={FezChatParamsSchema} urlPath={urlPath}>
        <DisabledFeatureScreen feature={feature} urlPath={urlPath}>
          <FezChatElevationProvider isSeamail={routeName === CommonStackComponents.seamailChatScreen}>
            <FezChatScreenInner />
          </FezChatElevationProvider>
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Starts the chat's elevation from the `asPrivilegedUser` route param. Only seamail routes carry it.
 */
const FezChatElevationProvider = ({isSeamail, children}: PropsWithChildren<{isSeamail: boolean}>) => {
  const params = useRouteParamsValue(FezChatParamsSchema);
  return (
    <ElevationProvider initialElevation={isSeamail ? params.asPrivilegedUser : undefined}>{children}</ElevationProvider>
  );
};

/**
 * The chat itself, once the route params are known to be valid.
 */
const FezChatScreenInner = () => {
  const params = useRouteParamsValue(FezChatParamsSchema);
  const {asModerator, asTwitarrTeam, asCommunitySupport} = useElevation();
  const {
    fezData: fez,
    fezPages,
    postDayCount,
    initialReadCount,
    resetInitialReadCount,
    refetch,
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
    isFetching,
    isAwaitingFreshData,
    error: fezError,
  } = useFezData({fezID: params.fezID, initialReadCountHint: params.initialReadCount});
  const {refetch: refetchUserNotificationData} = useUserNotificationDataQuery();
  useMarkFezReadEffect(fez, initialReadCount);
  const fezPostMutation = useFezPostMutation();
  const {setSnackbarPayload} = useSnackbar();
  const {openFezSocket, dispatchFezSockets, closeFezSocket} = useSocket();
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {primeHeaders} = useUserCacheReducer();
  const {appendPost: appendPostToCache} = useFezCacheReducer();
  const {currentUserID} = useSession();
  const dispatchScrollToTop = useScrollToTopIntent();
  const flatListRef = useRef<TChatListRef<FezPostData>>(null);
  const fezSocketWithHandlerRef = useRef<{
    ws: ReconnectingWebSocket;
    handler: (e: WebSocketMessageEvent) => void;
  } | null>(null);
  const lastProcessedPostIDRef = useRef<number | null>(null);
  // Flattened straight from the query pages. Derived rather than copied into state so the list never
  // sees an empty first render. De-duped by postID (first occurrence wins) because the socket append
  // and a page refetch can briefly both carry the same post.
  const fezPostsData = useMemo(() => {
    const seen = new Set<number>();
    return fezPages
      .flatMap(page => page.members?.posts || [])
      .filter(post => {
        if (seen.has(post.postID)) {
          return false;
        }
        seen.add(post.postID);
        return true;
      });
  }, [fezPages]);
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      await Promise.all([refetchUserNotificationData(), refetch()]);
    }, [refetch, refetchUserNotificationData]),
    isRefreshing: isFetching,
  });

  /**
   * Reload from the actions menu. Besides refetching, drops the frozen read count so a stale
   * "New" divider clears. Pull-to-refresh deliberately leaves it alone.
   */
  const onMenuReload = useCallback(async () => {
    await onRefresh();
    resetInitialReadCount();
  }, [onRefresh, resetInitialReadCount]);

  const getNavButtons = useCallback(() => {
    if (!fez) {
      return <></>;
    }
    const participants = fez.members?.participants;
    const canCreateEvent = FezTypeHelpers.isSeamailType(fez.fezType) && participants && participants.length > 0;
    const isLfg = FezTypeHelpers.isLFGType(fez.fezType);
    const isPrivateEvent = fez.fezType === FezType.privateEvent;

    return (
      <View>
        <MaterialHeaderButtons>
          {(isLfg || isPrivateEvent) && (
            <Item
              title={isLfg ? 'LFG' : 'Event'}
              iconName={isLfg ? AppIcons.lfg : AppIcons.personalEvent}
              onPress={() => {
                const parentPath = AppPaths.fezParent(fez);
                if (parentPath) {
                  openPath(parentPath, {mode: 'popToOrPush'});
                }
              }}
            />
          )}
          {canCreateEvent && (
            <Item
              title={'Create Event'}
              iconName={AppIcons.eventCreate}
              onPress={() => {
                primeHeaders(participants);
                navigation.push(CommonStackComponents.personalEventCreateScreen, {
                  initialUserIDs: joinHeaderUserIDs(participants),
                });
              }}
            />
          )}
          <FezChatScreenActionsMenu fezID={params.fezID} onRefresh={onMenuReload} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [fez, onMenuReload, navigation, openPath, params.fezID, primeHeaders]);

  const fezSocketMessageHandler = useCallback(
    (event: WebSocketMessageEvent) => {
      logger.info('fezSocketMessageHandler responding event', event);
      const socketMessage = parseSocketMessage(event.data, fezSocketMessageSchema);
      if (!socketMessage) {
        return;
      }
      // A reaction update also carries a postID, so rule it out before the new-post branch. This
      // screen doesn't render reactions from the socket yet.
      if ('reactionUpdate' in socketMessage) {
        return;
      }
      if ('joined' in socketMessage) {
        const changeActionString = socketMessage.joined ? 'joined' : 'left';
        const changeString = `User ${socketMessage.user.username} has ${changeActionString} the chat.`;
        setSnackbarPayload({message: changeString});
      } else if ('postID' in socketMessage) {
        const socketFezPostData = socketMessage;
        if (lastProcessedPostIDRef.current === socketFezPostData.postID) {
          return;
        }
        lastProcessedPostIDRef.current = socketFezPostData.postID;
        // Include self-authored posts so other devices of the same user stay in
        // sync. appendPost is idempotent, so the posting device does not double-apply.
        // A post this user wrote is never unread. The socket echo of a post sent from this device
        // usually beats the HTTP response, and a post from another of this user's devices has no
        // response here at all; without the reset the frozen read count fell one behind postCount,
        // so the "New" divider showed above the user's own post (and alignAtEnd latched off).
        // Batched so the cache write's notifications and the reset flush together: the
        // re-captured read count renders with the appended post, never a render after it.
        notifyManager.batch(() => {
          appendPostToCache(params.fezID, socketFezPostData);
          if (socketFezPostData.author.userID === currentUserID) {
            notifyManager.schedule(resetInitialReadCount);
          }
        });
      }
    },
    [appendPostToCache, currentUserID, resetInitialReadCount, params.fezID, setSnackbarPayload],
  );
  const fezSocketMessageHandlerRef = useLatestRef(fezSocketMessageHandler);

  const {handleLoadNext, handleLoadPrevious} = usePagination({
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
    setRefreshing,
  });

  // Proactively fetch the next page when it exists. In a real-time chat, new
  // messages arriving via socket can push past a page boundary. The user is at
  // the bottom so onEndReached won't fire — we need to fetch explicitly.
  useEffect(() => {
    if (hasNextPage) {
      void handleLoadNext();
    }
  }, [hasNextPage, handleLoadNext]);

  /**
   * Posts to the fez and resets the composer, keeping the current elevation flags.
   *
   * Awaits the mutation so Formik holds isSubmitting (and the submit button stays disabled)
   * for the full round trip. See #533.
   */
  const onSubmit = useCallback(
    async (values: PostContentData, formikHelpers: FormikHelpers<PostContentData>) => {
      values.text = replaceTriggerValues(values.text, ({name}) => `@${name}`);
      try {
        // The mutation hook marks the chat read (members only) and appends the post to the cache.
        await fezPostMutation.mutateAsync({
          fezID: params.fezID,
          postContentData: values,
          isMember: !!fez?.members,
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
        resetInitialReadCount();
        dispatchScrollToTop(LfgStackComponents.lfgListScreen, lfgJoinedListScrollFilter);
      } catch (error) {
        // The error snackbar is raised by useTokenAuthMutation's onError. Swallow here so the
        // rejection doesn't escape into Formik's submit handling.
        logger.error('Fez post create failed.', error);
      }
    },
    [
      fez,
      fezPostMutation,
      params.fezID,
      resetInitialReadCount,
      dispatchScrollToTop,
      asModerator,
      asTwitarrTeam,
      asCommunitySupport,
    ],
  );

  // Socket useEffect: open/attach once per fezID (route param). Cleanup removes listener and
  // closes only on unmount or fezID change. Handler is read from a ref so message updates
  // do not retrigger this effect and create duplicate sockets.
  const fezID = params.fezID;
  useEffect(() => {
    let cancelled = false;
    const attachSocket = async () => {
      const socketInfo = await openFezSocket(fezID);
      if (cancelled || !socketInfo.ws) {
        if (socketInfo.ws) {
          socketInfo.ws.close();
        }
        return;
      }
      const wrapper = (e: WebSocketMessageEvent) => fezSocketMessageHandlerRef.current?.(e);
      socketInfo.ws.addEventListener('message', wrapper);
      fezSocketWithHandlerRef.current = {ws: socketInfo.ws, handler: wrapper};
      if (socketInfo.isNew) {
        dispatchFezSockets({
          type: WebSocketStorageActions.upsert,
          key: fezID,
          socket: socketInfo.ws,
        });
      }
      logger.debug(`Fez socket attached for fez ${fezID} (isNew: ${socketInfo.isNew})`);
    };
    attachSocket().catch(error => logger.error(`Failed to attach fez socket for fez ${fezID}`, error));
    return () => {
      const current = fezSocketWithHandlerRef.current;
      if (current) {
        current.ws.removeEventListener('message', current.handler);
        fezSocketWithHandlerRef.current = null;
      }
      closeFezSocket(fezID);
    };
  }, [fezID, closeFezSocket, dispatchFezSockets, fezSocketMessageHandlerRef, openFezSocket]);

  const getFezHeaderTitle = useCallback(() => {
    if (fez) {
      const onPress = () =>
        navigation.push(CommonStackComponents.fezChatDetailsScreen, {
          fezID: fez.fezID,
        });
      return <NavHeaderTitle onPress={onPress} title={FezTypeHelpers.getChatTitle(fez.fezType)} />;
    }
  }, [fez, navigation]);

  // Navigation useEffect
  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
      headerTitle: getFezHeaderTitle,
    });
  }, [getFezHeaderTitle, getNavButtons, navigation]);

  // 20260308 The query now refetches on mount by default, so there is no effect here to reload when the
  // user taps a Seamail notification while this screen is active in the background.

  // Key of the list instance that reported ready. A remount via `listKey` yields a new key, so the
  // overlay comes back until the new instance is at its initial position.
  const [readyListKey, setReadyListKey] = useState<string>();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const keyboardVerticalOffset = useKeyboardVerticalOffset();

  // The list mounts once the chat is loaded and, when the cached copy is behind a fez list, once the
  // fresh fetch is back: a copy saved before other people posted reads as fully read and would open
  // the chat at its end instead of at the first unread post.
  const isChatReady = !!fez && !isAwaitingFreshData;

  // Frozen on the first render with the chat ready, which is also the list's first render, so later
  // page loads and reads don't move the anchor; FlashList only honors its initial scroll position
  // at mount anyway. "No index" is frozen too: a chat that opened empty follows the end from then
  // on, and letting its first post define an index changed `listKey`, remounting the list behind
  // the loading overlay right after that post was sent. Computed above the early return below so
  // the hook runs on every render.
  const computedScrollIndex = fez ? getFezInitialScrollIndex(fez, fezPostsData.length, initialReadCount) : undefined;
  const frozenScrollIndex = useFirstDefined(
    isChatReady
      ? {index: computedScrollIndex !== undefined && computedScrollIndex >= 0 ? computedScrollIndex : undefined}
      : undefined,
  );
  const initialScrollIndex = frozenScrollIndex ? frozenScrollIndex.index : computedScrollIndex;

  const listKey = `${fez?.fezID ?? 'fez'}-${initialScrollIndex ?? 'bottom'}`;
  const readyToShow = readyListKey === listKey;

  /** Marks the currently mounted list instance as ready, hiding the overlay. */
  const onReadyToShow = useCallback(() => {
    logger.debug('Fez chat list ready to show');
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

  // A first load that failed has no chat to show; without this the loading view below spins forever.
  if (!fez && fezError) {
    return (
      <ErrorView
        message={'Unable to load this chat.'}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onRetry={onRefresh}
      />
    );
  }

  // This is kinda hax for the fezPostData below
  if (!fez || !isChatReady) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  // AppView leaves the snackbar to this screen: drawn at the bottom of the content area, it sits
  // just above the composer and rides up with it when the keyboard opens instead of covering it.
  return (
    <AppView disableSnackbar={true}>
      <ListTitleView title={fez.title} />
      <PostAsUserWarningView />
      {fez.members?.isMuted && <FezMutedView />}
      <KeyboardAvoidingView
        style={overlayStyles.keyboardView}
        behavior={'padding'}
        keyboardVerticalOffset={keyboardVerticalOffset}>
        <View style={commonStyles.flex}>
          <FezConversationListV2
            key={listKey}
            fez={fez}
            fezPostData={fezPostsData}
            listRef={flatListRef}
            hasNextPage={hasNextPage}
            hasPreviousPage={hasPreviousPage}
            handleLoadNext={handleLoadNext}
            handleLoadPrevious={handleLoadPrevious}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} enabled={false} />}
            initialScrollIndex={initialScrollIndex}
            initialReadCount={initialReadCount}
            postDayCount={postDayCount}
            onReadyToShow={onReadyToShow}
          />
          {!readyToShow && (
            <View style={overlayStyles.overlay}>
              <ActivityIndicator size={'large'} />
            </View>
          )}
          <AppSnackbar ignoreBottomInset={true} />
        </View>
        <ContentPostForm
          onSubmit={onSubmit}
          enablePhotos={!FezTypeHelpers.isSeamailType(fez.fezType)}
          maxPhotos={1}
          draftTarget={{kind: 'fez', fezID: params.fezID, fezType: fez.fezType, title: fez.title}}
        />
      </KeyboardAvoidingView>
    </AppView>
  );
};
