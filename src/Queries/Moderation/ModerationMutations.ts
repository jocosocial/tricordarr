import type {QueryKey} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import type {ReportContentType} from '#src/Enums/ReportContentType';
import type {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {usePhotostreamCacheReducer} from '#src/Hooks/Photostream/usePhotostreamCacheReducer';
import {useQuartermasterCacheReducer} from '#src/Hooks/Quartermaster/useQuartermasterCacheReducer';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import type {ModeratedContentData} from '#src/Libraries/Moderation/ModerationStateContext';
import {getUserModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import type {ReportData, UserHeader} from '#src/Structs/ControllerStructs';

interface ModReportMutationProps {
  contentType: ReportContentType;
  contentID: string | number;
  reportData: ReportData;
}

export const useReportMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();

  const queryHandler = async ({contentType, contentID, reportData}: ModReportMutationProps) => {
    return await apiPost<void, ReportData>(`/${contentType}/${contentID}/report`, reportData);
  };

  return useTokenAuthMutation(queryHandler);
};

/**
 * URL path segment for content types that support `setstate`.
 */
export type ModerationSetStatePath = 'twarrt' | 'forumpost' | 'forum' | 'fez' | 'fezpost' | 'profile' | 'quartermaster';

interface SetModerationStateProps {
  path: ModerationSetStatePath;
  contentID: string;
  state: ContentModerationStatus;
  /** The moderation payload of the content, whose real (unmasked) fields the public caches are patched from. */
  content: ModeratedContentData;
  /** The `/mod/*` views this action changes, refetched on success along with the action log. */
  moderationKeys: QueryKey[];
}

/**
 * Sets ContentModerationStatus on reportable content, then patches the public caches that show it:
 * the thread, fez and post lists and detail with the quarantine placeholder or the restored content.
 * A profile needs no patch, since moderators always see the real profile. The `/mod/*` views in
 * `moderationKeys` are refetched.
 * POST /api/v3/mod/:path/:id/setstate/:state
 */
export const useSetModerationStateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateThreadVisibility, updatePostVisibility: updateForumPostVisibility} = useForumCacheReducer();
  const {updateFezVisibility, updatePostVisibility: updateFezPostVisibility} = useFezCacheReducer();
  const {updateItemVisibility} = useQuartermasterCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({path, contentID, state}: SetModerationStateProps) => {
    const apiState = ContentModerationStatusHelpers.getApiParameter(state);
    return await apiPost(`/mod/${path}/${contentID}/setstate/${apiState}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {content, state, moderationKeys}) => {
      if ('item' in content) {
        updateItemVisibility(content.item, state);
      } else if ('forumPost' in content) {
        const {postID, forumID, text, images} = content.forumPost;
        updateForumPostVisibility(postID, forumID, state, text, images);
      } else if ('fezPost' in content) {
        const {postID, text, image} = content.fezPost;
        updateFezPostVisibility(content.fezID, postID, state, text, image);
      } else if ('fez' in content) {
        const {fezID, fezType, title, info, location} = content.fez;
        updateFezVisibility(fezID, fezType, state, title, info, location);
      } else if ('forumID' in content) {
        updateThreadVisibility(content.forumID, content.categoryID, state, content.title);
      }
      await invalidateModerationViews(moderationKeys);
    },
  });
};

interface ReportsActionProps {
  reportID: string;
  newReportCount: number;
  /** The `/mod/*` views of the reported content, refetched on success along with the reports and action log. */
  moderationKeys: QueryKey[];
}

/**
 * Marks all open reports against the same content as handled by the current moderator. Lowers the
 * open-report count in the notification data by `newReportCount`, the reports that were still new.
 * POST /api/v3/mod/reports/:id/handleall
 */
export const useHandleReportsMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {adjustOpenReportCount, invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({reportID}: ReportsActionProps) => {
    return await apiPost(`/mod/reports/${reportID}/handleall`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {newReportCount, moderationKeys}) => {
      adjustOpenReportCount(-newReportCount);
      await invalidateModerationViews(moderationKeys);
    },
  });
};

/**
 * Closes all open reports against the same content. Lowers the open-report count in the notification
 * data by `newReportCount`, the reports that were still new.
 * POST /api/v3/mod/reports/:id/closeall
 */
export const useCloseReportsMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {adjustOpenReportCount, invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({reportID}: ReportsActionProps) => {
    return await apiPost(`/mod/reports/${reportID}/closeall`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {newReportCount, moderationKeys}) => {
      adjustOpenReportCount(-newReportCount);
      await invalidateModerationViews(moderationKeys);
    },
  });
};

interface ForumSetCategoryProps {
  forumID: string;
  categoryID: string;
  fromCategoryID: string;
  /** The `/mod/*` views of the thread, refetched on success along with the action log. */
  moderationKeys: QueryKey[];
}

/**
 * Moves a forum thread into a different category, then moves its row between the cached category lists.
 * `fromCategoryID` is the category it is leaving; the server does not return it.
 * POST /api/v3/mod/forum/:forumID/setcategory/:categoryID
 */
export const useForumSetCategoryMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {moveThread} = useForumCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({forumID, categoryID}: ForumSetCategoryProps) => {
    return await apiPost(`/mod/forum/${forumID}/setcategory/${categoryID}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {forumID, categoryID, fromCategoryID, moderationKeys}) => {
      moveThread(forumID, fromCategoryID, categoryID);
      await invalidateModerationViews(moderationKeys);
    },
  });
};

/**
 * Sets a user's access level. Moderators may set quarantined or verified.
 * THO may also set banned or unverified. Applies the new level to cached lists and the moderation view.
 * POST /api/v3/mod/user/:id/setaccesslevel/:level
 */
export const useUserSetAccessLevelMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {setAccessLevel} = useUserCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({user, accessLevel}: {user: UserHeader; accessLevel: UserAccessLevel}) => {
    return await apiPost(`/mod/user/${user.userID}/setaccesslevel/${accessLevel}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, variables) => {
      setAccessLevel(variables.user, variables.accessLevel);
      // Only the action log: no moderation view shows the level.
      await invalidateModerationViews([]);
    },
  });
};

/**
 * Applies or clears a temporary quarantine. Pass 0 hours to clear. No public cache shows the end time, which
 * the server computes, so the user's moderation view and the action log are refetched (rule 7.1).
 * POST /api/v3/mod/user/:id/tempquarantine/:hours
 */
export const useUserTempQuarantineMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({userID, hours}: {userID: string; hours: number}) => {
    return await apiPost(`/mod/user/${userID}/tempquarantine/${hours}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_data, {userID}) => invalidateModerationViews(getUserModerationCacheKeys(userID)),
  });
};

/**
 * Soft-deletes a photostream photo. Moderators only; authors cannot delete their own photos.
 * onSuccess removes the photo from the stream lists (patched locally rather than invalidated, #622);
 * `postID` is the photo's public post ID, which the stream lists key on and the server does not return.
 * The photo's `/mod/photostream` view, which has to refetch for isDeleted to flip, is refetched with the
 * reports and action log.
 * POST /api/v3/mod/photostream/:id/delete
 */
export const usePhotostreamModerationDeleteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {removeImage} = usePhotostreamCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({photoID}: {photoID: string; postID: number; moderationKeys: QueryKey[]}) => {
    return await apiPost(`/mod/photostream/${photoID}/delete`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {postID, moderationKeys}) => {
      removeImage(postID);
      await invalidateModerationViews(moderationKeys);
    },
  });
};

/**
 * Deletes a Micro Karaoke snippet. Authors cannot delete their own clips. The moderator song list, snippets
 * and action log are server-generated, so `moderationKeys` are refetched (rule 7.1).
 * POST /api/v3/mod/microkaraoke/snippet/:id/delete
 */
export const useMicroKaraokeSnippetDeleteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({snippetID}: {snippetID: string; moderationKeys: QueryKey[]}) => {
    return await apiPost(`/mod/microkaraoke/snippet/${snippetID}/delete`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_data, {moderationKeys}) => invalidateModerationViews(moderationKeys),
  });
};

/**
 * Approves a completed Micro Karaoke song and notifies contributors. The moderator song list, song and
 * action log are server-generated, so `moderationKeys` are refetched (rule 7.1).
 * POST /api/v3/mod/microkaraoke/approve/:songID
 */
export const useMicroKaraokeApproveSongMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({songID}: {songID: number; moderationKeys: QueryKey[]}) => {
    return await apiPost(`/mod/microkaraoke/approve/${songID}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_data, {moderationKeys}) => invalidateModerationViews(moderationKeys),
  });
};

/**
 * Removes a participant from a private event, then drops them from the cached participant lists and
 * counts of that event. The server returns no body.
 * POST /api/v3/personalevents/:eventID/user/:userID/remove
 */
export const usePrivateEventMemberRemoveMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {removeParticipant} = useFezCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const queryHandler = async ({eventID, userID}: {eventID: string; userID: string; moderationKeys: QueryKey[]}) => {
    return await apiPost(`/personalevents/${eventID}/user/${userID}/remove`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: async (_data, {eventID, userID, moderationKeys}) => {
      removeParticipant(eventID, userID);
      await invalidateModerationViews(moderationKeys);
    },
  });
};
