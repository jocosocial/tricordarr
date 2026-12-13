/**
 * Whether a daily report is still being worked on. Matches Swiftarr's `DailyReportStatus`.
 */
export enum DailyReportStatus {
  /// Being edited. The default for a newly generated report.
  draft = 'draft',
  /// Signed off and ready to send. Final reports can't be edited until they're set back to draft.
  final = 'final',
}
