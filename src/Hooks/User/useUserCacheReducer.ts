import {useQueryClient} from '@tanstack/react-query';
import {useCallback} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import type {UserRoleType} from '#src/Enums/UserRoleType';
import type {InvalidateOptions} from '#src/Libraries/BulkAction';
import {cancelQueriesWithData} from '#src/Libraries/CacheReduction';
import {
  insertSortedByUsername,
  removeByUserID,
  withAccessLevel,
  withAccessLevelMembership,
  withRole,
} from '#src/Libraries/Users/UserAccessCacheReduction';
import {
  withFavorite,
  withHeaderPatch,
  withKeywords,
  withNote,
  withoutAlertword,
  withProfile,
  withUsername,
} from '#src/Libraries/Users/UserCacheReduction';
import {
  ADMIN_LISTED_ACCESS_LEVELS,
  getAdminAccessLevelListEndpoint,
  getUserRoleListCacheKeys,
} from '#src/Queries/Admin/AdminCacheKeys';
import {getNotificationCacheKeys, NOTIFICATION_GLOBAL_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {getUserModerationEndpoint} from '#src/Queries/Moderation/ModerationCacheKeys';
import {
  getRelationListQueryKey,
  getUserCacheKeys,
  getUserHeaderEndpoint,
  getUserKeywordEndpoint,
  getUserProfileEndpoint,
  USER_PROFILE_ENDPOINT,
  USER_WHOAMI_ENDPOINT,
} from '#src/Queries/User/UserCacheKeys';
import type {UserRelationMode} from '#src/Queries/Users/UserRelationConstants';
import type {
  CurrentUserData,
  KeywordData,
  ProfilePublicData,
  UserHeader,
  UserModerationData,
  UserNotificationData,
} from '#src/Structs/ControllerStructs';
import type {KeywordAction, KeywordType} from '#src/Types';

/**
 * Hook that exposes discrete actions for updating React Query caches for user
 * relation lists (favorites, mutes, blocks), cached profiles, role membership and access levels.
 * Each action uses setQueriesData and returns new arrays so React Query detects
 * changes. Lists are kept sorted alphabetically by username to match the API.
 *
 * The user mutation hooks call these; components do not. Profile writes patch the profile caches
 * (`/user/profile`, `/users/:id/profile`) and whoami only: headers embedded in posts, chats and the
 * `/users/find/:name` lookup are not touched and heal on their next refetch.
 */
export const useUserCacheReducer = () => {
  const queryClient = useQueryClient();
  const {queryKeyExtraData} = useSwiftarrQueryClient();

  /**
   * Seed the `/users/{userID}` header cache from a header the caller already has, so a screen that takes only a
   * `userID` route param renders at once. Keeps an existing entry, and marks the cache stale so the screen
   * still refetches normally.
   */
  const primeHeader = useCallback(
    (header: UserHeader) => {
      queryClient.setQueryData<UserHeader>(
        [getUserHeaderEndpoint(header.userID), undefined, ...queryKeyExtraData],
        oldData => oldData ?? header,
        {updatedAt: 0},
      );
    },
    [queryClient, queryKeyExtraData],
  );

  /** Seed several headers at once with `primeHeader`, for a screen prefilled with the users. */
  const primeHeaders = useCallback((headers: UserHeader[]) => headers.forEach(primeHeader), [primeHeader]);

  /** Insert `header` into one relation list, at its username-sorted position. */
  const addRelation = useCallback(
    (mode: UserRelationMode, header: UserHeader) => {
      queryClient.setQueriesData<UserHeader[]>({queryKey: getRelationListQueryKey(mode)}, oldData =>
        insertSortedByUsername(oldData, header),
      );
    },
    [queryClient],
  );

  /** Remove `header` from one relation list. */
  const removeRelation = useCallback(
    (mode: UserRelationMode, header: UserHeader) => {
      queryClient.setQueriesData<UserHeader[]>({queryKey: getRelationListQueryKey(mode)}, oldData =>
        removeByUserID(oldData, header.userID),
      );
    },
    [queryClient],
  );

  /**
   * Set the viewer's favorite state of a user: the favorites list and the `isFavorite` flag of that
   * user's cached profile. Used optimistically, so it cancels refetches that would overwrite it.
   */
  const updateFavorite = useCallback(
    (header: UserHeader, isFavorite: boolean) => {
      cancelQueriesWithData(queryClient, getRelationListQueryKey('favorite'));
      cancelQueriesWithData(queryClient, [getUserProfileEndpoint(header.userID)]);
      if (isFavorite) {
        addRelation('favorite', header);
      } else {
        removeRelation('favorite', header);
      }
      queryClient.setQueriesData<ProfilePublicData>({queryKey: [getUserProfileEndpoint(header.userID)]}, oldData =>
        withFavorite(oldData, {userID: header.userID}, isFavorite),
      );
    },
    [queryClient, addRelation, removeRelation],
  );

  /**
   * Write an edited profile (a profile edit's response) to the profile caches of that user. The
   * viewer's note and favorite flag are kept, see `withProfile`.
   */
  const updateProfile = useCallback(
    (profile: ProfilePublicData) => {
      const params = {userID: profile.header.userID};
      for (const endpoint of [USER_PROFILE_ENDPOINT, getUserProfileEndpoint(params.userID)]) {
        queryClient.setQueriesData<ProfilePublicData>({queryKey: [endpoint]}, oldData =>
          withProfile(oldData, params, profile),
        );
      }
    },
    [queryClient],
  );

  /**
   * Set (or with `undefined`, clear) the viewer's private note about a user, on that user's profile.
   * The current user's own profile carries no note, so `/user/profile` is not touched.
   */
  const updateNote = useCallback(
    (userID: string, note: string | undefined) => {
      queryClient.setQueriesData<ProfilePublicData>({queryKey: [getUserProfileEndpoint(userID)]}, oldData =>
        withNote(oldData, {userID}, note),
      );
    },
    [queryClient],
  );

  /**
   * Patch fields of a user's header (for example `userImage`) on that user's cached profiles.
   */
  const updateHeader = useCallback(
    (userID: string, patch: Partial<UserHeader>) => {
      for (const endpoint of [USER_PROFILE_ENDPOINT, getUserProfileEndpoint(userID)]) {
        queryClient.setQueriesData<ProfilePublicData>({queryKey: [endpoint]}, oldData =>
          withHeaderPatch(oldData, {userID}, patch),
        );
      }
    },
    [queryClient],
  );

  /**
   * Record an alert or mute keyword add or remove: write the list Swiftarr returned to that keyword
   * type's query. Removing an alert word also drops its entry from the notification aggregate's hit
   * counts. Adding one invalidates the aggregate, because the hit counts of a new word come from the
   * server (rule 7.1, server-derived aggregates).
   *
   * @param keywords The full keyword list from the add or remove response.
   */
  const updateKeywords = useCallback(
    (keywordType: KeywordType, action: KeywordAction, keyword: string, keywords: KeywordData) => {
      queryClient.setQueriesData<KeywordData>({queryKey: [getUserKeywordEndpoint(keywordType)]}, oldData =>
        withKeywords(oldData, keywords),
      );
      if (keywordType !== 'alertwords') {
        return;
      }
      if (action === 'remove') {
        queryClient.setQueriesData<UserNotificationData>({queryKey: [NOTIFICATION_GLOBAL_ENDPOINT]}, oldData =>
          withoutAlertword(oldData, keyword.toLowerCase()),
        );
        return;
      }
      for (const queryKey of getNotificationCacheKeys()) {
        void queryClient.invalidateQueries({queryKey});
      }
    },
    [queryClient],
  );

  /**
   * Invalidate a user's profile caches and relation lists. Rollback and desync only: call it after
   * undoing an optimistic write, never on a success path.
   *
   * @param modes The relation lists to refetch. Defaults to all three.
   */
  const invalidateUser = useCallback(
    (header: UserHeader, modes?: UserRelationMode[], options?: InvalidateOptions) =>
      Promise.all(
        getUserCacheKeys({header, modes}).map(queryKey => queryClient.invalidateQueries({queryKey, ...options})),
      ),
    [queryClient],
  );

  /**
   * Apply an edit to the whoami cache only when `userID` is the current user, so a change made to
   * your own account reaches RoleProvider and the session's access level.
   */
  const updateSelf = useCallback(
    (userID: string, updater: (data: CurrentUserData) => CurrentUserData) => {
      queryClient.setQueriesData<CurrentUserData>({queryKey: [USER_WHOAMI_ENDPOINT]}, oldData =>
        oldData && oldData.userID === userID ? updater(oldData) : oldData,
      );
    },
    [queryClient],
  );

  /**
   * Record a user's new username on their cached profiles, and on whoami if it was the current user.
   */
  const updateUsername = useCallback(
    (userID: string, username: string) => {
      updateHeader(userID, {username});
      updateSelf(userID, data => withUsername(data, username));
    },
    [updateHeader, updateSelf],
  );

  /**
   * Record that a user was given or lost a role: the role's member lists, and your own roles if it was you.
   */
  const setRole = useCallback(
    (role: UserRoleType, header: UserHeader, granted: boolean) => {
      for (const queryKey of getUserRoleListCacheKeys(role)) {
        queryClient.setQueriesData<UserHeader[]>({queryKey}, oldData => {
          if (!oldData) {
            return oldData;
          }
          return granted ? insertSortedByUsername(oldData, header) : removeByUserID(oldData, header.userID);
        });
      }
      updateSelf(header.userID, data => withRole(data, role, granted));
    },
    [queryClient, updateSelf],
  );

  const grantRole = useCallback((role: UserRoleType, header: UserHeader) => setRole(role, header, true), [setRole]);
  const revokeRole = useCallback((role: UserRoleType, header: UserHeader) => setRole(role, header, false), [setRole]);

  /**
   * Record a user's new access level: THO's per-level lists, the moderation view of the user, and
   * your own access level if it was you.
   */
  const setAccessLevel = useCallback(
    (header: UserHeader, accessLevel: UserAccessLevel) => {
      for (const listLevel of ADMIN_LISTED_ACCESS_LEVELS) {
        const endpoint = getAdminAccessLevelListEndpoint(listLevel);
        if (!endpoint) {
          continue;
        }
        queryClient.setQueriesData<UserHeader[]>({queryKey: [endpoint]}, oldData =>
          withAccessLevelMembership(oldData, header, listLevel === accessLevel),
        );
      }
      queryClient.setQueriesData<UserModerationData>({queryKey: [getUserModerationEndpoint(header.userID)]}, oldData =>
        oldData ? withAccessLevel(oldData, accessLevel) : oldData,
      );
      updateSelf(header.userID, data => withAccessLevel(data, accessLevel));
    },
    [queryClient, updateSelf],
  );

  return {
    primeHeader,
    primeHeaders,
    addRelation,
    removeRelation,
    updateFavorite,
    updateProfile,
    updateNote,
    updateHeader,
    updateUsername,
    updateKeywords,
    invalidateUser,
    grantRole,
    revokeRole,
    setAccessLevel,
  };
};
