import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {
  ForumPostAlertwordParams,
  ForumPostMentionParams,
  ForumPostSelfParams,
  ForumRelationParams,
} from '#src/Navigation/RouteParams/ForumRouteParams';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {Optional} from '#src/Types/RouteParams';

export type ForumStackParamList = CommonStackParamList & {
  ForumCategoriesScreen: undefined;
  ForumPostMentionScreen: Optional<ForumPostMentionParams>;
  ForumPostSelfScreen: Optional<ForumPostSelfParams>;
  ForumPostFavoriteScreen: undefined;
  ForumFavoritesScreen: Optional<ForumRelationParams>;
  ForumMutesScreen: Optional<ForumRelationParams>;
  ForumOwnedScreen: Optional<ForumRelationParams>;
  ForumRecentScreen: Optional<ForumRelationParams>;
  ForumUnreadScreen: Optional<ForumRelationParams>;
  ForumPostAlertwordScreen: ForumPostAlertwordParams;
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
