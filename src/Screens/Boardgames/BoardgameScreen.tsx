import type {StackScreenProps} from '@react-navigation/stack';
import {decode} from 'html-entities';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {HeaderFavoriteButton} from '#src/Components/Buttons/HeaderButtons/HeaderFavoriteButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useBoardgameData} from '#src/Context/Contexts/BoardgameDataContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useBoardgameFavoriteMutation} from '#src/Queries/Boardgames/BoardgameMutations';
import {useBoardgameQuery} from '#src/Queries/Boardgames/BoardgameQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.boardgameScreen>;

// This is kinda shady.
const decodeHtml = (html?: string) => {
  let text = decode(html);
  return text.replaceAll('<br/>', '\n').replaceAll('    ', '').trimEnd();
};

export const BoardgameScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.boardgameHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.gameslist} urlPath={'/boardgames'}>
        <BoardgameScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * A game's facts, description and details. Where the page has room, the facts sit in a sidebar beside the description
 * and details; otherwise they stack as on a phone.
 */
const BoardgameScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {isLoggedIn} = useSession();
  const {data, isFetching, isLoading, refetch} = useBoardgameQuery({boardgameID: route.params.boardgameID});
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const favoriteMutation = useBoardgameFavoriteMutation();
  const {getPlayers, getPlayingTime} = useBoardgameData();
  const {pageSpace, onLayout} = usePageSpace();

  /** Toggle favorite. The mutation hook owns the cache update and its rollback. */
  const onFavorite = useCallback(() => {
    if (data && !favoriteMutation.isPending) {
      favoriteMutation.mutate({
        boardgame: data,
        action: data.isFavorite ? 'unfavorite' : 'favorite',
      });
    }
  }, [data, favoriteMutation]);

  const onCreate = useCallback(() => {
    if (data) {
      openPath(AppPaths.boardgameCreateLfg(data.gameID));
    }
  }, [data, openPath]);

  const getNavButtons = useCallback(
    () => (
      <View>
        <MaterialHeaderButtons left>
          {data && isLoggedIn && (
            <>
              <Item title={'Create LFG'} iconName={AppIcons.lfgCreate} onPress={onCreate} />
              <HeaderFavoriteButton
                isFavorite={data.isFavorite}
                onPress={onFavorite}
                disabled={favoriteMutation.isPending}
              />
            </>
          )}
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.boardgameHelp())} />
        </MaterialHeaderButtons>
      </View>
    ),
    [data, isLoggedIn, onCreate, onFavorite, favoriteMutation.isPending, openPath],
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
  const hasDetails =
    data.gameTypes.length > 0 || data.categories.length > 0 || data.mechanics.length > 0 || !!data.donatedBy;

  const summary = (
    <RowGroup>
      <DataFieldListItem title={'Name'} description={data.gameName} />
      {!!players && <DataFieldListItem inline={true} title={'Players'} description={players} />}
      {!!playingTime && <DataFieldListItem inline={true} title={'Playing Time'} description={playingTime} />}
      {!!data.avgRating && (
        <DataFieldListItem inline={true} title={'Rating (1-10)'} description={data.avgRating.toFixed(2)} />
      )}
      {!!data.yearPublished && <DataFieldListItem inline={true} title={'Year'} description={data.yearPublished} />}
      {!!data.complexity && data.complexity > 0 && (
        <DataFieldListItem inline={true} title={'Complexity (1-5)'} description={data.complexity.toFixed(0)} />
      )}
    </RowGroup>
  );
  const description = !!data.gameDescription && (
    <RowGroup title={'Description'}>
      <GroupContentRow>
        <Text>{decodeHtml(data.gameDescription)}</Text>
      </GroupContentRow>
    </RowGroup>
  );
  const details = hasDetails && (
    <RowGroup title={'Details'}>
      {data.gameTypes.length > 0 && <DataFieldListItem title={'Game Types'} description={data.gameTypes.join(', ')} />}
      {data.categories.length > 0 && (
        <DataFieldListItem title={'Categories'} description={data.categories.join(', ')} />
      )}
      {data.mechanics.length > 0 && <DataFieldListItem title={'Mechanics'} description={data.mechanics.join(', ')} />}
      {!!data.donatedBy && <DataFieldListItem title={'Donated By'} description={data.donatedBy} />}
    </RowGroup>
  );
  // In a plain View: PaddedContentView is flex: 1, which would stretch it down a column beside a taller one.
  const expansions = (data.isExpansion || data.hasExpansions) && (
    <View>
      <PaddedContentView padTop={true}>
        <PrimaryActionButton
          testID={'expansions-button'}
          buttonText={'Expansions'}
          onPress={() => openPath(AppPaths.boardgameExpansions(route.params.boardgameID))}
        />
      </PaddedContentView>
    </View>
  );
  // Columns only when the wide one has something in it. Otherwise the summary would sit in two fifths of an empty row.
  const inColumns = pageSpace === 'columns' && (!!description || !!details);

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View onLayout={onLayout}>
          {inColumns ? (
            <ColumnsView
              preset={'sidebar'}
              columns={[
                <>
                  {summary}
                  {expansions}
                </>,
                <>
                  {description}
                  {details}
                </>,
              ]}
            />
          ) : (
            <>
              {summary}
              {description}
              {details}
              {expansions}
            </>
          )}
        </View>
      </ScrollingContentView>
    </AppView>
  );
};
