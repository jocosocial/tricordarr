import {AgeRating, type AgeRatingFilterKey} from '#src/Enums/AgeRating';

/**
 * Human-readable label for an age rating, matching the Site UI. Returns undefined for an
 * absent value so callers can omit the field rather than render "Unknown".
 */
const getLabel = (rating?: AgeRating | AgeRatingFilterKey): string | undefined => {
  switch (rating) {
    case AgeRating.allAges:
      return 'All Ages';
    case AgeRating.teensAndOlder:
      return 'Teens and Older';
    case AgeRating.adultsOnly:
      return 'Adults Only';
    case AgeRating.kidsOnly:
      return 'Specifically for Kids';
    case 'unrated':
      return 'Unrated';
    default:
      return undefined;
  }
};

/**
 * TRUE when an event with the given rating passes the age rating filter. No filter matches
 * everything; `unrated` matches only events with no rating.
 */
const matchesFilter = (rating: AgeRating | undefined, filter?: AgeRatingFilterKey): boolean => {
  if (!filter) {
    return true;
  }
  if (filter === 'unrated') {
    return rating === undefined;
  }
  return rating === filter;
};

/**
 * Labels and filter matching for event age ratings.
 */
export const AgeRatingHelpers = {
  getLabel,
  matchesFilter,
} as const;
