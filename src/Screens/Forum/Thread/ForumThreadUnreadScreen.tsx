import React from 'react';

import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {ForumRelationParamsSchema} from '#src/Navigation/RouteParams/ForumRouteParams';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

/**
 * The forum threads with posts the user has not read, optionally within one category.
 */
export const ForumThreadUnreadScreen = () => {
  const params = useRouteParamsValue(ForumRelationParamsSchema);
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.unread}
      title={'Unread Forums'}
      urlPath={'/forum/unread'}
      categoryID={params.cat}
      scrollToTopIntent={params.scrollToTopIntent}
    />
  );
};
