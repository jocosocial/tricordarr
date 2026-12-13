import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {ForumPostSearchBar} from '#src/Components/Search/ForumPostSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useForumCategoryTitle} from '#src/Hooks/Forum/useForumCategoryTitle';
import {useForumThreadTitle} from '#src/Hooks/Forum/useForumThreadTitle';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

export type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.forumPostSearchScreen>;

export const ForumPostSearchScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.forumPostSearchHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.forums} urlPath={'/forums'}>
        <ForumPostSearchScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const ForumPostSearchScreenInner = ({route}: Props) => {
  // This is used deep in the FlatList to star posts by favorite users.
  // Will trigger an initial load if the data is empty else a background refetch on staleTime.
  const {isLoading: isLoadingFavorites} = useUserFavoritesQuery();
  const categoryID = route.params?.categoryID;
  const forumID = route.params?.forumID;
  const categoryTitle = useForumCategoryTitle(categoryID);
  const forumTitle = useForumThreadTitle(forumID);

  if (isLoadingFavorites) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      {categoryTitle && <ListTitleView title={categoryTitle} />}
      {forumTitle && <ListTitleView title={forumTitle} />}
      <ForumPostSearchBar categoryID={categoryID} forumID={forumID} />
    </AppView>
  );
};
