import React from 'react';
import {Keyboard} from 'react-native';
import {Text} from 'react-native-paper';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {requestSettingHighlight} from '#src/Libraries/Settings/SettingHighlight';
import {settingLocation, type SettingsSearchResult} from '#src/Libraries/Settings/SettingsSearch';

interface SettingsSearchResultsViewProps {
  results: SettingsSearchResult[];
}

/**
 * What a search of Settings found. A page says what it is for, and a setting says which page it is on. Opening a
 * setting points it out on its page.
 */
export const SettingsSearchResultsView = ({results}: SettingsSearchResultsViewProps) => {
  const openPath = useOpenPath();

  const openResult = ({page, setting}: SettingsSearchResult) => {
    Keyboard.dismiss();
    const screen = resolveInAppLink(page.path)?.screen;
    if (setting?.id && screen) {
      requestSettingHighlight({screen, id: setting.id});
    }
    openPath(page.path);
  };

  return (
    <RowGroup title={'Results'} testID={'settingsSearchResults-view'}>
      {results.length === 0 && (
        <GroupContentRow>
          <Text>No settings found.</Text>
        </GroupContentRow>
      )}
      {results.map(result => (
        <NavigationListItem
          key={result.key}
          title={result.setting?.title ?? result.page.title}
          description={result.setting ? settingLocation(result) : result.page.description}
          onPress={() => openResult(result)}
        />
      ))}
    </RowGroup>
  );
};
