import type {StackScreenProps} from '@react-navigation/stack';
import type {FlashListRef} from '@shopify/flash-list';
import React, {useRef} from 'react';
import {View} from 'react-native';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {TimeDivider} from '#src/Components/Lists/Dividers/TimeDivider';
import {ForumPostList} from '#src/Components/Lists/Forums/ForumPostList';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumPostPinnedParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumThreadPinnedPostsQuery, useForumThreadQuery} from '#src/Queries/Forum/ForumThreadQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import type {PostData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumPostPinnedScreen>;

/**
 * The pinned posts of one thread. Wraps the list in the route-params gate.
 */
export const ForumPostPinnedScreen = (props: Props) => {
  return (
    <RouteParamsScreen schema={ForumPostPinnedParamsSchema} urlPath={`/forum/${props.route.params.forumID}`}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={`/forum/${props.route.params.forumID}`}>
        <ForumPostPinnedScreenInner />
      </DisabledFeatureScreen>
    </RouteParamsScreen>
  );
};

/** The pinned posts of one thread once the route params are known to be valid. */
const ForumPostPinnedScreenInner = () => {
  const params = useRouteParamsValue(ForumPostPinnedParamsSchema);
  const {data, refetch, isFetching} = useForumThreadPinnedPostsQuery(params.forumID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const {data: forumData} = useForumThreadQuery(params.forumID);
  const {commonStyles} = useStyles();
  const flatListRef = useRef<FlashListRef<PostData>>(null);

  if (data === undefined) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (data.length === 0) {
    return (
      <AppView>
        <ScrollingContentView
          isStack={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <PaddedContentView padTop={true}>
            <TimeDivider label={'No posts to display'} />
          </PaddedContentView>
        </ScrollingContentView>
      </AppView>
    );
  }

  const getListHeader = () => <PaddedContentView />;

  // Posts span the screen or pane on a tablet, as in a thread.
  return (
    <AppView contentWidth={'full'}>
      <View style={[commonStyles.flex]}>
        <ForumPostList
          listRef={flatListRef}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          postList={data}
          enableShowInThread={true}
          forumData={forumData?.pages[0]}
          getListHeader={getListHeader}
        />
      </View>
    </AppView>
  );
};
