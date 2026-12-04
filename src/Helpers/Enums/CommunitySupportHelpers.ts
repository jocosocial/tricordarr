import {CommunitySupportReportIntent, CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';

/**
 * All statuses, in display order.
 */
const allStatuses: CommunitySupportReportStatus[] = [
  CommunitySupportReportStatus.new,
  CommunitySupportReportStatus.inProgress,
  CommunitySupportReportStatus.resolved,
  CommunitySupportReportStatus.infoOnly,
];

/**
 * Open reports are the ones that count toward the open report badge.
 */
const isOpenStatus = (status: CommunitySupportReportStatus): boolean =>
  status === CommunitySupportReportStatus.new || status === CommunitySupportReportStatus.inProgress;

/**
 * Labels, ordering, and open-state checks for Community Support report statuses.
 */
export const CommunitySupportReportStatusHelpers = {
  /**
   * User-facing label for a status.
   */
  getLabel: (status: CommunitySupportReportStatus): string => {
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
  },

  all: allStatuses,

  isOpen: isOpenStatus,

  /**
   * The statuses that count as open, in display order.
   */
  openStatuses: (): CommunitySupportReportStatus[] => allStatuses.filter(isOpenStatus),
} as const;

/**
 * Display helpers for Community Support report intents.
 */
export const CommunitySupportReportIntentHelpers = {
  /**
   * User-facing label for an intent.
   */
  getLabel: (intent: CommunitySupportReportIntent): string => {
    switch (intent) {
      case CommunitySupportReportIntent.infoOnly:
        return 'Information only';
      case CommunitySupportReportIntent.followUp:
        return 'Please follow up';
    }
  },
} as const;
