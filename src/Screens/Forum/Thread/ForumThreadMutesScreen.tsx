import React from 'react';

import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumRelationParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

/**
 * The forum threads the user has muted, optionally within one category.
 */
export const ForumThreadMutesScreen = () => {
  const params = useRouteParamsValue(ForumRelationParamsSchema);
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.mutes}
      title={'Muted Forums'}
      urlPath={'/forum/mutes'}
      categoryID={params.cat}
      scrollToTopIntent={params.scrollToTopIntent}
    />
  );
};
