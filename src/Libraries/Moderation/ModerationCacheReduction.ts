import type {ReportModerationData, UserNotificationData} from '#src/Structs/ControllerStructs';

/**
 * Number of reports the moderator open-report count includes: those neither closed nor already taken by
 * a moderator. Swiftarr's count is `isClosed == false && actionGroup == nil`, and `handledBy` is set
 * together with `actionGroup`. Both Handle All and Close All move exactly these out of the count.
 */
export const countNewReports = (reports: ReportModerationData[]): number =>
  reports.filter(report => !report.isClosed && !report.handledBy).length;

/**
 * Add `delta` to the moderator open-report count in the notification data, clamped at zero. Returns the
 * same reference when the user has no moderator data or `delta` is zero.
 */
export const applyOpenReportDelta = (data: UserNotificationData, delta: number): UserNotificationData => {
  if (delta === 0 || !data.moderatorData) {
    return data;
  }
  return {
    ...data,
    moderatorData: {
      ...data.moderatorData,
      openReportCount: Math.max(0, data.moderatorData.openReportCount + delta),
    },
  };
};
