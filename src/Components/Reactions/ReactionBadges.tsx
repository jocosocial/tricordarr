import {useIsMutating} from '@tanstack/react-query';
import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {Text} from 'react-native-paper';

import {ReactionIcon} from '#src/Components/Reactions/ReactionIcon';
import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {usePostReactions} from '#src/Context/Contexts/PostReactionContext';
import {useReactionData} from '#src/Context/Contexts/ReactionDataContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {FEZ_POST_REACTION_MUTATION_KEY} from '#src/Queries/Fez/FezPostReactionMutations';
import {FORUM_POST_REACTION_MUTATION_KEY} from '#src/Queries/Forum/ForumPostReactionMutations';
import type {ReactionTarget} from '#src/Types/Reactions';

/** Height of every badge, whatever its emoji, so wrapped rows line up. */
const BADGE_HEIGHT = 28;
/** Size of the emoji inside a badge. */
const BADGE_EMOJI_SIZE = 16;

interface ReactionBadgeProps {
  reaction: string;
  count: number;
  /** The user holds this reaction. */
  selected: boolean;
  /** Taps toggle the user's reaction. False on their own posts and while a request is in flight. */
  pressable: boolean;
  onPress: (reaction: string) => void;
  onLongPress: () => void;
}

/** One reaction under a post: its emoji and how many users chose it. */
const ReactionBadge = memo(({reaction, count, selected, pressable, onPress, onLongPress}: ReactionBadgeProps) => {
  const {theme} = useAppTheme();
  const {commonStyles, styleDefaults} = useStyles();
  const {getReactionName} = useEmojiCatalog();

  const styles = useMemo(() => {
    const badge = {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
      height: BADGE_HEIGHT,
      borderRadius: BADGE_HEIGHT / 2,
      borderWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: styleDefaults.marginSize / 2.5,
      gap: styleDefaults.marginSize / 5,
    };
    return StyleSheet.create({
      badge: {
        ...badge,
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.outlineVariant,
      },
      // inversePrimary stands out from both bubble colors (secondaryContainer and primaryContainer)
      // in either theme, where primaryContainer would vanish into the user's own bubble.
      selectedBadge: {
        ...badge,
        backgroundColor: theme.colors.inversePrimary,
        borderColor: theme.colors.primary,
      },
      count: {
        color: theme.colors.onSurface,
      },
      selectedCount: {
        color: theme.colors.onPrimaryContainer,
      },
    });
  }, [commonStyles, styleDefaults.marginSize, theme.colors]);

  const tapHint = selected ? 'Tap to remove your reaction. ' : 'Tap to add your reaction. ';
  return (
    <TouchableOpacity
      // Shared by every badge, like the message testID; flows narrow it with `text` or `index`.
      testID={'reactionBadge-button'}
      accessibilityRole={'button'}
      // A custom emoji is announced by its name ("arr"), not its token (":arr:").
      accessibilityLabel={`${getReactionName(reaction)}, ${count} ${count === 1 ? 'reaction' : 'reactions'}`}
      accessibilityHint={`${pressable ? tapHint : ''}Long press to see who reacted.`}
      accessibilityState={{selected, disabled: !pressable}}
      style={selected ? styles.selectedBadge : styles.badge}
      onPress={pressable ? () => onPress(reaction) : undefined}
      onLongPress={onLongPress}>
      <ReactionIcon reaction={reaction} size={BADGE_EMOJI_SIZE} />
      <Text variant={'labelMedium'} style={selected ? styles.selectedCount : styles.count}>
        {count}
      </Text>
    </TouchableOpacity>
  );
});

/**
 * Whether the post has a reaction request in flight, read from the mutation cache. Re-renders only
 * when that answer changes.
 */
const useIsReactionPending = (target: ReactionTarget) =>
  useIsMutating({
    mutationKey: target.kind === 'forumPost' ? FORUM_POST_REACTION_MUTATION_KEY : FEZ_POST_REACTION_MUTATION_KEY,
    predicate: mutation => (mutation.state.variables as {postID?: number} | undefined)?.postID === target.post.postID,
  }) > 0;

interface ReactionBadgesProps {
  target: ReactionTarget;
}

/**
 * The reactions under a forum or chat post. A tap toggles the user's own reaction, matching the web
 * UI; a long press lists who reacted. Renders nothing for a post without reactions.
 */
const ReactionBadgesInternal = ({target}: ReactionBadgesProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {currentUserID} = useSession();
  const {canReact, hasUserReacted} = useReactionData();
  const {toggleReaction, openReactionDetails} = usePostReactions();
  const pending = useIsReactionPending(target);
  const reactions = target.post.reactions;
  const pressable = canReact(target, currentUserID) && !pending;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          ...commonStyles.flexRow,
          ...commonStyles.flexWrap,
          gap: styleDefaults.marginSize / 4,
          marginTop: styleDefaults.marginSize / 4,
        },
      }),
    [commonStyles, styleDefaults.marginSize],
  );

  const onPress = useCallback((reaction: string) => toggleReaction(target, reaction), [target, toggleReaction]);
  const onLongPress = useCallback(() => openReactionDetails(reactions), [openReactionDetails, reactions]);

  if (reactions.length === 0) {
    return null;
  }

  return (
    <View style={styles.row}>
      {reactions.map(group => (
        <ReactionBadge
          key={group.reaction}
          reaction={group.reaction}
          count={group.users.length}
          selected={!!currentUserID && hasUserReacted([group], currentUserID)}
          pressable={pressable}
          onPress={onPress}
          onLongPress={onLongPress}
        />
      ))}
    </View>
  );
};

export const ReactionBadges = memo(ReactionBadgesInternal);
