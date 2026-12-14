import React from 'react';

import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumRelationParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

/**
 * The forum threads the user created, optionally within one category.
 */
export const ForumThreadOwnedScreen = () => {
  const params = useRouteParamsValue(ForumRelationParamsSchema);
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.owner}
      title={'Your Forums'}
      urlPath={'/forum/owned'}
      categoryID={params.cat}
      scrollToTopIntent={params.scrollToTopIntent}
    />
  );
};
