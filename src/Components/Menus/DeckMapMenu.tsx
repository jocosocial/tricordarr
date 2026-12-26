import * as React from 'react';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {getDeckTitle} from '#src/Libraries/ShipIndex';
import type {ShipDeck} from '#src/Structs/ShipStructs';

interface DeckMapMenuProps {
  decks: ShipDeck[];
  currentDeckNumber: number;
  onSelect: (deck: ShipDeck) => void;
}

/** The header menu that picks a deck, where the map has no room for its list of decks beside the plan. */
export const DeckMapMenu = ({decks, currentDeckNumber, onSelect}: DeckMapMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();

  const onPress = (deck: ShipDeck) => {
    closeMenu();
    onSelect(deck);
  };

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Decks'} iconName={AppIcons.decks} onPress={openMenu} />}>
      {decks.map(deck => {
        return (
          <SelectableMenuItem
            key={deck.number}
            title={getDeckTitle(deck)}
            onPress={() => onPress(deck)}
            selected={currentDeckNumber === deck.number}
          />
        );
      })}
    </AppMenu>
  );
};
