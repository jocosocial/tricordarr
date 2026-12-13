import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import type {ForumStackComponents, ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

type Props = StackScreenProps<ForumStackParamList, ForumStackComponents.forumFavoritesScreen>;

/**
 * The forum threads the user has favorited, optionally within one category.
 */
export const ForumThreadFavoritesScreen = ({route}: Props) => {
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.favorites}
      title={'Favorite Forums'}
      urlPath={'/forum/favorites'}
      categoryID={route.params?.cat}
      scrollToTopIntent={route.params?.scrollToTopIntent}
    />
  );
};
