import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {KaraokeLibraryFilterButtons} from '#src/Components/Buttons/SegmentedButtons/KaraokeLibraryFilterButtons';
import {KaraokePerformanceListView} from '#src/Components/Lists/Karaoke/KaraokePerformanceListView';
import {KaraokeSongLibraryView} from '#src/Components/Lists/Karaoke/KaraokeSongLibraryView';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useKaraokeSearchInput} from '#src/Hooks/Karaoke/useKaraokeSearchInput';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {KaraokeLibraryFilter} from '#src/Libraries/Karaoke/KaraokeSearch';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.karaokePerformanceListScreen>;

export const KaraokePerformanceListScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.karaokeHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.karaoke} urlPath={'/karaoke'}>
        <KaraokePerformanceListScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const styles = StyleSheet.create({
  page: {flex: 1},
});

/**
 * Recent performances. Where the page has room for two columns the song library, with its search and a favorites filter,
 * sits beside them in equal halves, each scrolling on its own; otherwise Search and Favorites are screens of their own.
 * The screen holds both search boxes and the filter, so a change between the two layouts keeps them.
 */
const KaraokePerformanceListScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {isLoggedIn} = useSession();
  const {commonStyles} = useStyles();
  const {visible, openMenu, closeMenu} = useMenu();
  const [searchHistoryVisible, setSearchHistoryVisible] = useState(false);
  const historySearch = useKaraokeSearchInput();
  const librarySearch = useKaraokeSearchInput();
  const [libraryFilter, setLibraryFilter] = useState<KaraokeLibraryFilter>('all');

  const {theme} = useAppTheme();
  const {pageSpace, onLayout} = usePageSpace();
  const hasColumns = pageSpace === 'columns';

  // Each column holds a list that scrolls on its own, so the columns fill the page's height. They meet at a hairline,
  // as panes do, with no gap: each column's rows already pad themselves.
  const columnStyles = useMemo(
    () =>
      StyleSheet.create({
        column: commonStyles.flex,
        libraryColumn: {
          ...commonStyles.flex,
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.outlineVariant,
        },
        filterButtons: {
          ...commonStyles.paddingTopSmall,
          ...commonStyles.paddingHorizontalSmall,
        },
      }),
    [commonStyles, theme.colors.outlineVariant],
  );

  const {onClear: clearHistorySearch} = historySearch;
  const toggleSearchHistory = useCallback(() => {
    setSearchHistoryVisible(v => !v);
    if (searchHistoryVisible) {
      clearHistorySearch();
    }
  }, [searchHistoryVisible, clearHistorySearch]);

  const menuAnchor = useMemo(
    () => <MenuAnchor title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />,
    [openMenu],
  );

  // Favorites is a filter of the library, so its button goes while the library is on the page.
  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons left>
          {!hasColumns && (
            <Item
              title={'Favorites'}
              iconName={AppIcons.favorite}
              onPress={() => openPath(AppPaths.karaokeFavoritesList())}
            />
          )}
          <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
            <Menu.Item
              title={searchHistoryVisible ? 'Hide Search History' : 'Search History'}
              leadingIcon={AppIcons.search}
              onPress={() => {
                toggleSearchHistory();
                closeMenu();
              }}
            />
            <Menu.Item
              title={'Help'}
              leadingIcon={AppIcons.help}
              onPress={() => {
                closeMenu();
                openPath(AppPaths.karaokeHelp());
              }}
            />
          </AppMenu>
        </MaterialHeaderButtons>
      </View>
    ),
    [hasColumns, visible, closeMenu, menuAnchor, searchHistoryVisible, openPath, toggleSearchHistory],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  const performances = (
    <KaraokePerformanceListView
      search={searchHistoryVisible ? historySearch : undefined}
      isColumn={hasColumns}
      scrollButtonRaised={!hasColumns}
    />
  );

  // Favorites need a token, so a logged out viewer gets the whole library and no filter.
  const showFavorites = isLoggedIn && libraryFilter === 'favorites';
  const library = (
    <KaraokeSongLibraryView
      favorite={showFavorites}
      search={librarySearch}
      title={'Song Library'}
      isColumn={true}
      controls={
        isLoggedIn && (
          <View style={columnStyles.filterButtons}>
            <KaraokeLibraryFilterButtons filter={libraryFilter} setFilter={setLibraryFilter} />
          </View>
        )
      }
    />
  );

  return (
    <AppView contentWidth={'full'}>
      <View style={styles.page} onLayout={onLayout}>
        {hasColumns ? (
          <ColumnsView
            preset={'equal'}
            fill={true}
            columns={[
              <View key={'performances'} style={columnStyles.column}>
                {performances}
              </View>,
              <View key={'library'} style={columnStyles.libraryColumn}>
                {library}
              </View>,
            ]}
          />
        ) : (
          performances
        )}
      </View>
      {!hasColumns && (
        <BaseFAB
          testID={'karaokeSearch-fab'}
          icon={AppIcons.search}
          label={'Search Library'}
          onPress={() => openPath(AppPaths.karaokeSearch())}
        />
      )}
    </AppView>
  );
};
