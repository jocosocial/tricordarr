import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useMemo, useRef, useState} from 'react';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {KaraokeSongList, type KaraokeSongListItem} from '#src/Components/Lists/Karaoke/KaraokeSongList';
import {KaraokeSearchBar} from '#src/Components/Search/KaraokeSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {AppPaths} from '#src/Libraries/AppPaths';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useKaraokeSongsQuery} from '#src/Queries/Karaoke/KaraokeQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.karaokeSearchScreen>;

export const KaraokeSearchScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <PreRegistrationScreen helpPath={AppPaths.karaokeHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.karaoke} urlPath={'/karaoke/search'}>
          <KaraokeSearchScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </MaintenanceModeScreen>
  );
};

const KaraokeSearchScreenInner = (_props: Props) => {
  const listRef = useRef<FlashListRef<KaraokeSongListItem>>(null);
  const [searchQuery, setSearchQuery] = useState('');
  /** Only search when user submits (search icon or keyboard submit). */
  const [submittedQuery, setSubmittedQuery] = useState('');

  const trimmedSubmitted = submittedQuery.trim();
  const canSearch = trimmedSubmitted.length >= 3 || trimmedSubmitted.length === 1 || trimmedSubmitted === '#';

  const {data, refetch, isFetching, hasNextPage, fetchNextPage, isFetchingNextPage} = useKaraokeSongsQuery({
    search: canSearch ? submittedQuery : undefined,
  });

  const onSearch = React.useCallback(() => {
    setSubmittedQuery(searchQuery.trim());
  }, [searchQuery]);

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

  return (
    <AppView>
      <KaraokeSearchBar
        searchQuery={searchQuery}
        onChangeSearch={setSearchQuery}
        onSearch={onSearch}
        onClear={() => {
          setSearchQuery('');
          setSubmittedQuery('');
        }}
        loading={isFetching && !isFetchingNextPage}
      />
      <KaraokeSongList
        ref={listRef}
        items={items}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        hasNextPage={hasNextPage}
        handleLoadNext={handleLoadNext}
        swipeableEnabled={true}
      />
    </AppView>
  );
};
