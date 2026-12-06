import {FORUM_SEARCH_ENDPOINT} from '#src/Queries/Forum/ForumCacheKeys';
import {useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {type ForumSearchData, ForumSearchDataSchema} from '#src/Structs/ControllerStructs';

export interface ForumSearchQueryParams {
  search?: string;
  category?: string;
  creatorself?: boolean;
  creator?: string;
  creatorid?: string;
  favorite?: boolean;
  mute?: boolean;
  searchposts?: string;
  unread?: boolean;
  posted?: boolean;
  start?: number;
  limit?: number;
  sort?: 'create' | 'update' | 'title';
}

export const useForumSearchQuery = (queryParams?: ForumSearchQueryParams, options = {}) => {
  return useTokenAuthPaginationQuery<ForumSearchData, ForumSearchQueryParams>(
    FORUM_SEARCH_ENDPOINT,
    {...options, schema: ForumSearchDataSchema},
    queryParams,
  );
};
