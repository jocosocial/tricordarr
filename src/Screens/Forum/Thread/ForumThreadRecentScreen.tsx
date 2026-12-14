import React from 'react';

import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumRelationParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

/**
 * The forum threads the user recently read, optionally within one category.
 */
export const ForumThreadRecentScreen = () => {
  const params = useRouteParamsValue(ForumRelationParamsSchema);
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.recent}
      title={'Recently Viewed'}
      urlPath={'/forum/recent'}
      categoryID={params.cat}
      scrollToTopIntent={params.scrollToTopIntent}
    />
  );
};
