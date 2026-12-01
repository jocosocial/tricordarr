import {CommunitySupportReportIntent, CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {FezType} from '#src/Enums/FezType';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {ShipCode} from '#src/Enums/ShipCode';
import {ServerUrlChoice} from '#src/Libraries/Network/ServerChoices';
import {EventData, ImageUploadData, UserHeader} from '#src/Structs/ControllerStructs';

export interface SettingFormValues {
  settingValue: string;
}

export interface LoginFormValues {
  username: string;
  password: string;
}

export interface UsernameLookupFormValues {
  registrationCode: string;
  recoveryKey: string;
}

export interface UserRegistrationFormValues {
  username: string;
  password: string;
  passwordVerify: string;
  verification: string;
}

export interface UserCreateFormValues extends UserRegistrationFormValues {
  /** Consent record checkbox, sent to the server as `agreeToTerms`. */
  agreedToConduct: boolean;
}

export interface UserProfileFormValues {
  displayName: string;
  realName: string;
  preferredPronoun: string;
  homeLocation: string;
  roomNumber: string;
  email: string;
  message: string;
  about: string;
  dinnerTeam: string;
  discordUsername: string;
}

export interface UserNoteFormValues {
  note: string;
}

export interface KeywordFormValues {
  keyword: string;
}

export interface ChangePasswordFormValues {
  currentPassword: string;
  newPassword: string;
  newPasswordVerify: string;
}

export interface ChangeUsernameFormValues {
  username: string;
}

export interface FezFormValues {
  title: string;
  /// Only settable for private events; every other type has a fixed visibility.
  visibility: FezVisibility;
  // The site UI requires location, but the API does not.
  location?: string;
  fezType: FezType;
  startDate: Date;
  duration: string;
  minCapacity: string;
  maxCapacity: string;
  info: string;
  startTime: {
    hours: number;
    minutes: number;
  };
  // Only used for private events
  initialUsers: UserHeader[];
}

export interface SeamailFormValues {
  fezType: FezType;
  info: string;
  initialUsers: UserHeader[];
  maxCapacity: number;
  minCapacity: number;
  title: string;
  createdByTwitarrTeam: boolean;
  createdByModerator: boolean;
  createdByCommunitySupport: boolean;
}

export interface ForumThreadValues {
  title: string;
  postAsModerator?: boolean;
  postAsTwitarrTeam?: boolean;
  postAsCommunitySupport?: boolean;
}

export interface CruiseSettingsFormValues {
  startDate: Date;
  cruiseLength: string;
  portTimeZoneID: string;
  schedBaseUrl: string;
  shipCode: ShipCode;
}

export interface TimeSettingsFormValues {
  manualTimeOffset: string;
}

export interface PreRegistrationSettingsFormValues {
  preRegistrationServerUrl: string;
}

export interface QuerySettingsFormValues {
  defaultPageSize: number;
  cacheTimeDays: number;
  retry: number;
  staleTimeMinutes: number;
  disruptionThreshold: number;
  imageStaleTimeDays: number;
  mutationTimeoutSeconds: number;
}

export interface NotificationPollingSettingsFormValues {
  notificationPollIntervalMinutes: number;
  enableNotificationPolling: boolean;
}

export interface PhotostreamCreateFormValues {
  eventData?: EventData;
  locationName?: string;
  image?: string;
  /** ISO8601 time the image was taken. */
  capturedAt?: string;
  savePhoto?: boolean;
}

export interface ServerUrlFormValues {
  serverChoice: ServerUrlChoice;
  serverUrl: string;
}

export interface StartTime {
  hours: number;
  minutes: number;
}

export interface SchedImportFormValues {
  username: string;
  schedUrl: string;
}

export interface BackgroundConnectionSettingsFormValues {
  wifiNetworkNames: string[];
}

export interface AdminAnnouncementFormValues {
  text: string;
  displayUntilDate: Date;
  displayUntilTime: StartTime;
  postAsUser: string;
}

export interface AdminDailyThemeFormValues {
  title: string;
  info: string;
  cruiseDay: string;
  image: ImageUploadData;
}

export interface AdminHuntFormValues {
  title: string;
  description: string;
  puzzlesJson: string;
}

export interface AdminHuntPuzzleFormValues {
  title: string;
  body: string;
  answer: string;
  unlockTimeDate?: Date;
  unlockTimeTime: StartTime;
  clearUnlockTime: boolean;
  hintsJson: string;
}

export interface AdminScheduleApplyFormValues {
  addForumPosts: boolean;
  processDeletes: boolean;
}

export interface HuntPuzzleCallInFormValues {
  puzzleAnswer: string;
}

export interface QuartermasterFormValues {
  category: QuartermasterCategory;
  itemName: string;
  itemDescription: string;
  /** Empty string means no location. */
  location: string;
  hideOwnerName: boolean;
  /** `{filename}` keeps an existing photo, `{image}` is a new one, `{}` is none. */
  image: ImageUploadData;
}

export interface CommunitySupportReportFormValues {
  memberName: string;
  reporterName: string;
  /** The reporter's account, when picked from the user search. Wins over `reporterHandleText`. */
  reporterUser?: UserHeader;
  /** Free-text handle for a reporter whose account wasn't picked. */
  reporterHandleText: string;
  reporterCabin: string;
  /** The person the report is about, when picked from the user search. Wins over `subjectName`. */
  subjectUser?: UserHeader;
  /** Free-text name for a subject whose account wasn't picked. */
  subjectName: string;
  reporterExperienced: boolean;
  reporterWitnessed: boolean;
  intent: CommunitySupportReportIntent;
  mayContact: boolean;
  experienceTime: string;
  experienceLocation: string;
  experienceDescription: string;
  preferredOutcome: string;
  livedExperiences: string;
}

export interface CommunitySupportStatusFormValues {
  status: CommunitySupportReportStatus;
  note: string;
}
