import {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';

/**
 * User-facing label for a category.
 */
const getLabel = (category: QuartermasterCategory): string => {
  switch (category) {
    case QuartermasterCategory.have:
      return 'Have';
    case QuartermasterCategory.need:
      return 'Need';
  }
};

/**
 * Longer description used in the create/edit form.
 */
const getDescription = (category: QuartermasterCategory): string => {
  switch (category) {
    case QuartermasterCategory.have:
      return 'Have -- I have this to offer';
    case QuartermasterCategory.need:
      return "Need -- I'm looking for this";
  }
};

/**
 * Search bar placeholder, worded like the Swiftarr website: "Search your items" for the Mine view,
 * otherwise by category.
 */
const getSearchPlaceholder = (category: QuartermasterCategory, mine: boolean): string => {
  if (mine) {
    return 'Search your items';
  }
  switch (category) {
    case QuartermasterCategory.have:
      return 'Search items people have';
    case QuartermasterCategory.need:
      return 'Search items people need';
  }
};

/**
 * All categories, in display order.
 */
const all: QuartermasterCategory[] = [QuartermasterCategory.have, QuartermasterCategory.need];

/**
 * Labels and the ordered list of Quartermaster categories.
 */
export const QuartermasterCategoryHelpers = {
  getLabel,
  getDescription,
  getSearchPlaceholder,
  all,
} as const;
