import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import type {ForumStackComponents, ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {ForumRelationQueryType} from '#src/Queries/Forum/ForumThreadRelationQueries';
import {ForumThreadRelationScreenBase} from '#src/Screens/Forum/Thread/ForumThreadRelationScreenBase';

type Props = StackScreenProps<ForumStackParamList, ForumStackComponents.forumUnreadScreen>;

/**
 * The forum threads with posts the user has not read, optionally within one category.
 */
export const ForumThreadUnreadScreen = ({route}: Props) => {
  return (
    <ForumThreadRelationScreenBase
      relationType={ForumRelationQueryType.unread}
      title={'Unread Forums'}
      urlPath={'/forum/unread'}
      categoryID={route.params?.cat}
      scrollToTopIntent={route.params?.scrollToTopIntent}
    />
  );
};
