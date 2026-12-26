import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {BoardgameListItemSwipeable} from '#src/Components/Swipeables/BoardgameListItemSwipeable';
import {useBoardgameData} from '#src/Context/Contexts/BoardgameDataContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useIsOpenDetail} from '#src/Navigation/Split/useIsOpenDetail';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {BoardgameData} from '#src/Structs/ControllerStructs';

/** The screen a row opens, so the row of the game open beside the list is highlighted in a split view. */
const GAME_SCREENS = [CommonStackComponents.boardgameScreen];

interface BoardgameListItemProps {
  boardgame: BoardgameData;
}

const ItemRightInternal = ({boardgame}: BoardgameListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = StyleSheet.create({
    rightContainer: {
      ...commonStyles.marginLeftSmall,
    },
    rightContent: {
      ...commonStyles.flexColumn,
      ...commonStyles.alignItemsEnd,
    },
    text: {
      ...commonStyles.fontSizeNative,
      ...commonStyles.onBackground,
    },
  });

  return (
    <View style={styles.rightContainer}>
      <View style={styles.rightContent}>
        {boardgame.isFavorite && <AppIcon icon={AppIcons.favorite} color={theme.colors.twitarrYellow} />}
        {boardgame.yearPublished && <Text style={styles.text}>{boardgame.yearPublished}</Text>}
      </View>
    </View>
  );
};

const ItemLeftInternal = (_: BoardgameListItemProps) => {
  return <></>;
};

const ItemLeft = memo(ItemLeftInternal);
const ItemRight = memo(ItemRightInternal);

/** A game in a list of games. In a split view the row of the game open beside the list is highlighted. */
const BoardgameListItemInternal = ({boardgame}: BoardgameListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();
  const {getPlayers, getPlayingTime} = useBoardgameData();
  const isOpen = useIsOpenDetail(GAME_SCREENS, 'boardgameID', boardgame.gameID);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: isOpen ? theme.colors.secondaryContainer : theme.colors.background,
          ...commonStyles.paddingHorizontalSmall,
        },
        text: {
          ...commonStyles.fontSizeNative,
          ...commonStyles.onBackground,
        },
        title: {
          ...commonStyles.onBackground,
          fontWeight: 'bold',
        },
        content: {
          ...commonStyles.paddingLeftZero,
        },
      }),
    [commonStyles, isOpen, theme.colors.background, theme.colors.secondaryContainer],
  );

  const getRight = useCallback(() => <ItemRight boardgame={boardgame} />, [boardgame]);
  const getLeft = useCallback(() => <ItemLeft boardgame={boardgame} />, [boardgame]);

  const onPress = useCallback(() => openPath(AppPaths.boardgame(boardgame.gameID)), [openPath, boardgame.gameID]);

  const players = getPlayers(boardgame);
  const playingTime = getPlayingTime(boardgame);
  const description = [players, playingTime].filter(Boolean).join('\n');

  return (
    <BoardgameListItemSwipeable boardgame={boardgame}>
      <BaseListItem
        contentStyle={styles.content}
        style={styles.item}
        title={boardgame.gameName}
        titleNumberOfLines={0}
        description={description}
        descriptionStyle={styles.text}
        titleStyle={styles.title}
        onPress={onPress}
        right={getRight}
        left={getLeft}
      />
    </BoardgameListItemSwipeable>
  );
};

export const BoardgameListItem = memo(BoardgameListItemInternal);
