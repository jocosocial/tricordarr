import type {StackScreenProps} from '@react-navigation/stack';
import {useQueryClient} from '@tanstack/react-query';
import {decode} from 'html-entities';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {HeaderFavoriteButton} from '#src/Components/Buttons/HeaderButtons/HeaderFavoriteButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useBoardgameData} from '#src/Context/Contexts/BoardgameDataContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {BoardgameDataHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {MainStackComponents, type MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {useBoardgameFavoriteMutation} from '#src/Queries/Boardgames/BoardgameMutations';
import {useBoardgameQuery} from '#src/Queries/Boardgames/BoardgameQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<MainStackParamList, MainStackComponents.boardgameScreen>;

// This is kinda shady.
const decodeHtml = (html?: string) => {
  let text = decode(html);
  return text.replaceAll('<br/>', '\n').replaceAll('    ', '').trimEnd();
};

export const BoardgameScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.boardgameHelpScreen}>
        <DisabledFeatureScreen feature={SwiftarrFeature.gameslist} urlPath={'/boardgames'}>
          <BoardgameScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </MaintenanceModeScreen>
  );
};

const BoardgameScreenInner = ({navigation, route}: Props) => {
  const {isLoggedIn} = useSession();
  const {data, isFetching, isLoading, refetch} = useBoardgameQuery({boardgameID: route.params.boardgame.gameID});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const favoriteMutation = useBoardgameFavoriteMutation();
  const queryClient = useQueryClient();
  const {getPlayers, getPlayingTime} = useBoardgameData();

  const onFavorite = useCallback(() => {
    if (data) {
      favoriteMutation.mutate(
        {
          boardgameID: data.gameID,
          action: data.isFavorite ? 'unfavorite' : 'favorite',
        },
        {
          onSuccess: async () => {
            const invalidations = BoardgameDataHelpers.getCacheKeys(data.gameID).map(key => {
              return queryClient.invalidateQueries({queryKey: key});
            });
            await Promise.all(invalidations);
          },
        },
      );
    }
  }, [data, favoriteMutation, queryClient]);

  const onCreate = useCallback(() => {
    if (data) {
      navigation.push(MainStackComponents.boardgameCreateLfgScreen, {
        boardgame: data,
      });
    }
  }, [data, navigation]);

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons left>
          {data && isLoggedIn && (
            <>
              <Item title={'Create LFG'} iconName={AppIcons.lfgCreate} onPress={onCreate} />
              <HeaderFavoriteButton isFavorite={data.isFavorite} onPress={onFavorite} />
            </>
          )}
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.boardgameHelpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    ),
    [data, isLoggedIn, navigation, onCreate, onFavorite],
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading || !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const players = getPlayers(data);
  const playingTime = getPlayingTime(data);

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <DataFieldListItem title={'Name'} description={data.gameName} />
        {!!players && <DataFieldListItem title={'Players'} description={players} />}
        {!!playingTime && <DataFieldListItem title={'Playing Time'} description={playingTime} />}
        {!!data.avgRating && <DataFieldListItem title={'Rating (1-10)'} description={data.avgRating.toFixed(2)} />}
        {!!data.yearPublished && <DataFieldListItem title={'Year'} description={data.yearPublished} />}
        {!!data.complexity && data.complexity > 0 && (
          <DataFieldListItem title={'Complexity (1-5)'} description={data.complexity.toFixed(0)} />
        )}
        {!!data.gameDescription && (
          <DataFieldListItem title={'Description'} description={decodeHtml(data.gameDescription)} />
        )}
        {data.gameTypes.length > 0 && (
          <DataFieldListItem title={'Game Types'} description={data.gameTypes.join(', ')} />
        )}
        {data.categories.length > 0 && (
          <DataFieldListItem title={'Categories'} description={data.categories.join(', ')} />
        )}
        {data.mechanics.length > 0 && <DataFieldListItem title={'Mechanics'} description={data.mechanics.join(', ')} />}
        {!!data.donatedBy && <DataFieldListItem title={'Donated By'} description={data.donatedBy} />}
        {(data.isExpansion || data.hasExpansions) && (
          <PaddedContentView padTop={true}>
            <PrimaryActionButton
              testID={'expansions-button'}
              buttonText={'Expansions'}
              onPress={() =>
                navigation.push(MainStackComponents.boardgameExpansionsScreen, {
                  boardgameID: route.params.boardgame.gameID,
                })
              }
            />
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
