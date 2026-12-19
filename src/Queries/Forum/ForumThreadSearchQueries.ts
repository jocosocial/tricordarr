import {FORUM_SEARCH_ENDPOINT} from '#src/Queries/Forum/ForumCacheKeys';
import {useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {type ForumSearchData, ForumSearchDataSchema} from '#src/Structs/ControllerStructs';
import type {ForumSearchQuery} from '#src/Structs/QueryStructs';

export const useForumSearchQuery = (queryParams?: ForumSearchQuery, options = {}) => {
  return useTokenAuthPaginationQuery<ForumSearchData, ForumSearchQuery>(
    FORUM_SEARCH_ENDPOINT,
    {...options, schema: ForumSearchDataSchema},
    queryParams,
  );
};
