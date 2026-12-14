import {getForumRelationEndpoint} from '#src/Queries/Forum/ForumCacheKeys';
import {useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {type ForumSearchData, ForumSearchDataSchema} from '#src/Structs/ControllerStructs';
import type {ForumListQuery} from '#src/Structs/QueryStructs';

export enum ForumRelationQueryType {
  owner = 'owner',
  favorites = 'favorites',
  mutes = 'mutes',
  /** Recent means recently marked as read, not recently viewed. */
  recent = 'recent',
  unread = 'unread',
}

export const useForumRelationQuery = (relation: ForumRelationQueryType, queryParams?: ForumListQuery) => {
  return useTokenAuthPaginationQuery<ForumSearchData, ForumListQuery>(
    getForumRelationEndpoint(relation),
    {schema: ForumSearchDataSchema},
    queryParams,
  );
};
