import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {BoardgameGuideFAB} from '#src/Components/Buttons/FloatingActionButtons/BoardgameGuideFAB';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BoardgameFlatList} from '#src/Components/Lists/Boardgames/BoardgameFlatList';
import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useBoardgamesQuery} from '#src/Queries/Boardgames/BoardgameQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.boardgameListScreen>;

export const BoardgameListScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.boardgameHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.gameslist} urlPath={'/boardgames'}>
        <BoardgameListScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/** Every game, or the user's favorites. On a tablet it is a list pane, and a game opens beside it. */
const BoardgameListScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {isLoggedIn} = useSession();
  const [favorites, setFavorites] = useState(false);
  const {
    data,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    isLoading,
    hasPreviousPage,
    fetchPreviousPage,
    isFetchingPreviousPage,
    refetch,
  } = useBoardgamesQuery({favorite: favorites});

  const {refreshing, onRefresh} = useRefresh({
    refresh: refetch,
  });

  const {handleLoadNext, handleLoadPrevious} = usePagination({
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
  });

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons left>
          <Item title={'Search'} iconName={AppIcons.search} onPress={() => openPath(AppPaths.boardgameSearch())} />
          {isLoggedIn && (
            <MenuAnchor
              title={'Favorites'}
              iconName={AppIcons.favorite}
              onPress={() => setFavorites(!favorites)}
              active={favorites}
            />
          )}
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.boardgameHelp())} />
        </MaterialHeaderButtons>
      </View>
    ),
    [favorites, isLoggedIn, openPath],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const items = data
    ? flattenPagesUnique(
        data,
        p => p.gameArray,
        g => g.gameID,
      )
    : [];
  // An empty list of favorites has nothing to pick beside it.
  useEmptyListPane(!isLoading && items.length === 0);

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ListTitleView title={favorites ? 'Your Favorites' : 'All Games'} />
      <BoardgameFlatList
        items={items}
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
        handleLoadNext={handleLoadNext}
        handleLoadPrevious={handleLoadPrevious}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        scrollButtonRaised
      />
      <BoardgameGuideFAB showLabel={true} />
    </AppView>
  );
};
