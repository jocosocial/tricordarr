/**
 * Lifted from https://github.com/jocosocial/swiftarr/blob/master/Sources/swiftarr/Enumerations/FezVisibility.swift
 * These have to stay lower-case in the values since those are what get POST'd to the server.
 */
export enum FezVisibility {
  /// The default for Seamails (open/closed) and personalEvent. A non-member, non-moderator GET on the fez 403s.
  private = 'private',
  /// The default for all LFG types. Non-members can view the fez (but not `members`) and can search for it.
  public = 'public',
  /// Only valid on privateEvent. Non-members can view the fez (but not `members`) via a direct link,
  /// and can self-join, but the event is never listed/searchable.
  unlisted = 'unlisted',
}
