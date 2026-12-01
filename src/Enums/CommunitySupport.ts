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

export namespace CommunitySupportReportStatus {
  /**
   * User-facing label for a status.
   */
  export const getLabel = (status: CommunitySupportReportStatus): string => {
    switch (status) {
      case CommunitySupportReportStatus.new:
        return 'New';
      case CommunitySupportReportStatus.inProgress:
        return 'In Progress';
      case CommunitySupportReportStatus.resolved:
        return 'Resolved';
      case CommunitySupportReportStatus.infoOnly:
        return 'Info Only';
    }
  };

  /**
   * All statuses, in display order.
   */
  export const all: CommunitySupportReportStatus[] = [
    CommunitySupportReportStatus.new,
    CommunitySupportReportStatus.inProgress,
    CommunitySupportReportStatus.resolved,
    CommunitySupportReportStatus.infoOnly,
  ];

  /**
   * Open reports are the ones that count toward the open report badge.
   */
  export const isOpen = (status: CommunitySupportReportStatus): boolean =>
    status === CommunitySupportReportStatus.new || status === CommunitySupportReportStatus.inProgress;

  /**
   * The statuses that count as open, in display order. This is the default for the report list filter.
   */
  export const openStatuses = (): CommunitySupportReportStatus[] => all.filter(isOpen);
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

export namespace CommunitySupportReportIntent {
  /**
   * User-facing label for an intent.
   */
  export const getLabel = (intent: CommunitySupportReportIntent): string => {
    switch (intent) {
      case CommunitySupportReportIntent.infoOnly:
        return 'Information only';
      case CommunitySupportReportIntent.followUp:
        return 'Please follow up';
    }
  };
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
