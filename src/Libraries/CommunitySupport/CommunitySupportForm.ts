import {CommunitySupportReportIntent, CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {CommunitySupportReportCreateData, CommunitySupportStatusChangeData} from '#src/Structs/ControllerStructs';
import {CommunitySupportReportFormValues, CommunitySupportStatusFormValues} from '#src/Types/FormValues';

/** Swiftarr's limits on Community Support text fields. */
export const COMMUNITY_SUPPORT_MEMBER_NAME_MAX = 100;
export const COMMUNITY_SUPPORT_REPORTER_NAME_MAX = 100;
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
  reporterName: '',
  reporterUser: undefined,
  reporterHandleText: '',
  reporterCabin: '',
  subjectUser: undefined,
  subjectName: '',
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
  status: CommunitySupportReportStatus.all.find(status => status !== currentStatus) ?? currentStatus,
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
 * Builds the create request from the form. A picked account is sent as an ID and its free-text
 * counterpart is left out, so the report is linked to the account rather than a typed name.
 */
export const toCommunitySupportReportCreateData = (
  values: CommunitySupportReportFormValues,
): CommunitySupportReportCreateData => ({
  memberName: values.memberName.trim(),
  reporterName: optionalText(values.reporterName),
  reporterUserID: values.reporterUser?.userID,
  reporterHandleText: values.reporterUser ? undefined : optionalText(values.reporterHandleText),
  reporterCabin: optionalText(values.reporterCabin),
  subjectUserID: values.subjectUser?.userID,
  subjectName: values.subjectUser ? undefined : optionalText(values.subjectName),
  reporterExperienced: values.reporterExperienced,
  reporterWitnessed: values.reporterWitnessed,
  intent: values.intent,
  mayContact: values.mayContact,
  experienceTime: values.experienceTime.trim(),
  experienceLocation: values.experienceLocation.trim(),
  experienceDescription: values.experienceDescription.trim(),
  preferredOutcome: optionalText(values.preferredOutcome),
  livedExperiences: optionalText(values.livedExperiences),
});

/**
 * Builds the status change request from the form.
 */
export const toCommunitySupportStatusChangeData = (
  values: CommunitySupportStatusFormValues,
): CommunitySupportStatusChangeData => ({
  status: values.status,
  note: optionalText(values.note),
});
