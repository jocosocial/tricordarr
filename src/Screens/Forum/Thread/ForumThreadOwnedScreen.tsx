import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import type {ForumStackComponents, ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

type Props = StackScreenProps<ForumStackParamList, ForumStackComponents.forumOwnedScreen>;

/**
 * The forum threads the user created, optionally within one category.
 */
export const ForumThreadOwnedScreen = ({route}: Props) => {
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.owner}
      title={'Your Forums'}
      urlPath={'/forum/owned'}
      categoryID={route.params?.cat}
      scrollToTopIntent={route.params?.scrollToTopIntent}
    />
  );
};
