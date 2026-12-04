import {z} from 'zod';

import type {ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type CategoryData, CategoryDataSchema} from '#src/Structs/ControllerStructs';

export const useForumCategoriesQuery = () => {
  return useTokenAuthQuery<CategoryData[]>('/forum/categories', {schema: z.array(CategoryDataSchema)});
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
    `/forum/categories/${categoryId}`,
    {schema: CategoryDataSchema},
    queryParams,
  );
};
