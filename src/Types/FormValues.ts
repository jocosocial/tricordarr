import type {SwiftarrClientApp} from '#src/Enums/AppFeatures';
import type {ClientAppPlatform} from '#src/Enums/ClientAppPlatform';
import type {CommunitySupportReportIntent, CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import type {FezType} from '#src/Enums/FezType';
import type {FezVisibility} from '#src/Enums/FezVisibility';
import type {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import type {ShipCode} from '#src/Enums/ShipCode';
import type {PostAsValue} from '#src/Libraries/Account/PostAsAccounts';
import type {ServerUrlChoice} from '#src/Libraries/Network/ServerChoices';
import type {HuntPuzzleCreateData} from '#src/Structs/AdminControllerStructs';
import type {EventData, ImageUploadData, UserHeader} from '#src/Structs/ControllerStructs';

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

export interface AltAccountCreateFormValues {
  username: string;
  password: string;
  passwordVerify: string;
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
  /** The admin's sched.com API key. Kept in secure storage on this device, never in the server profile. */
  schedApiKey: string;
  shipCode: ShipCode;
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
  postAsUser: PostAsValue;
}

export interface AdminDailyThemeFormValues {
  title: string;
  info: string;
  cruiseDay: string;
  image: ImageUploadData;
}

export interface AdminClientAppFormValues {
  name: string;
  developer: string;
  sortName: string;
  description: string;
  image: ImageUploadData;
  /** One URL per platform. An empty string means the app is not available there. */
  links: Record<ClientAppPlatform, string>;
  swiftarrClient?: SwiftarrClientApp;
}

export interface AdminLocationFormValues {
  name: string;
  address: string;
  isHidden: boolean;
}

export interface AdminLocationSchedApplyFormValues {
  skipNew: boolean;
  skipDiff: boolean;
  skipDelete: boolean;
}

export interface AdminDailyThemeScheduleOffsetFormValues {
  cruiseDayOffset: string;
}

export interface AdminDailyThemeScheduleApplyFormValues {
  skipNew: boolean;
  skipDiff: boolean;
  skipDelete: boolean;
}

export interface AdminHuntFormValues {
  title: string;
  description: string;
  puzzlesJson: string;
  /** Puzzles loaded from a file, used in place of `puzzlesJson`. */
  puzzlesFile?: {
    name: string;
    puzzles: HuntPuzzleCreateData[];
    /** The title and description this file filled in, so that removing it can take them out again. */
    filledTitle?: string;
    filledDescription?: string;
  };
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

export interface AdminPerformerBulkApplyFormValues {
  linkEvents: boolean;
  processUpdates: boolean;
  processDeletes: boolean;
}

export interface PerformerFormValues {
  name: string;
  pronouns: string;
  organization: string;
  title: string;
  bio: string;
  /** `{filename}` keeps an existing photo, `{image}` is a new one, `{}` is none. */
  photo: ImageUploadData;
  website: string;
  facebookURL: string;
  xURL: string;
  instagramURL: string;
  youtubeURL: string;
  /** Comma-separated four-digit years. */
  yearsAttended: string;
  /** Comma-separated names. */
  alternativeNames: string;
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
  /**
   * The reporter, as the mention input's markup: one picked account, or free text for someone without one.
   * See `parsePersonValue`.
   */
  reporter: string;
  reporterCabin: string;
  /** The person the report is about, in the same form as `reporter`. */
  subject: string;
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

export interface AdminDailyReportCreateFormValues {
  title: string;
  /** False takes the server's default period (the 24 hours ending at the daily cutoff). */
  customPeriod: boolean;
  startDate: Date;
  startTime: {hours: number; minutes: number};
  endDate: Date;
  endTime: {hours: number; minutes: number};
}

export interface AdminDailyReportDetailsFormValues {
  title: string;
  startDate: Date;
  startTime: {hours: number; minutes: number};
  endDate: Date;
  endTime: {hours: number; minutes: number};
}

export interface AdminDailyReportSectionFormValues {
  text: string;
}
