import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {SettingsHeaderTitle} from '#src/Components/Navigation/SettingsHeaderTitle';
import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {SettingsSearchResultsView} from '#src/Components/Views/Settings/SettingsSearchResultsView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {ListPaneTitlesContext} from '#src/Context/Contexts/ListPaneTitlesContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {isIOS} from '#src/Libraries/Platform/Detection';
import {getRestoredSearch, rememberSearch} from '#src/Libraries/SearchRestoration';
import {visibleSettings} from '#src/Libraries/Settings/SettingsCatalog';
import {searchSettings} from '#src/Libraries/Settings/SettingsSearch';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.settingsScreen>;

/**
 * The Settings menu, with a search over every page and the settings on them. On a tablet with room for two panes it is
 * the list, the page picked opens beside it, and the rows of the menu show only their titles.
 */
export const SettingsScreen = ({navigation, route}: Props) => {
  const {appConfig} = useConfig();
  const {isLoggedIn} = useSession();
  const [searchQuery, setSearchQuery] = useState(() => getRestoredSearch(route.key) ?? '');
  const getHeaderTitle = useCallback(() => <SettingsHeaderTitle />, []);
  useEffect(() => {
    navigation.setOptions({
      headerTitle: getHeaderTitle,
    });
  }, [getHeaderTitle, navigation]);

  const groups = useMemo(
    () =>
      visibleSettings({
        developer: appConfig.enableDeveloperOptions,
        signedIn: isLoggedIn,
        platform: isIOS ? 'ios' : 'android',
      }),
    [appConfig.enableDeveloperOptions, isLoggedIn],
  );
  const results = useMemo(() => searchSettings(groups, searchQuery), [groups, searchQuery]);

  const handleChangeSearch = (query: string) => {
    setSearchQuery(query);
    rememberSearch(route.key, query);
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <SearchBarBase
          testID={'settingsSearch-input'}
          placeholder={'Search settings'}
          searchQuery={searchQuery}
          onChangeSearch={handleChangeSearch}
          onClear={() => handleChangeSearch('')}
          autoSearch={true}
          autoCorrect={false}
          minLength={1}
        />
        {searchQuery.trim() ? (
          <SettingsSearchResultsView results={results} />
        ) : (
          <ListPaneTitlesContext.Provider value={true}>
            {groups
              .filter(group => !group.searchOnly)
              .map(group => (
                <RowGroup key={group.title} title={group.title}>
                  {group.pages.map(page => (
                    <NavigationListItem
                      key={page.path}
                      title={page.title}
                      description={page.description}
                      navPath={page.path}
                    />
                  ))}
                </RowGroup>
              ))}
          </ListPaneTitlesContext.Provider>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
