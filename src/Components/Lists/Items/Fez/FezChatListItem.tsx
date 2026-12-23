import React, {type Dispatch, memo, type SetStateAction, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Checkbox, Text} from 'react-native-paper';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {FezAvatarImage} from '#src/Components/Images/FezAvatarImage';
import {ListItem} from '#src/Components/Lists/ListItem';
import {FezChatListItemSwipeable} from '#src/Components/Swipeables/FezChatListItemSwipeable';
import {SeamailMessageCountIndicator} from '#src/Components/Text/SeamailMessageCountIndicator';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useSelectable} from '#src/Context/Contexts/SelectableContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SelectionActions} from '#src/Context/Reducers/SelectionReducer';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {getParticipantLabel} from '#src/Hooks/Fez/useFezData';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {unreadCount as unreadPostCount} from '#src/Libraries/UnreadCounts';
import {usePane} from '#src/Navigation/Split/Panes';
import {useOpenDetailParam} from '#src/Navigation/Split/useOpenDetailParam';
import type {FezData} from '#src/Structs/ControllerStructs';

/** The screens that open a chat from a row, so the row of the open one is highlighted in a split view. */
const CHAT_SCREENS = ['SeamailChatScreen', 'PrivateEventChatScreen'] as const;

interface FezChatListItemProps {
  fez: FezData;
  enableSelection: boolean;
  setEnableSelection: Dispatch<SetStateAction<boolean>>;
  selected: boolean;
}

/**
 * One row of a list of chats (seamail, LFG or private event), with its unread state and last activity. In the list pane
 * of a split view the row is compact (title and last activity on one line, people and the unread count on the next) and
 * the row of the chat that is open beside it is highlighted.
 */
const FezChatListItemInternal = ({fez, enableSelection, setEnableSelection, selected}: FezChatListItemProps) => {
  const {currentUserID} = useSession();
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {dispatchSelectedItems} = useSelection();
  const {asPrivilegedUser} = useElevation();
  const {theme} = useAppTheme();
  const {fromFezData} = useSelectable();
  const compact = usePane() === 'list';
  const isOpen = useOpenDetailParam(CHAT_SCREENS, 'fezID') === fez.fezID;

  let badgeCount = 0;
  if (fez.members) {
    badgeCount = unreadPostCount(fez.members.postCount, fez.members.readCount);
  }

  const showParticipation = FezTypeHelpers.isLFGType(fez.fezType) || fez.fezType === FezType.privateEvent;
  const isUnread = !!badgeCount && !fez.members?.isMuted;
  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...(isUnread ? commonStyles.bold : undefined),
        },
        description: {
          ...(isUnread ? commonStyles.bold : undefined),
        },
        leftContainer: {
          ...commonStyles.paddingLeftSmall,
          justifyContent: 'center',
        },
        timeStyle: {
          ...(badgeCount ? commonStyles.bold : undefined),
          ...commonStyles.textAlignRight,
        },
        participantStyle: {
          ...commonStyles.textAlignRight,
        },
        rightContainer: {
          ...commonStyles.verticalContainer,
          ...commonStyles.alignItemsEnd,
          ...commonStyles.paddingLeftSmall,
        },
        rightRow: {
          ...commonStyles.flexRow,
          alignItems: 'flex-start',
        },
        favoriteContainer: {
          ...commonStyles.paddingLeftSmall,
        },
        avatar: {
          ...commonStyles.paddingLeftSmall,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
        },
        item: {
          ...(isOpen ? {backgroundColor: theme.colors.secondaryContainer} : commonStyles.background),
          ...commonStyles.paddingRightSmall,
        },
        compactRight: {
          ...commonStyles.verticalContainer,
          ...commonStyles.alignItemsEnd,
          ...commonStyles.justifyCenter,
          ...commonStyles.gapSmall,
        },
        compactBadge: {
          ...commonStyles.bold,
          ...commonStyles.paddingHorizontalSmall,
        },
        checkboxContainer: {
          ...commonStyles.flexColumn,
          ...commonStyles.justifyCenter,
          ...commonStyles.paddingLeftSmall,
        },
      }),
    [badgeCount, commonStyles, isUnread, isOpen, theme.colors.secondaryContainer],
  );

  const otherParticipants = fez.members?.participants.filter(p => p.userID !== currentUserID) || [];
  const participantNames = otherParticipants.map(p => p.username).join(', ');

  const getParticipationDescription = () => (
    <View>
      <UserBylineTag
        user={fez.owner}
        includePronoun={false}
        variant={'bodyMedium'}
        prefix={'by'}
        style={styles.description}
        selectable={false}
        numberOfLines={1}
      />
      <Text variant={'bodyMedium'} style={styles.description}>
        {FezTypeHelpers.getChatTypeString(fez.fezType)}
      </Text>
    </View>
  );

  const handleSelection = () => {
    dispatchSelectedItems({
      type: SelectionActions.select,
      item: fromFezData(fez),
    });
  };

  const onLongPress = () => {
    setEnableSelection(true);
    handleSelection();
  };

  const getAvatar = () => (
    <View style={styles.avatar}>
      <FezAvatarImage fez={fez} />
    </View>
  );

  const getLeft = () => {
    return (
      <View style={styles.checkboxContainer}>
        <Checkbox status={selected ? 'checked' : 'unchecked'} onPress={handleSelection} />
      </View>
    );
  };

  const onPress = () => {
    openPath(AppPaths.fezChat(fez.fezID, fez.fezType, {initialReadCount: fez.members?.readCount, asPrivilegedUser}));
  };

  /**
   * The narrow row's right side: the last activity above the unread count, with a star or the mute icon beside it.
   */
  const getCompactRight = () => (
    <View style={styles.compactRight}>
      <View style={styles.rightRow}>
        <RelativeTimeTag
          date={new Date(fez.lastModificationTime)}
          variant={'bodyMedium'}
          style={styles.timeStyle}
          compact
        />
        {fez.members?.isMuted && <AppIcon icon={AppIcons.mute} color={theme.colors.twitarrNegativeButton} small />}
        {fez.members?.isFavorite && <AppIcon icon={AppIcons.favorite} color={theme.colors.twitarrYellow} small />}
      </View>
      {isUnread && <AppBadge style={styles.compactBadge}>{badgeCount}</AppBadge>}
    </View>
  );

  const getRight = () => {
    const totalPostCount = fez.members?.postCount || 0;

    if (fez.members?.isMuted) {
      return (
        <View style={styles.leftContainer}>
          <AppIcon icon={AppIcons.mute} color={theme.colors.twitarrNegativeButton} />
        </View>
      );
    }

    // Unlike mute, the star does not replace the unread count: a favorited chat is one you care
    // about, so hiding its count would be exactly backwards. It gets its own column to the right
    // instead of a line of its own in the stack, so the count and timestamp stay aligned with
    // each other and merely shift left to make room for it. It sits at the top of that row,
    // level with the message count.
    return (
      <View style={styles.rightRow}>
        <View style={styles.rightContainer}>
          <SeamailMessageCountIndicator badgeCount={badgeCount} totalPostCount={totalPostCount} />
          {showParticipation && (
            <Text variant={'bodyMedium'} style={styles.participantStyle}>
              {getParticipantLabel(fez, {compact: true})}
            </Text>
          )}
          <View>
            <RelativeTimeTag
              date={new Date(fez.lastModificationTime)}
              variant={'bodyMedium'}
              style={styles.timeStyle}
            />
          </View>
        </View>
        {fez.members?.isFavorite && (
          <View style={styles.favoriteContainer}>
            <AppIcon icon={AppIcons.favorite} color={theme.colors.twitarrYellow} />
          </View>
        )}
      </View>
    );
  };

  /**
   * descriptionNumberOfLines={1} is needed for Seamail rows to prevent the participant list
   * from wrapping. LFG and private event rows use two lines (owner byline + type label).
   */
  return (
    <FezChatListItemSwipeable fez={fez} enabled={!enableSelection}>
      <ListItem
        style={styles.item}
        title={fez.title}
        titleStyle={styles.title}
        titleNumberOfLines={compact ? 1 : 0}
        description={
          compact
            ? showParticipation
              ? FezTypeHelpers.getChatTypeString(fez.fezType)
              : participantNames
            : showParticipation
              ? getParticipationDescription
              : participantNames
        }
        descriptionStyle={styles.description}
        descriptionNumberOfLines={compact ? 1 : showParticipation ? 2 : 1}
        onPress={enableSelection ? handleSelection : onPress}
        onLongPress={onLongPress}
        left={enableSelection ? getLeft : getAvatar}
        right={compact ? getCompactRight : getRight}
      />
    </FezChatListItemSwipeable>
  );
};

export const FezChatListItem = memo(FezChatListItemInternal);
