import React from 'react';

import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumRelationParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

/**
 * The forum threads the user has favorited, optionally within one category.
 */
export const ForumThreadFavoritesScreen = () => {
  const params = useRouteParamsValue(ForumRelationParamsSchema);
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.favorites}
      title={'Favorite Forums'}
      urlPath={'/forum/favorites'}
      categoryID={params.cat}
      scrollToTopIntent={params.scrollToTopIntent}
    />
  );
};
