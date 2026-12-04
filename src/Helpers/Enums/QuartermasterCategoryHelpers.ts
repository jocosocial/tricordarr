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
 * All categories, in display order.
 */
const all: QuartermasterCategory[] = [QuartermasterCategory.have, QuartermasterCategory.need];

/**
 * Labels and the ordered list of Quartermaster categories.
 */
export const QuartermasterCategoryHelpers = {
  getLabel,
  getDescription,
  all,
} as const;
