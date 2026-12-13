import {useForumCategoriesQuery} from '#src/Queries/Forum/ForumCategoryQueries';
import type {CategoryData} from '#src/Structs/ControllerStructs';

/**
 * The `CategoryData` of one forum category, looked up by ID in the category list cache, for screens that take only
 * a `categoryID` route param. Undefined without an ID and until the list loads.
 *
 * @param categoryID The category, or undefined for a screen that was opened without one.
 */
export const useCategoryData = (categoryID: string | undefined): CategoryData | undefined => {
  const {data} = useForumCategoriesQuery({enabled: categoryID !== undefined});
  return categoryID === undefined ? undefined : data?.find(category => category.categoryID === categoryID);
};
