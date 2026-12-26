import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {ListItem} from '#src/Components/Lists/ListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {getDeckRooms, getDeckTitle} from '#src/Libraries/ShipIndex';
import type {ShipDeck} from '#src/Structs/ShipStructs';

interface MapDeckListViewProps {
  decks: ShipDeck[];
  currentDeckNumber: number;
  onSelect: (deck: ShipDeck) => void;
}

/**
 * Every deck of the ship as a group of rows, the one on show highlighted. It stands in for the header's deck menu where
 * the map has room for a sidebar beside the plan.
 */
export const MapDeckListView = ({decks, currentDeckNumber, onSelect}: MapDeckListViewProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // ListItem drops its own padding for a style that is passed, so each style has it.
        item: commonStyles.paddingRightSmall,
        current: {...commonStyles.paddingRightSmall, backgroundColor: theme.colors.secondaryContainer},
        currentTitle: {...commonStyles.bold, color: theme.colors.onSecondaryContainer},
      }),
    [commonStyles, theme.colors.onSecondaryContainer, theme.colors.secondaryContainer],
  );

  return (
    <RowGroup title={'Decks'}>
      {decks.map(deck => {
        const isCurrent = deck.number === currentDeckNumber;
        return (
          <ListItem
            key={deck.number}
            testID={`mapDeck-${deck.number}`}
            title={getDeckTitle(deck)}
            description={getDeckRooms(deck)}
            onPress={() => onSelect(deck)}
            accessibilityState={{selected: isCurrent}}
            style={isCurrent ? styles.current : styles.item}
            titleStyle={isCurrent ? styles.currentTitle : undefined}
          />
        );
      })}
    </RowGroup>
  );
};
