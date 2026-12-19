/**
 * The kinds of events in the server audit log (administrative and system events).
 * Matches Swiftarr's `AuditEventType`.
 */
export enum AuditEventType {
  /// An admin changed server settings and/or enabled or disabled features.
  settingsChanged = 'settingsChanged',
  /// The report threshold was reached and the server quarantined a piece of content on its own.
  contentAutoQuarantined = 'contentAutoQuarantined',
  /// A user was given a role.
  roleGranted = 'roleGranted',
  /// A user's role was removed.
  roleRevoked = 'roleRevoked',
  /// A user's access level was changed to or from a staff level.
  accessLevelChanged = 'accessLevelChanged',
  /// A TwitarrTeam member cleared all the auth rate limit lockouts.
  authRateLimitsCleared = 'authRateLimitsCleared',
  /// A TwitarrTeam member applied a venue list update from Sched.
  locationsSynced = 'locationsSynced',
}
