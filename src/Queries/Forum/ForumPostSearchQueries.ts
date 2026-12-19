import {FORUM_POST_SEARCH_ENDPOINT} from '#src/Queries/Forum/ForumCacheKeys';
import {useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {type PostSearchData, PostSearchDataSchema} from '#src/Structs/ControllerStructs';
import type {ForumPostSearchQuery} from '#src/Structs/QueryStructs';

export const useForumPostSearchQuery = (queryParams: ForumPostSearchQuery = {}, options = {}) => {
  return useTokenAuthPaginationQuery<PostSearchData, ForumPostSearchQuery>(
    FORUM_POST_SEARCH_ENDPOINT,
    {...options, schema: PostSearchDataSchema},
    queryParams,
  );
};
