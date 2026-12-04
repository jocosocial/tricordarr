import type {QueryKey} from '@tanstack/react-query';

import {UserAccessLevel} from '#src/Enums/UserAccessLevel';

/**
 * Query keys for `BulkUserUpdateVerificationData`.
 */
export const BulkUserUpdateVerificationDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/bulkuserfile/verify']];
  },
} as const;

/**
 * Query keys for `EventUpdateDifferenceData`.
 */
export const EventUpdateDifferenceDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/schedule/verify']];
  },
} as const;

/**
 * Query keys for `PerformerUpdateDifferenceData`.
 */
export const PerformerUpdateDifferenceDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/performer/bulk/verify']];
  },
} as const;

/**
 * Query keys for `EventUpdateLogData`.
 */
export const EventUpdateLogDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (logID?: number): QueryKey[] => {
    if (logID !== undefined) {
      return [[`/admin/schedule/viewlog/${logID}`]];
    }
    return [['/admin/schedule/viewlog']];
  },
} as const;

/**
 * Query keys for `RegistrationCodeStatsData`.
 */
export const RegistrationCodeStatsDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/regcodes/stats']];
  },
} as const;

/**
 * Query keys for `ServerRollupData`.
 */
export const ServerRollupDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/rollup']];
  },
} as const;

/**
 * Query keys for `SettingsAdminData`.
 */
export const SettingsAdminDataHelpers = {
  /**
   * Query keys to invalidate when this data changes.
   */
  getCacheKeys: (): QueryKey[] => {
    return [['/admin/serversettings']];
  },
} as const;

/**
 * Cache keys for admin access-level user lists (`UserHeader[]`).
 * These endpoints do not have a dedicated Swiftarr DTO.
 */
export const AdminAccessLevelListDataHelpers = {
  /** The levels THO manages as lists, each served by its own endpoint. */
  listedLevels: [UserAccessLevel.moderator, UserAccessLevel.twitarrteam, UserAccessLevel.tho] as const,

  /**
   * Cache key of the list holding users at `level`. Every other level has no list.
   */
  getCacheKeyForLevel: (level: UserAccessLevel): QueryKey | undefined => {
    switch (level) {
      case UserAccessLevel.moderator:
        return ['/admin/moderators'];
      case UserAccessLevel.twitarrteam:
        return ['/admin/twitarrteam'];
      case UserAccessLevel.tho:
        return ['/admin/tho'];
      default:
        return undefined;
    }
  },

  /**
   * Query keys for every list in `listedLevels`.
   */
  getCacheKeys: (): QueryKey[] => {
    return AdminAccessLevelListDataHelpers.listedLevels.map(
      level => AdminAccessLevelListDataHelpers.getCacheKeyForLevel(level) as QueryKey,
    );
  },
} as const;

/**
 * Cache keys for users-with-role lists: THO's `GET /admin/userroles/:role` and the Shutternaut
 * Manager's `GET /users/userrole/:role`. Both are returned so a change made from either screen
 * refreshes the other.
 */
export const AdminUserRoleListDataHelpers = {
  /**
   * Query keys for both users-with-role lists for `role`.
   */
  getCacheKeys: (role: string): QueryKey[] => {
    return [[`/admin/userroles/${role}`], [`/users/userrole/${role}`]];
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
