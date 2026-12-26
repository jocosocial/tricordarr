import React from 'react';

import {AppSegmentedButtons} from '#src/Components/Buttons/SegmentedButtons/AppSegmentedButtons';
import {AppIcons} from '#src/Enums/Icons';
import type {KaraokeLibraryFilter} from '#src/Libraries/Karaoke/KaraokeSearch';
import type {SegmentedButtonType} from '#src/Types';

interface KaraokeLibraryFilterButtonsProps {
  filter: KaraokeLibraryFilter;
  setFilter: (filter: KaraokeLibraryFilter) => void;
}

/** Switches the song library between every song and the viewer's favorites. Only for a logged in viewer. */
export const KaraokeLibraryFilterButtons = ({filter, setFilter}: KaraokeLibraryFilterButtonsProps) => {
  const buttons: SegmentedButtonType[] = [
    {value: 'all', label: 'All Songs', testID: 'karaokeLibraryAll-button'},
    {value: 'favorites', label: 'Favorites', icon: AppIcons.favorite, testID: 'karaokeLibraryFavorites-button'},
  ];
  const onChange = (value: string) => setFilter(value as KaraokeLibraryFilter);
  return <AppSegmentedButtons buttons={buttons} value={filter} onValueChange={onChange} />;
};
