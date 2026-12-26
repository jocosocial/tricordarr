import React, {type PropsWithChildren, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import type {SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';
import type {SharedValue} from 'react-native-reanimated';

import {SwipeableButton} from '#src/Components/Buttons/SwipeableButton';
import {BaseSwipeable} from '#src/Components/Swipeables/BaseSwipeable';
import {UserContactSwipeButtons} from '#src/Components/Swipeables/UserContactSwipeButtons';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {alertBlock, alertMute} from '#src/Libraries/Alerts/UserAlerts';
import {useUserBlockMutation} from '#src/Queries/Users/UserBlockMutations';
import {useUserFavoriteMutation} from '#src/Queries/Users/UserFavoriteMutations';
import {useUserMuteMutation} from '#src/Queries/Users/UserMuteMutations';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserDirectoryItemSwipeableProps extends PropsWithChildren {
  userHeader: UserHeader;
  isFavorite: boolean;
  isMuted: boolean;
  isBlocked: boolean;
  enabled?: boolean;
}

/**
 * A user found in the Directory. One side favorites, mutes or blocks them, or undoes it. The other starts something with
 * them. Muting and blocking ask first, with the same words as the profile's menu.
 */
export const UserDirectoryItemSwipeable = ({
  userHeader,
  isFavorite,
  isMuted,
  isBlocked,
  enabled = true,
  children,
}: UserDirectoryItemSwipeableProps) => {
  const {theme} = useAppTheme();
  const {hasModerator} = usePrivilege();
  const favoriteMutation = useUserFavoriteMutation();
  const muteMutation = useUserMuteMutation();
  const blockMutation = useUserBlockMutation();
  const userID = userHeader.userID;
  const favoritePending = favoriteMutation.isPending && favoriteMutation.variables?.header.userID === userID;
  const mutePending = muteMutation.isPending && muteMutation.variables?.header.userID === userID;
  const blockPending = blockMutation.isPending && blockMutation.variables?.header.userID === userID;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        favorite: {backgroundColor: theme.colors.elevation.level1},
        mute: {backgroundColor: theme.colors.elevation.level3},
        block: {backgroundColor: theme.colors.twitarrNegativeButton},
        blockText: {color: theme.colors.onTwitarrNegativeButton},
      }),
    [theme],
  );

  const handleFavorite = (swipeable: SwipeableMethods) => {
    swipeable.close();
    favoriteMutation.mutate({header: userHeader, action: isFavorite ? 'unfavorite' : 'favorite'});
  };

  const handleMute = (swipeable: SwipeableMethods) => {
    swipeable.close();
    if (isMuted) {
      muteMutation.mutate({header: userHeader, action: 'unmute'});
      return;
    }
    alertMute(hasModerator, () => muteMutation.mutate({header: userHeader, action: 'mute'}));
  };

  const handleBlock = (swipeable: SwipeableMethods) => {
    swipeable.close();
    if (isBlocked) {
      blockMutation.mutate({header: userHeader, action: 'unblock'});
      return;
    }
    alertBlock(hasModerator, () => blockMutation.mutate({header: userHeader, action: 'block'}));
  };

  const renderLeftPanel = (
    _progress: SharedValue<number>,
    _translation: SharedValue<number>,
    swipeable: SwipeableMethods,
  ) => (
    <>
      <SwipeableButton
        testID={'userDirectoryFavorite-button'}
        text={isFavorite ? 'Unfavorite' : 'Favorite'}
        iconName={AppIcons.userFavorite}
        style={styles.favorite}
        onPress={() => handleFavorite(swipeable)}
        refreshing={favoritePending}
        disabled={favoritePending}
      />
      <SwipeableButton
        testID={'userDirectoryMute-button'}
        text={isMuted ? 'Unmute' : 'Mute'}
        iconName={isMuted ? AppIcons.unmute : AppIcons.mute}
        style={styles.mute}
        onPress={() => handleMute(swipeable)}
        refreshing={mutePending}
        disabled={mutePending}
      />
      <SwipeableButton
        testID={'userDirectoryBlock-button'}
        text={isBlocked ? 'Unblock' : 'Block'}
        iconName={isBlocked ? AppIcons.unblock : AppIcons.block}
        style={styles.block}
        textStyle={styles.blockText}
        iconColor={theme.colors.onTwitarrNegativeButton}
        onPress={() => handleBlock(swipeable)}
        refreshing={blockPending}
        disabled={blockPending}
      />
    </>
  );

  const renderRightPanel = (
    _progress: SharedValue<number>,
    _translation: SharedValue<number>,
    swipeable: SwipeableMethods,
  ) => <UserContactSwipeButtons userHeader={userHeader} swipeable={swipeable} />;

  return (
    <BaseSwipeable key={userID} enabled={enabled} renderLeftPanel={renderLeftPanel} renderRightPanel={renderRightPanel}>
      {children}
    </BaseSwipeable>
  );
};
