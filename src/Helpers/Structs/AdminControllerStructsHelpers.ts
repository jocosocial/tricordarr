import {QueryKey} from '@tanstack/react-query';

import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {ServerRollupCountType} from '#src/Structs/AdminControllerStructs';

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
 * Labels and the ordered list of server rollup count types.
 */
export const ServerRollupCountTypeHelpers = {
  /**
   * User-readable name for each rollup row, matching Swiftarr SiteAdminController.
   */
  getLabel: (countType: ServerRollupCountType): string => {
    switch (countType) {
      case ServerRollupCountType.user:
        return 'Users';
      case ServerRollupCountType.profileEdit:
        return 'Profile Edits';
      case ServerRollupCountType.userNote:
        return 'User Notes';
      case ServerRollupCountType.alertword:
        return 'Alert Words';
      case ServerRollupCountType.muteword:
        return 'Mute Words';
      case ServerRollupCountType.photoStream:
        return 'Photo Stream Photos';
      case ServerRollupCountType.lfg:
        return 'LFGs';
      case ServerRollupCountType.lfgParticipant:
        return 'LFG Participants';
      case ServerRollupCountType.lfgPost:
        return 'LFG Posts';
      case ServerRollupCountType.seamail:
        return 'Seamails';
      case ServerRollupCountType.seamailPost:
        return 'Seamail Posts';
      case ServerRollupCountType.privateEvent:
        return 'Private Events';
      case ServerRollupCountType.personalEvent:
        return 'Personal Events';
      case ServerRollupCountType.forum:
        return 'Forum Threads';
      case ServerRollupCountType.forumPost:
        return 'Forum Posts';
      case ServerRollupCountType.forumPostEdit:
        return 'Forum Post Edits';
      case ServerRollupCountType.forumPostLike:
        return 'Forum Post Likes';
      case ServerRollupCountType.karaokePlayedSong:
        return 'Karaoke Played Songs';
      case ServerRollupCountType.microKaraokeSnippet:
        return 'Micro Karaoke Snippets';
      case ServerRollupCountType.userFavorite:
        return 'User Favorites';
      case ServerRollupCountType.eventFavorite:
        return 'Event Favorites';
      case ServerRollupCountType.forumFavorite:
        return 'Forum Favorites';
      case ServerRollupCountType.forumPostFavorite:
        return 'Forum Post Favorites';
      case ServerRollupCountType.boardgameFavorite:
        return 'Boardgame Favorites';
      case ServerRollupCountType.karaokeFavorite:
        return 'Karaoke Song Favorites';
      case ServerRollupCountType.report:
        return 'Moderation Reports';
      case ServerRollupCountType.moderationAction:
        return 'Moderation Actions';
      case ServerRollupCountType.quartermasterItem:
        return 'Quartermastarr Items';
      case ServerRollupCountType.quartermasterItemEdit:
        return 'Quartermastarr Item Edits';
    }
  },

  /**
   * Every count type, in enum order.
   */
  all: Object.values(ServerRollupCountType).filter(
    (value): value is ServerRollupCountType => typeof value === 'number',
  ),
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
