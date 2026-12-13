import {z} from 'zod';

import type {ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import {FORUM_CATEGORIES_ENDPOINT, getForumCategoryEndpoint} from '#src/Queries/Forum/ForumCacheKeys';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type CategoryData, CategoryDataSchema} from '#src/Structs/ControllerStructs';

export const useForumCategoriesQuery = (options: {enabled?: boolean} = {}) => {
  return useTokenAuthQuery<CategoryData[]>(FORUM_CATEGORIES_ENDPOINT, {
    ...options,
    schema: z.array(CategoryDataSchema),
  });
};

export interface ForumCategoryQueryParams {
  sort?: ForumSort;
  start?: number;
  limit?: number;
  afterdate?: string; // mutually exclusive
  beforedate?: string; // mutually exclusive
  order?: ForumSortDirection;
}

/** Fetches paginated threads for the specified forum category. */
export const useForumCategoryQuery = (categoryId: string, queryParams: ForumCategoryQueryParams = {}) => {
  return useTokenAuthPaginationQuery<CategoryData, ForumCategoryQueryParams>(
    getForumCategoryEndpoint(categoryId),
    {schema: CategoryDataSchema},
    queryParams,
  );
};
