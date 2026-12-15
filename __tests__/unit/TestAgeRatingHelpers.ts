import {AgeRating} from '#src/Enums/AgeRating';
import {AgeRatingHelpers} from '#src/Helpers/Enums/AgeRatingHelpers';

describe('AgeRatingHelpers.getLabel', () => {
  it('labels every rating like the Site UI', () => {
    expect(AgeRatingHelpers.getLabel(AgeRating.allAges)).toBe('All Ages');
    expect(AgeRatingHelpers.getLabel(AgeRating.teensAndOlder)).toBe('Teens and Older');
    expect(AgeRatingHelpers.getLabel(AgeRating.adultsOnly)).toBe('Adults Only');
    expect(AgeRatingHelpers.getLabel(AgeRating.kidsOnly)).toBe('Specifically for Kids');
    expect(AgeRatingHelpers.getLabel('unrated')).toBe('Unrated');
  });

  it('returns undefined for an absent rating', () => {
    expect(AgeRatingHelpers.getLabel(undefined)).toBeUndefined();
  });
});

describe('AgeRatingHelpers.matchesFilter', () => {
  it('matches everything when there is no filter', () => {
    expect(AgeRatingHelpers.matchesFilter(undefined, undefined)).toBe(true);
    expect(AgeRatingHelpers.matchesFilter(AgeRating.adultsOnly, undefined)).toBe(true);
  });

  it('matches only the selected rating', () => {
    expect(AgeRatingHelpers.matchesFilter(AgeRating.adultsOnly, AgeRating.adultsOnly)).toBe(true);
    expect(AgeRatingHelpers.matchesFilter(AgeRating.allAges, AgeRating.adultsOnly)).toBe(false);
    expect(AgeRatingHelpers.matchesFilter(undefined, AgeRating.adultsOnly)).toBe(false);
  });

  it('matches only unrated events for the unrated filter', () => {
    expect(AgeRatingHelpers.matchesFilter(undefined, 'unrated')).toBe(true);
    expect(AgeRatingHelpers.matchesFilter(AgeRating.kidsOnly, 'unrated')).toBe(false);
  });
});
