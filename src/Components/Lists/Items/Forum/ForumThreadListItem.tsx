import pluralize from 'pluralize';
import React, {type Dispatch, memo, type SetStateAction} from 'react';
import {StyleSheet, View} from 'react-native';
import {Checkbox, Text} from 'react-native-paper';

import {ForumNewBadge} from '#src/Components/Badges/ForumNewBadge';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListItem} from '#src/Components/Lists/ListItem';
import {ForumThreadListItemSwipeable} from '#src/Components/Swipeables/ForumThreadListItemSwipeable';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSelectable} from '#src/Context/Contexts/SelectableContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SelectionActions} from '#src/Context/Reducers/SelectionReducer';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getEventTimeString} from '#src/Libraries/DateTime';
import {unreadCount as unreadPostCount} from '#src/Libraries/UnreadCounts';
import {usePane} from '#src/Navigation/Split/Panes';
import {useOpenDetailParam} from '#src/Navigation/Split/useOpenDetailParam';
import type {ForumListData} from '#src/Structs/ControllerStructs';

/** The screens that open a thread from a row, so the open thread's row is highlighted in a split view. */
const THREAD_SCREENS = ['ForumThreadScreen'] as const;

interface ForumThreadListItemProps {
  forumListData: ForumListData;
  categoryID?: string;
  enableSelection: boolean;
  setEnableSelection: Dispatch<SetStateAction<boolean>>;
  selected: boolean;
}

/**
 * One thread in a forum thread list, with its title, activity and unread state. In the list pane of a split view the row
 * is compact (title, then when and how many posts) and the row of the thread open beside it is highlighted.
 */
const ForumThreadListInternal = ({
  forumListData,
  categoryID,
  // onSelect,
  enableSelection = false,
  selected = false,
  setEnableSelection,
}: ForumThreadListItemProps) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {dispatchSelectedItems} = useSelection();
  const {appConfig} = useConfig();
  const {fromForumListData} = useSelectable();
  const compact = usePane() === 'list';
  const isOpen = useOpenDetailParam(THREAD_SCREENS, 'forumID') === forumListData.forumID;

  const styles = StyleSheet.create({
    item: {
      backgroundColor: isOpen ? theme.colors.secondaryContainer : theme.colors.background,
      ...commonStyles.paddingRightSmall,
    },
    content: {
      ...commonStyles.paddingLeftSmall,
    },
    title: commonStyles.bold,
    rightContainer: {
      ...commonStyles.marginLeftSmall,
    },
    rightContent: {
      ...commonStyles.flexColumn,
      ...commonStyles.alignItemsEnd,
    },
    leftContainer: {
      ...commonStyles.flexColumn,
      ...commonStyles.justifyCenter,
    },
  });

  const getRight = () => {
    const unreadCount = unreadPostCount(forumListData.postCount, forumListData.readCount);
    if (
      unreadCount ||
      forumListData.isFavorite ||
      forumListData.isMuted ||
      forumListData.isLocked ||
      forumListData.isPinned
    ) {
      return (
        <View style={styles.rightContainer}>
          <View style={styles.rightContent}>
            {unreadCount !== 0 && !forumListData.isMuted && <ForumNewBadge unreadCount={unreadCount} unit={'post'} />}
            {forumListData.isFavorite && <AppIcon icon={AppIcons.favorite} color={theme.colors.twitarrYellow} />}
            {forumListData.isMuted && <AppIcon icon={AppIcons.mute} color={theme.colors.twitarrNegativeButton} />}
            {forumListData.isLocked && <AppIcon icon={AppIcons.locked} color={theme.colors.twitarrNegativeButton} />}
            {forumListData.isPinned && <AppIcon icon={AppIcons.pin} />}
          </View>
        </View>
      );
    }
  };

  /**
   * The narrow row's second line: when it last moved (or when it was made) and how many posts it holds.
   */
  const getCompactDescription = () => {
    const when = forumListData.lastPostAt ?? forumListData.createdAt;
    return (
      <Text variant={'bodyMedium'} numberOfLines={1}>
        <RelativeTimeTag date={new Date(when)} variant={'bodyMedium'} /> · {forumListData.postCount}{' '}
        {pluralize('post', forumListData.postCount)}
      </Text>
    );
  };

  const getDescription = () => (
    <View>
      {forumListData.eventTime && (
        <Text variant={'bodyMedium'}>
          {getEventTimeString(forumListData.eventTime, forumListData.timeZoneID, appConfig.schedule.timeZoneLabelMode)}
        </Text>
      )}
      <Text variant={'bodyMedium'}>
        {forumListData.postCount} {pluralize('post', forumListData.postCount)}
      </Text>
      <Text variant={'bodyMedium'}>
        Created <RelativeTimeTag date={new Date(forumListData.createdAt)} variant={'bodyMedium'} /> by{' '}
        <UserBylineTag user={forumListData.creator} includePronoun={false} variant={'bodyMedium'} />
      </Text>
      {forumListData.lastPostAt && (
        <Text variant={'bodyMedium'}>
          Last post <RelativeTimeTag date={new Date(forumListData.lastPostAt)} variant={'bodyMedium'} />
          {forumListData.lastPoster && (
            <UserBylineTag
              user={forumListData.lastPoster}
              includePronoun={false}
              variant={'bodyMedium'}
              prefix={' by'}
            />
          )}
        </Text>
      )}
    </View>
  );

  const onPress = () => {
    openPath(
      AppPaths.forumThread(forumListData.forumID, {
        initialReadCount: forumListData.readCount,
        initialPostCount: forumListData.postCount,
      }),
    );
  };

  const handleSelection = () => {
    dispatchSelectedItems({
      type: SelectionActions.select,
      item: fromForumListData(forumListData),
    });
  };

  const getLeft = () => {
    return (
      <View style={styles.leftContainer}>
        <Checkbox status={selected ? 'checked' : 'unchecked'} onPress={handleSelection} />
      </View>
    );
  };

  const onLongPress = () => {
    setEnableSelection(true);
    handleSelection();
  };

  return (
    <ForumThreadListItemSwipeable forumListData={forumListData} categoryID={categoryID} enabled={!enableSelection}>
      <ListItem
        style={styles.item}
        title={forumListData.title}
        titleStyle={styles.title}
        titleNumberOfLines={compact ? 1 : 0}
        description={compact ? getCompactDescription : getDescription}
        onPress={enableSelection ? handleSelection : onPress}
        right={getRight}
        left={enableSelection ? getLeft : undefined}
        onLongPress={onLongPress}
        contentStyle={styles.content}
      />
    </ForumThreadListItemSwipeable>
  );
};

export const ForumThreadListItem = memo(ForumThreadListInternal);
