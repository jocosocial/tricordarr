import {replaceTriggerValues, triggerRegEx} from 'react-native-controlled-mentions';

import {CommunitySupportReportIntent, type CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import type {CommunitySupportReportCreateData, CommunitySupportStatusChangeData} from '#src/Structs/ControllerStructs';
import type {CommunitySupportReportFormValues, CommunitySupportStatusFormValues} from '#src/Types/FormValues';

/** Swiftarr's limits on Community Support text fields. */
export const COMMUNITY_SUPPORT_MEMBER_NAME_MAX = 100;
export const COMMUNITY_SUPPORT_REPORTER_HANDLE_MAX = 100;
export const COMMUNITY_SUPPORT_CABIN_MAX = 50;
export const COMMUNITY_SUPPORT_SUBJECT_NAME_MAX = 100;
export const COMMUNITY_SUPPORT_TIME_MAX = 200;
export const COMMUNITY_SUPPORT_LOCATION_MAX = 200;
export const COMMUNITY_SUPPORT_DESCRIPTION_MAX = 10_000;
export const COMMUNITY_SUPPORT_OUTCOME_MAX = 5_000;
export const COMMUNITY_SUPPORT_LIVED_EXPERIENCES_MAX = 5_000;
export const COMMUNITY_SUPPORT_NOTE_MAX = 5_000;

/**
 * Blank form values for a new report.
 * @param memberName The filing team member's name, which the form starts with.
 */
export const getEmptyCommunitySupportReportFormValues = (memberName = ''): CommunitySupportReportFormValues => ({
  memberName,
  reporter: '',
  reporterCabin: '',
  subject: '',
  reporterExperienced: false,
  reporterWitnessed: false,
  intent: CommunitySupportReportIntent.followUp,
  mayContact: false,
  experienceTime: '',
  experienceLocation: '',
  experienceDescription: '',
  preferredOutcome: '',
  livedExperiences: '',
});

/**
 * Blank form values for a status change. The status starts on the first one that isn't the report's current status,
 * since the server rejects a change to the status it already has.
 * @param currentStatus The report's current status.
 */
export const getEmptyCommunitySupportStatusFormValues = (
  currentStatus: CommunitySupportReportStatus,
): CommunitySupportStatusFormValues => ({
  status: CommunitySupportReportStatusHelpers.all.find(status => status !== currentStatus) ?? currentStatus,
  note: '',
});

/**
 * Trims a free-text field and drops it when empty so the server omits it.
 */
const optionalText = (value: string): string | undefined => {
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

/**
 * Flattens a person field's mention markup to what the user sees, `@username` for a picked account.
 */
export const getPersonPlainText = (value: string): string => replaceTriggerValues(value, ({name}) => `@${name}`).trim();

const wholeMentionRegEx = new RegExp(`^${triggerRegEx.source}$`, 'i');

/**
 * Reads a person field. A value that is exactly one picked account links to it by ID; anything else,
 * including a mention mixed in with other text, is free text.
 * @param value The field's mention markup.
 */
export const parsePersonValue = (value: string): {userID?: string; text?: string} => {
  const match = wholeMentionRegEx.exec(value.trim());
  if (match) {
    return {userID: match[4]};
  }
  return {text: optionalText(getPersonPlainText(value))};
};

/**
 * Builds the create request from the form. A picked account is sent as an ID and its free-text
 * counterpart is left out, so the report is linked to the account rather than a typed name.
 */
export const toCommunitySupportReportCreateData = (
  values: CommunitySupportReportFormValues,
): CommunitySupportReportCreateData => {
  const reporter = parsePersonValue(values.reporter);
  const subject = parsePersonValue(values.subject);
  return {
    memberName: values.memberName.trim(),
    reporterUserID: reporter.userID,
    reporterHandleText: reporter.text,
    reporterCabin: optionalText(values.reporterCabin),
    subjectUserID: subject.userID,
    subjectName: subject.text,
    reporterExperienced: values.reporterExperienced,
    reporterWitnessed: values.reporterWitnessed,
    intent: values.intent,
    mayContact: values.mayContact,
    experienceTime: values.experienceTime.trim(),
    experienceLocation: values.experienceLocation.trim(),
    experienceDescription: values.experienceDescription.trim(),
    preferredOutcome: optionalText(values.preferredOutcome),
    livedExperiences: optionalText(values.livedExperiences),
  };
};

/**
 * Builds the status change request from the form.
 */
export const toCommunitySupportStatusChangeData = (
  values: CommunitySupportStatusFormValues,
): CommunitySupportStatusChangeData => ({
  status: values.status,
  note: optionalText(values.note),
});
