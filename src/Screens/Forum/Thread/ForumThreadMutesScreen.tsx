import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import type {ForumStackComponents, ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

type Props = StackScreenProps<ForumStackParamList, ForumStackComponents.forumMutesScreen>;

/**
 * The forum threads the user has muted, optionally within one category.
 */
export const ForumThreadMutesScreen = ({route}: Props) => {
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.mutes}
      title={'Muted Forums'}
      urlPath={'/forum/mutes'}
      categoryID={route.params?.cat}
      scrollToTopIntent={route.params?.scrollToTopIntent}
    />
  );
};
