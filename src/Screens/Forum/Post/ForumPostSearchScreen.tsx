import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {ForumPostSearchBar} from '#src/Components/Search/ForumPostSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useCategoryData} from '#src/Hooks/Forum/useCategoryData';
import {useForumData} from '#src/Hooks/Forum/useForumData';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ForumPostSearchParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumThreadQuery} from '#src/Queries/Forum/ForumThreadQueries';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

export type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.forumPostSearchScreen>;

/**
 * Post search, optionally limited to a category or a thread.
 */
export const ForumPostSearchScreen = () => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.forumPostSearchHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forums'}>
        <ForumPostSearchScreenInner />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * The post search form and results, scoped by the route params.
 */
const ForumPostSearchScreenInner = () => {
  const params = useRouteParamsValue(ForumPostSearchParamsSchema);
  // This is used deep in the FlatList to star posts by favorite users.
  // Will trigger an initial load if the data is empty else a background refetch on staleTime.
  const {isLoading: isLoadingFavorites} = useUserFavoritesQuery();
  const categoryID = params.categoryID;
  const forumID = params.forumID;
  const category = useCategoryData(categoryID);
  // The thread the user came from, read out of the cache without refetching it.
  const {data: forumPages} = useForumThreadQuery(forumID, undefined, {
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
  const forum = useForumData(forumPages);

  if (isLoadingFavorites) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  // Results span the screen or pane on a tablet, as the posts in a thread do.
  return (
    <AppView contentWidth={'full'}>
      {category && <ListTitleView title={category.title} />}
      {forum && <ListTitleView title={forum.title} />}
      <ForumPostSearchBar categoryID={categoryID} forumID={forumID} />
    </AppView>
  );
};
