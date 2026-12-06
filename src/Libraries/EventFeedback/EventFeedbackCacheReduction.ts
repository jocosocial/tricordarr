import type {EventFeedbackData, EventFeedbackReport, EventFeedbackSelectionData} from '#src/Structs/ControllerStructs';

/**
 * Apply submitted feedback to the user's cached report for that event. Only what the form edits
 * changes (host name, attendance, recap, issues), plus the modification time, which also marks the
 * report as one that exists, so the form reads as an edit. The title, location and time of the event
 * are pre-filled by the server and not editable. An unloaded cache stays unloaded.
 *
 * @param submittedAt ISO8601 time the feedback was submitted. Swiftarr's own time replaces it on the next fetch.
 */
export const withSubmittedFeedback = (
  report: EventFeedbackReport | undefined,
  data: EventFeedbackData,
  submittedAt: string,
): EventFeedbackReport | undefined => {
  if (!report) {
    return report;
  }
  return {
    ...report,
    hostName: data.hostName,
    attendance: data.attendance,
    recapString: data.recapString,
    issuesString: data.issuesString,
    reportModDate: submittedAt,
  };
};

/**
 * Mark an event as one the user has given feedback on, in the event list. Swiftarr builds
 * `existingFeedback` as the subset of `events` with feedback, in the same order (newest start first),
 * so it is rebuilt from `events` rather than inserted into. Returns the same object when the event is
 * not in `events` (nothing to mark) or is already marked.
 */
export const withFeedbackListed = (
  list: EventFeedbackSelectionData | undefined,
  eventUID: string,
): EventFeedbackSelectionData | undefined => {
  if (!list || !list.events.some(event => event.uid === eventUID)) {
    return list;
  }
  const existingIDs = new Set(list.existingFeedback.map(event => event.eventID));
  if (list.existingFeedback.some(event => event.uid === eventUID)) {
    return list;
  }
  return {
    ...list,
    existingFeedback: list.events.filter(event => event.uid === eventUID || existingIDs.has(event.eventID)),
  };
};
