/**
 * Moderation status of a piece of reportable content.
 * Matches Swiftarr's `ContentModerationStatus`.
 * https://github.com/jocosocial/swiftarr/blob/master/Sources/swiftarr/Enumerations/ReportType.swift
 */
export enum ContentModerationStatus {
  /// The initial state for all content.
  normal = 'normal',
  /// Hidden from non-mods after enough user reports. Mods can still see the original.
  autoQuarantined = 'autoQuarantined',
  /// Hidden from non-mods by a moderator. Useful as an interim while discussing.
  quarantined = 'quarantined',
  /// Deemed OK by mods and immune to auto-quarantine. Author edits reset this to normal.
  modReviewed = 'modReviewed',
  /// Visible, but not modifiable by non-mods. Immune to auto-quarantine.
  locked = 'locked',
}
