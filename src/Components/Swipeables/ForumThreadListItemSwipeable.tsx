import React, {type PropsWithChildren, useCallback, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import type {SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';
import type {SharedValue} from 'react-native-reanimated';

import {SwipeableButton} from '#src/Components/Buttons/SwipeableButton';
import {BaseSwipeable} from '#src/Components/Swipeables/BaseSwipeable';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useForumMarkReadMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {useForumRelationMutation} from '#src/Queries/Forum/ForumThreadRelationMutations';
import type {ForumListData} from '#src/Structs/ControllerStructs';

interface ForumThreadListItemSwipeableProps extends PropsWithChildren {
  forumListData: ForumListData;
  categoryID?: string;
  enabled?: boolean;
}

/**
 * Swipe actions for a forum thread row: Event (for a thread with one) on the left, Mute/Favorite/Read on the right.
 * Favorite and Mute each get their own mutation instance so one can't overwrite the other's
 * in-flight state. The pending flags are derived from the mutation's variables rather than local
 * state, so a recycled cell showing a different thread never inherits another thread's spinner.
 */
export const ForumThreadListItemSwipeable = (props: ForumThreadListItemSwipeableProps) => {
  const {theme} = useAppTheme();
  const favoriteMutation = useForumRelationMutation();
  const muteMutation = useForumRelationMutation();
  const openPath = useOpenPath();
  const {forumID, eventID, isFavorite, isMuted} = props.forumListData;
  const {categoryID} = props;
  const markReadMutation = useForumMarkReadMutation();

  const favoriteRefreshing = favoriteMutation.isPending && favoriteMutation.variables?.forumID === forumID;
  const muteRefreshing = muteMutation.isPending && muteMutation.variables?.forumID === forumID;
  const readRefreshing = markReadMutation.isPending && markReadMutation.variables?.forumID === forumID;
  const relationRefreshing = favoriteRefreshing || muteRefreshing;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        event: {backgroundColor: theme.colors.twitarrNeutralButton},
        eventText: {color: theme.colors.onTwitarrNeutralButton},
        mute: {backgroundColor: theme.colors.elevation.level2},
        favorite: {backgroundColor: theme.colors.elevation.level1},
        read: {backgroundColor: theme.colors.elevation.level3},
      }),
    [theme],
  );

  /**
   * Mark the thread read. The mutation hook applies it eagerly with no rollback: markRead collapses
   * readCount toward postCount and can't be un-applied without capturing the prior counts. A failed
   * request self-heals on the next refetch. Closes up front so the row is already shut when it re-renders.
   */
  const handleMarkAsRead = useCallback(
    (swipeable: SwipeableMethods) => {
      swipeable.close();
      markReadMutation.mutate({forumID, categoryID});
    },
    [markReadMutation, forumID, categoryID],
  );

  /** Toggle favorite. The mutation hook handles the optimistic cache update and rollback. */
  const handleFavorite = useCallback(
    (swipeable: SwipeableMethods) => {
      favoriteMutation.mutate(
        {
          forumID,
          categoryID,
          relationType: 'favorite',
          action: isFavorite ? 'delete' : 'create',
        },
        {onSettled: () => swipeable.close()},
      );
    },
    [favoriteMutation, forumID, categoryID, isFavorite],
  );

  /** Toggle mute. The mutation hook handles the optimistic cache update and rollback. */
  const handleMute = useCallback(
    (swipeable: SwipeableMethods) => {
      muteMutation.mutate(
        {
          forumID,
          categoryID,
          relationType: 'mute',
          action: isMuted ? 'delete' : 'create',
        },
        {onSettled: () => swipeable.close()},
      );
    },
    [muteMutation, forumID, categoryID, isMuted],
  );

  /** Open the event this thread belongs to, then close the swipeable. */
  const handleEvent = useCallback(
    (swipeable: SwipeableMethods) => {
      if (!eventID) {
        return;
      }
      swipeable.close();
      openPath(AppPaths.event(eventID));
    },
    [eventID, openPath],
  );

  /** Only a thread that belongs to an event has a left panel. */
  const renderLeftPanel = useCallback(
    (
      _progressAnimatedValue: SharedValue<number>,
      _dragAnimatedValue: SharedValue<number>,
      swipeable: SwipeableMethods,
    ) => (
      <SwipeableButton
        testID={'forumThreadEvent-button'}
        text={'Event'}
        iconName={AppIcons.events}
        onPress={() => handleEvent(swipeable)}
        style={styles.event}
        textStyle={styles.eventText}
        iconColor={theme.colors.onTwitarrNeutralButton}
      />
    ),
    [styles, theme, handleEvent],
  );

  /** Mute, Favorite, Read. Mute and Favorite are mutually exclusive on the server. */
  const renderRightPanel = useCallback(
    (
      _progressAnimatedValue: SharedValue<number>,
      _dragAnimatedValue: SharedValue<number>,
      swipeable: SwipeableMethods,
    ) => (
      <>
        <SwipeableButton
          testID={'forumThreadMute-button'}
          text={isMuted ? 'Unmute' : 'Mute'}
          iconName={isMuted ? AppIcons.unmute : AppIcons.mute}
          style={styles.mute}
          onPress={() => handleMute(swipeable)}
          refreshing={muteRefreshing}
          disabled={isFavorite || relationRefreshing}
        />
        <SwipeableButton
          testID={'forumThreadFavorite-button'}
          text={isFavorite ? 'Unfavorite' : 'Favorite'}
          iconName={isFavorite ? AppIcons.unfavorite : AppIcons.favorite}
          onPress={() => handleFavorite(swipeable)}
          refreshing={favoriteRefreshing}
          style={styles.favorite}
          disabled={isMuted || relationRefreshing}
        />
        <SwipeableButton
          testID={'forumThreadRead-button'}
          text={'Read'}
          iconName={AppIcons.markAsRead}
          onPress={() => handleMarkAsRead(swipeable)}
          refreshing={readRefreshing}
          disabled={readRefreshing}
          style={styles.read}
        />
      </>
    ),
    [
      isMuted,
      isFavorite,
      muteRefreshing,
      favoriteRefreshing,
      relationRefreshing,
      readRefreshing,
      styles,
      handleMute,
      handleFavorite,
      handleMarkAsRead,
    ],
  );

  return (
    <BaseSwipeable
      key={forumID}
      enabled={props.enabled}
      renderLeftPanel={eventID ? renderLeftPanel : undefined}
      renderRightPanel={renderRightPanel}>
      {props.children}
    </BaseSwipeable>
  );
};
