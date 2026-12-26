import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useIsOpenDetail} from '#src/Navigation/Split/useIsOpenDetail';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {HuntPuzzleData} from '#src/Structs/ControllerStructs';

/** The screen a row opens, so the row of the puzzle open beside the hunt is highlighted in a split view. */
const PUZZLE_SCREENS = [CommonStackComponents.huntPuzzleScreen];

interface HuntPuzzleListItemProps {
  puzzle: HuntPuzzleData;
}

/**
 * Row for an unlocked puzzle within a hunt. Solved puzzles show the canonical answer. In a split view the row of the
 * puzzle open beside the hunt is highlighted.
 */
const HuntPuzzleListItemInternal = ({puzzle}: HuntPuzzleListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();
  const solved = !!puzzle.answer;
  const inGroup = useInsideRowGroup();
  const isOpen = useIsOpenDetail(PUZZLE_SCREENS, 'puzzleID', puzzle.puzzleID);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...commonStyles.bold,
        },
        answer: {
          ...commonStyles.bold,
          color: theme.colors.twitarrPositiveButton,
          textTransform: 'uppercase',
        },
        icon: {
          ...commonStyles.paddingTopSmall,
          ...commonStyles.paddingLeftSmall,
        },
        chevron: {alignSelf: 'center'},
        // ListItem's own padding is replaced by a style passed to it, so it is repeated here.
        item: {
          ...commonStyles.paddingRightSmall,
          backgroundColor: isOpen ? theme.colors.secondaryContainer : theme.colors.background,
        },
      }),
    [
      isOpen,
      theme.colors.background,
      theme.colors.secondaryContainer,
      commonStyles.bold,
      commonStyles.paddingLeftSmall,
      commonStyles.paddingRightSmall,
      commonStyles.paddingTopSmall,
      theme.colors.twitarrPositiveButton,
    ],
  );

  const onPress = useCallback(() => {
    openPath(AppPaths.huntPuzzle(puzzle.puzzleID));
  }, [openPath, puzzle.puzzleID]);

  const getLeft = useCallback(
    () =>
      solved ? (
        <AppIcon icon={AppIcons.check} color={theme.colors.twitarrPositiveButton} style={styles.icon} />
      ) : undefined,
    [solved, styles.icon, theme.colors.twitarrPositiveButton],
  );

  // The row opens a screen, so in a group it ends in a chevron like the other rows there.
  const getRight = useCallback(() => <AppIcon icon={AppIcons.chevronRight} style={styles.chevron} />, [styles.chevron]);

  return (
    <ListItem
      title={puzzle.title}
      style={styles.item}
      titleStyle={styles.title}
      description={puzzle.answer}
      descriptionStyle={solved ? styles.answer : undefined}
      onPress={onPress}
      left={solved ? getLeft : undefined}
      right={inGroup ? getRight : undefined}
    />
  );
};

export const HuntPuzzleListItem = memo(HuntPuzzleListItemInternal);
