/**
 * The age appropriateness rating of an event, as designated by its organizer.
 * Matches Swiftarr's `AgeRating`.
 */
export enum AgeRating {
  /// Suitable for everyone.
  allAges = 'allAges',
  /// Suitable for teens and older.
  teensAndOlder = 'teensAndOlder',
  /// Adults only.
  adultsOnly = 'adultsOnly',
  /// Specifically for kids.
  kidsOnly = 'kidsOnly',
}

/** An age rating to filter by, or `unrated` for events that have no rating. */
export type AgeRatingFilterKey = AgeRating | 'unrated';
