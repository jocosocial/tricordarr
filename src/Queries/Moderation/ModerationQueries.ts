import {z} from 'zod';

import {
  getFezModerationEndpoint,
  getFezPostModerationEndpoint,
  getForumModerationEndpoint,
  getForumPostModerationEndpoint,
  getMicroKaraokeSnippetsModerationEndpoint,
  getMicroKaraokeSongModerationEndpoint,
  getPhotostreamModerationEndpoint,
  getPrivateEventModerationEndpoint,
  getUserModerationEndpoint,
  getUserProfileModerationEndpoint,
  MODERATION_LOG_ENDPOINT,
  MODERATION_MICRO_KARAOKE_SONG_LIST_ENDPOINT,
  MODERATION_REPORTS_ENDPOINT,
} from '#src/Queries/Moderation/ModerationCacheKeys';
import {getQuartermasterModerationEndpoint} from '#src/Queries/Quartermaster/QuartermasterCacheKeys';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type FezModerationData,
  FezModerationDataSchema,
  type FezPostModerationData,
  FezPostModerationDataSchema,
  type ForumModerationData,
  ForumModerationDataSchema,
  type ForumPostModerationData,
  ForumPostModerationDataSchema,
  type MicroKaraokeCompletedSong,
  MicroKaraokeCompletedSongSchema,
  type MicroKaraokeSnippetModeration,
  MicroKaraokeSnippetModerationSchema,
  type ModeratorActionLogResponseData,
  ModeratorActionLogResponseDataSchema,
  type PersonalEventModerationData,
  PersonalEventModerationDataSchema,
  type PhotostreamModerationData,
  PhotostreamModerationDataSchema,
  type ProfileModerationData,
  ProfileModerationDataSchema,
  type QuartermasterModerationData,
  QuartermasterModerationDataSchema,
  type ReportModerationData,
  ReportModerationDataSchema,
  type UserModerationData,
  UserModerationDataSchema,
} from '#src/Structs/ControllerStructs';

/**
 * All user reports. The client groups them by reported content.
 */
export const useModerationReportsQuery = () => {
  return useTokenAuthQuery<ReportModerationData[]>(MODERATION_REPORTS_ENDPOINT, {
    schema: z.array(ReportModerationDataSchema),
  });
};

/**
 * Paginated log of moderator actions.
 */
export const useModerationLogQuery = () => {
  return useTokenAuthPaginationQuery<ModeratorActionLogResponseData>(MODERATION_LOG_ENDPOINT, {
    schema: ModeratorActionLogResponseDataSchema,
  });
};

/**
 * Moderation payload for a forum post, including edits and reports. Works if deleted.
 */
export const useForumPostModerationQuery = (postID: string) => {
  return useTokenAuthQuery<ForumPostModerationData>(getForumPostModerationEndpoint(postID), {
    schema: ForumPostModerationDataSchema,
  });
};

/**
 * Moderation payload for a forum thread, including title edits and reports. Works if deleted.
 */
export const useForumModerationQuery = (forumID: string) => {
  return useTokenAuthQuery<ForumModerationData>(getForumModerationEndpoint(forumID), {
    schema: ForumModerationDataSchema,
  });
};

/**
 * Moderation payload for a fez (LFG or seamail). Works if deleted.
 */
export const useFezModerationQuery = (fezID: string) => {
  return useTokenAuthQuery<FezModerationData>(getFezModerationEndpoint(fezID), {schema: FezModerationDataSchema});
};

/**
 * Moderation payload for a fez post. Fez posts have no edit log. Works if deleted.
 */
export const useFezPostModerationQuery = (postID: string) => {
  return useTokenAuthQuery<FezPostModerationData>(getFezPostModerationEndpoint(postID), {
    schema: FezPostModerationDataSchema,
  });
};

/**
 * Moderation payload for a user profile, including past edits and reports.
 */
export const useProfileModerationQuery = (userID: string) => {
  return useTokenAuthQuery<ProfileModerationData>(getUserProfileModerationEndpoint(userID), {
    schema: ProfileModerationDataSchema,
  });
};

/**
 * Moderation payload for a user account: access level, temp quarantine, and all reports against their content.
 */
export const useUserModerationQuery = (userID: string) => {
  return useTokenAuthQuery<UserModerationData>(getUserModerationEndpoint(userID), {schema: UserModerationDataSchema});
};

/**
 * Moderation payload for a photostream photo. Works if deleted.
 */
export const usePhotostreamModerationQuery = (photoID: string) => {
  return useTokenAuthQuery<PhotostreamModerationData>(getPhotostreamModerationEndpoint(photoID), {
    schema: PhotostreamModerationDataSchema,
  });
};

/**
 * Moderation payload for a Quartermastarr item. Works if deleted, and always includes the owner.
 */
export const useQuartermasterModerationQuery = (itemID: string) => {
  return useTokenAuthQuery<QuartermasterModerationData>(getQuartermasterModerationEndpoint(itemID), {
    schema: QuartermasterModerationDataSchema,
  });
};

/**
 * Moderation payload for a private event. Works if deleted.
 */
export const usePrivateEventModerationQuery = (eventID: string) => {
  return useTokenAuthQuery<PersonalEventModerationData>(getPrivateEventModerationEndpoint(eventID), {
    schema: PersonalEventModerationDataSchema,
  });
};

/**
 * All Micro Karaoke songs, including incomplete and unapproved, for moderator review.
 */
export const useMicroKaraokeModerationSongListQuery = () => {
  return useTokenAuthQuery<MicroKaraokeCompletedSong[]>(MODERATION_MICRO_KARAOKE_SONG_LIST_ENDPOINT, {
    schema: z.array(MicroKaraokeCompletedSongSchema),
  });
};

/**
 * A single Micro Karaoke song as seen by moderators.
 */
export const useMicroKaraokeModerationSongQuery = (songID: number) => {
  return useTokenAuthQuery<MicroKaraokeCompletedSong>(getMicroKaraokeSongModerationEndpoint(songID), {
    schema: MicroKaraokeCompletedSongSchema,
  });
};

/**
 * Clips that make up a Micro Karaoke song, including open offers and filler.
 */
export const useMicroKaraokeModerationSnippetsQuery = (songID: number) => {
  return useTokenAuthQuery<MicroKaraokeSnippetModeration[]>(getMicroKaraokeSnippetsModerationEndpoint(songID), {
    schema: z.array(MicroKaraokeSnippetModerationSchema),
  });
};
