import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BoardgameFlatList} from '#src/Components/Lists/Boardgames/BoardgameFlatList';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {useBoardgameExpansionsQuery} from '#src/Queries/Boardgames/BoardgameQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<MainStackParamList, typeof MainStackComponents.boardgameExpansionsScreen>;

export const BoardgameExpansionsScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.boardgameHelpScreen}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.gameslist}
          urlPath={`/boardgames/${props.route.params.boardgameID}/expansions`}>
          <BoardgameExpansionsScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </MaintenanceModeScreen>
  );
};

const BoardgameExpansionsScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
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
    isFetching,
  } = useBoardgameExpansionsQuery({boardgameID: route.params.boardgameID});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});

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
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.boardgameHelp())} />
        </MaterialHeaderButtons>
      </View>
    ),
    [openPath],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const items = data
    ? flattenPagesUnique(
        data,
        p => p.gameArray,
        g => g.gameID,
      )
    : [];

  return (
    <AppView>
      <BoardgameFlatList
        items={items}
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
        handleLoadNext={handleLoadNext}
        handleLoadPrevious={handleLoadPrevious}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
    </AppView>
  );
};
