import type {FlashListRef} from '@shopify/flash-list';
import {useQueryClient} from '@tanstack/react-query';
import React, {useEffect, useRef, useState} from 'react';
import {View} from 'react-native';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ForumPostList} from '#src/Components/Lists/Forums/ForumPostList';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumPostAlertwordParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {getNotificationCacheKeys} from '#src/Queries/Alert/NotificationCacheKeys';
import {useForumPostSearchQuery} from '#src/Queries/Forum/ForumPostSearchQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {PostData} from '#src/Structs/ControllerStructs';

/**
 * The posts that match one of the user's alert words. Wraps the list in the route-params gate.
 */
export const ForumPostAlertwordScreen = () => {
  return (
    <RouteParamsScreen schema={ForumPostAlertwordParamsSchema} urlPath={'/forumpost/search'}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forumpost/search'}>
        <ForumPostAlertwordScreenInner />
      </DisabledFeatureScreen>
    </RouteParamsScreen>
  );
};

/** The posts matching one alert word once the route params are known to be valid. */
const ForumPostAlertwordScreenInner = () => {
  const params = useRouteParamsValue(ForumPostAlertwordParamsSchema);
  const {data, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching} = useForumPostSearchQuery({
    search: params.alertWord,
  });
  const {commonStyles} = useStyles();
  const [forumPosts, setForumPosts] = useState<PostData[]>([]);
  const flatListRef = useRef<FlashListRef<PostData>>(null);
  const queryClient = useQueryClient();
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });

  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    setRefreshing,
  });

  useEffect(() => {
    if (data && data.pages) {
      setForumPosts(data.pages.flatMap(p => p.posts));
      // Rule 7.1, server-derived aggregate: viewing the posts marks them seen, which only the server can
      // turn into the new-hit counts of /notification/global.
      void Promise.all(getNotificationCacheKeys().map(key => queryClient.invalidateQueries({queryKey: key})));
    }
  }, [data, setForumPosts, queryClient, params.alertWord]);

  // Posts span the screen or pane on a tablet, as in a thread.
  return (
    <AppView contentWidth={'full'}>
      <ListTitleView title={params.alertWord} />
      <View style={[commonStyles.flex]}>
        <ForumPostList
          listRef={flatListRef}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          postList={forumPosts}
          handleLoadNext={handleLoadNext}
          itemSeparator={'time'}
          enableShowInThread={true}
          hasNextPage={hasNextPage}
        />
      </View>
    </AppView>
  );
};
