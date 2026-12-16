import React, {memo, useCallback} from 'react';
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
import type {BoardgameData} from '#src/Structs/ControllerStructs';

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

const BoardgameListItemInternal = ({boardgame}: BoardgameListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();
  const {getPlayers, getPlayingTime} = useBoardgameData();

  const styles = StyleSheet.create({
    item: {
      backgroundColor: theme.colors.background,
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
  });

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
