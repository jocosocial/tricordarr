import {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';
import type {FezType} from '#src/Enums/FezType';
import {ContentModerationStatusHelpers} from '#src/Helpers/Enums/ContentModerationStatusHelpers';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import type {
  ForumData,
  ForumModerationData,
  PostData,
  PostDetailData,
  ProfilePublicData,
  UserProfileUploadData,
} from '#src/Structs/ControllerStructs';

/**
 * ForumPostEditScreen takes PostData; the moderation API returns PostDetailData.
 */
export const postDataFromDetail = (detail: PostDetailData): PostData => {
  return {
    postID: detail.postID,
    createdAt: detail.createdAt,
    author: detail.author,
    text: detail.text,
    images: detail.images,
    isBookmarked: detail.isBookmarked,
    userLike: detail.userLike,
    likeCount: detail.laughs.length + detail.likes.length + detail.loves.length,
    reactions: detail.reactions,
    reactionRevision: detail.reactionRevision,
  };
};

/**
 * Public title Swiftarr returns for a quarantined forum thread.
 */
export const FORUM_QUARANTINED_TITLE = 'Forum Title is under moderator review';

/**
 * Title shown on public forum list/thread payloads. Quarantined threads
 * use {@link FORUM_QUARANTINED_TITLE}; other states keep `realTitle`.
 */
export const publicForumTitle = (realTitle: string, status: ContentModerationStatus): string => {
  return ContentModerationStatusHelpers.showsContent(status) ? realTitle : FORUM_QUARANTINED_TITLE;
};

/**
 * Public title, info, or location Swiftarr returns for a quarantined fez.
 * Matches FezType.lfgLabel: "LFG is under moderator review", etc.
 */
export const publicFezField = (
  realValue: string | undefined,
  status: ContentModerationStatus,
  fezType: FezType,
): string | undefined => {
  if (ContentModerationStatusHelpers.showsContent(status)) {
    return realValue;
  }
  return `${FezTypeHelpers.getChatTypeString(fezType)} is under moderator review`;
};

/** Text Swiftarr returns in place of a quarantined forum post's text. */
export const FORUM_POST_QUARANTINED_TEXT = 'This post is under moderator review.';

/** Text Swiftarr returns in place of a quarantined fez post's text. */
export const FEZ_POST_QUARANTINED_TEXT = 'Post is under moderator review.';

/**
 * Text of a forum post as the thread and search endpoints return it: the placeholder when the post is
 * quarantined, the real text otherwise.
 */
export const publicForumPostText = (realText: string, status: ContentModerationStatus): string => {
  return ContentModerationStatusHelpers.showsContent(status) ? realText : FORUM_POST_QUARANTINED_TEXT;
};

/** Images of a forum post as the thread and search endpoints return them: none when quarantined. */
export const publicForumPostImages = (
  realImages: string[] | undefined,
  status: ContentModerationStatus,
): string[] | undefined => {
  return ContentModerationStatusHelpers.showsContent(status) ? realImages : undefined;
};

/** Text of a fez post as the fez endpoint returns it: the placeholder when quarantined, the real text otherwise. */
export const publicFezPostText = (realText: string, status: ContentModerationStatus): string => {
  return ContentModerationStatusHelpers.showsContent(status) ? realText : FEZ_POST_QUARANTINED_TEXT;
};

/** Image of a fez post as the fez endpoint returns it: none when quarantined. */
export const publicFezPostImage = (
  realImage: string | undefined,
  status: ContentModerationStatus,
): string | undefined => {
  return ContentModerationStatusHelpers.showsContent(status) ? realImage : undefined;
};

/**
 * Minimal ForumData so ForumThreadEditScreen can rename a thread from moderation.
 * Uses ForumModerationData.title (the original), not public ForumData, which
 * replaces quarantined titles with {@link FORUM_QUARANTINED_TITLE}.
 */
export const forumDataFromModeration = (data: ForumModerationData): ForumData => {
  return {
    forumID: data.forumID,
    categoryID: data.categoryID,
    title: data.title,
    creator: data.creator,
    isLocked: data.moderationStatus === ContentModerationStatus.locked,
    isFavorite: false,
    isMuted: false,
    paginator: {total: 0, start: 0, limit: 50},
    posts: [],
    readCount: 0,
  };
};

/**
 * UserProfileEditScreen takes ProfilePublicData; the moderation API returns UserProfileUploadData.
 */
export const profilePublicDataFromUpload = (profile: UserProfileUploadData): ProfilePublicData | undefined => {
  if (!profile.header) {
    return undefined;
  }
  return {
    header: profile.header,
    realName: profile.realName ?? '',
    homeLocation: profile.homeLocation ?? '',
    roomNumber: profile.roomNumber ?? '',
    email: profile.email ?? '',
    about: profile.about ?? '',
    message: profile.message ?? '',
    dinnerTeam: profile.dinnerTeam,
    discordUsername: profile.discordUsername,
    isFavorite: false,
  };
};
