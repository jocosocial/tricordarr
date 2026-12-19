import {z} from 'zod';

import {FORUM_CATEGORIES_ENDPOINT, getForumCategoryEndpoint} from '#src/Queries/Forum/ForumCacheKeys';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type CategoryData, CategoryDataSchema} from '#src/Structs/ControllerStructs';
import type {ForumCategoryForumsQuery} from '#src/Structs/QueryStructs';

export const useForumCategoriesQuery = (options: {enabled?: boolean} = {}) => {
  return useTokenAuthQuery<CategoryData[]>(FORUM_CATEGORIES_ENDPOINT, {
    ...options,
    schema: z.array(CategoryDataSchema),
  });
};

/** Fetches paginated threads for the specified forum category. */
export const useForumCategoryQuery = (categoryId: string, queryParams: ForumCategoryForumsQuery = {}) => {
  return useTokenAuthPaginationQuery<CategoryData, ForumCategoryForumsQuery>(
    getForumCategoryEndpoint(categoryId),
    {schema: CategoryDataSchema},
    queryParams,
  );
};
