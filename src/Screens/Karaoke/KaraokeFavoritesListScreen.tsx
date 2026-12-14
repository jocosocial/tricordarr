import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useMemo, useRef} from 'react';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {KaraokeSongList, type KaraokeSongListItem} from '#src/Components/Lists/Karaoke/KaraokeSongList';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {useKaraokeSongsQuery} from '#src/Queries/Karaoke/KaraokeQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<MainStackParamList, typeof MainStackComponents.karaokeFavoritesListScreen>;

/**
 * Favorites are inherently per-user, so this stays behind LoggedInScreen even though the rest
 * of Karaoke is viewable while logged out.
 */
export const KaraokeFavoritesListScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <LoggedInScreen>
        <PreRegistrationScreen helpScreen={CommonStackComponents.karaokeHelpScreen}>
          <DisabledFeatureScreen feature={SwiftarrFeature.karaoke} urlPath={'/karaoke/favorites'}>
            <KaraokeFavoritesListScreenInner {...props} />
          </DisabledFeatureScreen>
        </PreRegistrationScreen>
      </LoggedInScreen>
    </MaintenanceModeScreen>
  );
};

const KaraokeFavoritesListScreenInner = (_props: Props) => {
  const listRef = useRef<FlashListRef<KaraokeSongListItem>>(null);
  const {data, refetch, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage} = useKaraokeSongsQuery({
    favorite: true,
  });

  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  const items = useMemo(
    () =>
      data
        ? flattenPagesUnique(
            data,
            p => p.songs,
            s => s.songID,
          )
        : [],
    [data],
  );

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ListTitleView title={'Favorites'} />
      <KaraokeSongList
        ref={listRef}
        items={items}
        swipeableEnabled={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        hasNextPage={hasNextPage}
        handleLoadNext={handleLoadNext}
      />
    </AppView>
  );
};
