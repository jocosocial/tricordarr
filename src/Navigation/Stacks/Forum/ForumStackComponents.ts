import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {Optional, WithElevation, WithScrollToTopIntent} from '#src/Types/RouteParams';

/**
 * Params of the lists of threads the user has a relationship with. `cat` limits the list to a category, as the web
 * UI's links to these lists do.
 */
interface ForumRelationParams {
  cat?: string;
}

export type ForumStackParamList = CommonStackParamList & {
  ForumCategoriesScreen: undefined;
  ForumPostMentionScreen: Optional<WithElevation>;
  ForumPostSelfScreen: Optional<WithScrollToTopIntent>;
  ForumPostFavoriteScreen: undefined;
  ForumFavoritesScreen: Optional<WithScrollToTopIntent<ForumRelationParams>>;
  ForumMutesScreen: Optional<WithScrollToTopIntent<ForumRelationParams>>;
  ForumOwnedScreen: Optional<WithScrollToTopIntent<ForumRelationParams>>;
  ForumRecentScreen: Optional<WithScrollToTopIntent<ForumRelationParams>>;
  ForumUnreadScreen: Optional<WithScrollToTopIntent<ForumRelationParams>>;
  ForumPostAlertwordScreen: {
    alertWord: string;
  };
};

export enum ForumStackComponents {
  forumCategoriesScreen = 'ForumCategoriesScreen',
  forumPostMentionScreen = 'ForumPostMentionScreen',
  forumPostSelfScreen = 'ForumPostSelfScreen',
  forumPostFavoriteScreen = 'ForumPostFavoriteScreen',
  forumFavoritesScreen = 'ForumFavoritesScreen',
  forumMutesScreen = 'ForumMutesScreen',
  forumOwnedScreen = 'ForumOwnedScreen',
  forumRecentScreen = 'ForumRecentScreen',
  forumUnreadScreen = 'ForumUnreadScreen',
  forumPostAlertwordScreen = 'ForumPostAlertwordScreen',
}

export const useForumStackNavigation = () => useNavigation<StackNavigationProp<ForumStackParamList>>();

export const useForumStackRoute = () => useRoute<RouteProp<ForumStackParamList>>();
