import {QueryKey} from '@tanstack/react-query';

import {UserHeader} from '#src/Structs/ControllerStructs';

/**
 * Query keys for `UserHeader`.
 */
export const UserHeaderHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (header?: UserHeader): QueryKey[] => {
    let cacheKeys: QueryKey[] = [['/user/profile']];
    if (header) {
      cacheKeys.push([`/users/${header.userID}/profile`]);
      cacheKeys.push([`/users/find/${header.username}`]);
    }
    return cacheKeys;
  },

  /**
   * Profile keys for `header` (when set) plus the favorite, block and mute lists.
   */
  getRelationKeys: (header?: UserHeader): QueryKey[] => {
    const keys = [['/users/favorites'], ['/users/blocks'], ['/users/mutes']];
    if (header) {
      return UserHeaderHelpers.getCacheKeys(header).concat(keys);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `UserNotificationData`.
 */
export const UserNotificationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/notification/global']];
  },
} as const;

/**
 * Query keys for `AnnouncementData`.
 */
export const AnnouncementDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/notification/announcements']];
  },
} as const;

/**
 * Query keys for `DailyThemeData`.
 */
export const DailyThemeDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/notification/dailythemes']];
  },
} as const;

/**
 * Query keys for `EventFeedbackData`.
 */
export const EventFeedbackDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (eventUID?: string, eventID?: string): QueryKey[] => {
    const keys: QueryKey[] = [['/feedback/eventlist']];
    if (eventUID) {
      keys.push([`/feedback/uid/${encodeURIComponent(eventUID)}`]);
    }
    if (eventID) {
      keys.push([`/feedback/id/${eventID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `EventFeedbackSelectionData`.
 */
export const EventFeedbackSelectionDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/feedback/eventlist']];
  },
} as const;

/**
 * Query keys for `EventFeedbackReport`.
 */
export const EventFeedbackReportHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (feedbackID?: string): QueryKey[] => {
    const keys: QueryKey[] = [['/admin/feedback/reports']];
    if (feedbackID) {
      keys.push([`/admin/feedback/report/${feedbackID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `EventFeedbackStats`.
 */
export const EventFeedbackStatsHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/feedback/stats']];
  },
} as const;

/**
 * Query keys for `KaraokeSongData`.
 */
export const KaraokeSongDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (songID?: string): QueryKey[] => {
    const keys: QueryKey[] = [['/karaoke'], ['/karaoke/latest']];
    if (songID) {
      keys.push([`/karaoke/${songID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `RegistrationCodeUserData`.
 */
export const RegistrationCodeUserDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (userID?: string): QueryKey[] => {
    if (userID) {
      return [[`/admin/regcodes/findbyuser/${userID}`]];
    }
    return [['/admin/regcodes/findbyuser']];
  },
} as const;

/**
 * Query keys for `TimeZoneChangeData`.
 */
export const TimeZoneChangeDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/timezonechanges']];
  },
} as const;

/**
 * Query keys for `BoardgameData`.
 */
export const BoardgameDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (boardgameID?: string): QueryKey[] => {
    let queryKeys: QueryKey[] = [['/boardgames']];
    if (boardgameID) {
      queryKeys.push([`/boardgames/${boardgameID}`]);
      queryKeys.push([`/boardgames/expansions/${boardgameID}`]);
    }
    return queryKeys;
  },
} as const;

/**
 * Query keys for `HuntListData`.
 */
export const HuntListDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/hunts']];
  },
} as const;

/**
 * Query keys for `HuntData`.
 */
export const HuntDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (huntID?: string): QueryKey[] => {
    const keys = HuntListDataHelpers.getCacheKeys();
    if (huntID) {
      keys.push([`/hunts/${huntID}`]);
      keys.push([`/hunts/${huntID}/admin`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `ReportModerationData`.
 */
export const ReportModerationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    const keys: QueryKey[] = [['/mod/reports']];
    return keys.concat(UserNotificationDataHelpers.getCacheKeys());
  },
} as const;

/**
 * Query keys for `ForumPostModerationData`.
 */
export const ForumPostModerationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (postID?: string, forumID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys();
    if (postID) {
      keys.push([`/mod/forumpost/${postID}`]);
      keys.push([`/forum/post/${postID}`]);
      keys.push([`/forum/post/${postID}/forum`]);
    }
    if (forumID) {
      keys.push([`/forum/${forumID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `ForumModerationData`.
 */
export const ForumModerationDataHelpers = {
  /**
   * Query keys to invalidate after a forum-thread moderation mutation.
   * Includes the category index and, when `categoryID` is set, the
   * per-category thread list used by ForumCategoryScreen.
   */
  getCacheKeys: (forumID?: string, categoryID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys().concat([['/forum/categories']]);
    if (forumID) {
      keys.push([`/mod/forum/${forumID}`]);
      keys.push([`/forum/${forumID}`]);
    }
    if (categoryID) {
      keys.push([`/forum/categories/${categoryID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `FezModerationData`.
 */
export const FezModerationDataHelpers = {
  /**
   * Query keys to invalidate after a fez moderation mutation.
   * Includes the four fez list endpoints used by LFG, seamail, and
   * private-event screens, matching `useFezCacheReducer` prefixes.
   */
  getCacheKeys: (fezID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys().concat([
      ['/fez/joined'],
      ['/fez/owner'],
      ['/fez/open'],
      ['/fez/former'],
    ]);
    if (fezID) {
      keys.push([`/mod/fez/${fezID}`]);
      keys.push([`/fez/${fezID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `FezPostModerationData`.
 */
export const FezPostModerationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (postID?: string, fezID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys();
    if (postID) {
      keys.push([`/mod/fezpost/${postID}`]);
    }
    if (fezID) {
      keys.push([`/fez/${fezID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `ProfileModerationData`.
 */
export const ProfileModerationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (userID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys();
    if (userID) {
      keys.push([`/mod/profile/${userID}`]);
      keys.push([`/users/${userID}/profile`]);
    }
    return keys.concat(UserHeaderHelpers.getCacheKeys());
  },
} as const;

/**
 * Query keys for `UserModerationData`.
 */
export const UserModerationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (userID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys();
    if (userID) {
      keys.push(UserModerationDataHelpers.getDetailCacheKey(userID));
    }
    return keys.concat(UserHeaderHelpers.getCacheKeys());
  },

  /** Cache key of one user's `GET /mod/user/:id`. */
  getDetailCacheKey: (userID: string): QueryKey => [`/mod/user/${userID}`],
} as const;

/**
 * Query keys for `PhotostreamModerationData`.
 */
export const PhotostreamModerationDataHelpers = {
  /**
   * The `/photostream` list caches are deliberately absent: they are patched in place by
   * `usePhotostreamCacheReducer` rather than invalidated (#622). Only the moderation-side
   * caches belong here.
   */
  getCacheKeys: (photoID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys();
    if (photoID) {
      keys.push([`/mod/photostream/${photoID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `PersonalEventModerationData`.
 */
export const PersonalEventModerationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (eventID?: string): QueryKey[] => {
    const keys = ReportModerationDataHelpers.getCacheKeys();
    if (eventID) {
      keys.push([`/mod/privateevent/${eventID}`]);
      keys.push([`/fez/${eventID}`]);
    }
    return keys;
  },
} as const;

/**
 * Query keys for `MicroKaraokeCompletedSong`.
 */
export const MicroKaraokeCompletedSongHelpers = {
  /**
   * Query keys to invalidate after moderating a Micro Karaoke song.
   */
  getModerationCacheKeys: (songID?: number): QueryKey[] => {
    const keys: QueryKey[] = [['/mod/microkaraoke/songlist']];
    if (songID !== undefined) {
      keys.push([`/mod/microkaraoke/song/${songID}`]);
      keys.push([`/mod/microkaraoke/snippets/${songID}`]);
    }
    return keys.concat(ReportModerationDataHelpers.getCacheKeys());
  },
} as const;

/**
 * Query keys for `ModeratorActionLogResponseData`.
 */
export const ModeratorActionLogResponseDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/mod/moderationlog']];
  },
} as const;
