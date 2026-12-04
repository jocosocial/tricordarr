import {useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {type PostSearchData, PostSearchDataSchema} from '#src/Structs/ControllerStructs';

export interface ForumPostSearchQueryParams {
  search?: string;
  hashtag?: string;
  mentionname?: string;
  mentionid?: string;
  mentionself?: boolean;
  ownreacts?: boolean;
  byself?: boolean;
  bookmarked?: boolean;
  forum?: string;
  category?: string;
  start?: number;
  limit?: number;
  creatorid?: string;
}

export const useForumPostSearchQuery = (queryParams: ForumPostSearchQueryParams = {}, options = {}) => {
  return useTokenAuthPaginationQuery<PostSearchData, ForumPostSearchQueryParams>(
    '/forum/post/search',
    {...options, schema: PostSearchDataSchema},
    queryParams,
  );
};
