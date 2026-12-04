/**
 * Where a Community Support report stands.
 * Matches Swiftarr's `CommunitySupportReportStatus`.
 */
export enum CommunitySupportReportStatus {
  /// Filed, and nobody has looked at it yet.
  new = 'new',
  /// Someone on the team is working on it.
  inProgress = 'inProgress',
  /// Dealt with.
  resolved = 'resolved',
  /// Filed for the team's information only; the reporter didn't ask for follow-up.
  infoOnly = 'infoOnly',
}

/**
 * What the reporter wants done with their report.
 * Matches Swiftarr's `CommunitySupportReportIntent`.
 */
export enum CommunitySupportReportIntent {
  /// "I just want you to know about this."
  infoOnly = 'infoOnly',
  /// "Please follow up."
  followUp = 'followUp',
}

/**
 * The kinds of entries in the Community Support action log.
 * Matches Swiftarr's `CommunitySupportActionType`. The server also sends a readable `actionLabel`,
 * so this is only needed to branch on a type.
 */
export enum CommunitySupportActionType {
  reportCreated = 'reportCreated',
  statusChanged = 'statusChanged',
  discussionStarted = 'discussionStarted',
  reportsExported = 'reportsExported',
}
