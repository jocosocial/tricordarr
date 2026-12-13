import {useForumCategoriesQuery} from '#src/Queries/Forum/ForumCategoryQueries';

/**
 * The title of a forum category looked up by ID from the category list cache, for screens that take only a
 * `categoryID` route param. Undefined without an ID and until the list loads.
 */
export const useForumCategoryTitle = (categoryID: string | undefined): string | undefined => {
  const {data} = useForumCategoriesQuery({enabled: categoryID !== undefined});
  return categoryID === undefined ? undefined : data?.find(category => category.categoryID === categoryID)?.title;
};
