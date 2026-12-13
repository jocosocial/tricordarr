import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import type {ForumStackComponents, ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

type Props = StackScreenProps<ForumStackParamList, ForumStackComponents.forumRecentScreen>;

/**
 * The forum threads the user recently read, optionally within one category.
 */
export const ForumThreadRecentScreen = ({route}: Props) => {
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.recent}
      title={'Recently Viewed'}
      urlPath={'/forum/recent'}
      categoryID={route.params?.cat}
      scrollToTopIntent={route.params?.scrollToTopIntent}
    />
  );
};
