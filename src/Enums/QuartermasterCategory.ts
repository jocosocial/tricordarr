/**
 * Whether a Quartermastarr item is on offer or wanted.
 * Matches Swiftarr's `QuartermasterCategory`.
 */
export enum QuartermasterCategory {
  /// The owner has this item to offer.
  have = 'have',
  /// The owner is looking for this item.
  need = 'need',
}
