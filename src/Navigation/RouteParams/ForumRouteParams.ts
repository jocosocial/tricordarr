import {z} from 'zod';

import {
  ElevationParams,
  ModerateIntentParams,
  numericIDParam,
  ScrollToTopIntentParams,
  uuidParam,
} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the Forum screens. See `CommonRouteParams.ts` for what the two kinds of schema are. */

export const ForumCategoryParamsSchema = z.object({categoryID: uuidParam, ...ScrollToTopIntentParams});
export type ForumCategoryParams = z.infer<typeof ForumCategoryParamsSchema>;

/** Thread search, optionally limited to one category. */
export const ForumThreadSearchQuerySchema = z.object({
  /** Limits the search to one category. */
  categoryID: z.string().optional(),
});
export type ForumThreadSearchQuery = z.infer<typeof ForumThreadSearchQuerySchema>;
export const ForumThreadSearchParamsSchema = ForumThreadSearchQuerySchema;
export type ForumThreadSearchParams = ForumThreadSearchQuery;

/** Post search, optionally limited to one category or one thread. */
export const ForumPostSearchQuerySchema = z.object({
  /** Limits the search to one category. */
  categoryID: z.string().optional(),
  /** Limits the search to one thread. */
  forumID: z.string().optional(),
});
export type ForumPostSearchQuery = z.infer<typeof ForumPostSearchQuerySchema>;
export const ForumPostSearchParamsSchema = ForumPostSearchQuerySchema;
export type ForumPostSearchParams = ForumPostSearchQuery;

export const ForumThreadCreateParamsSchema = z.object({categoryId: uuidParam});
export type ForumThreadCreateParams = z.infer<typeof ForumThreadCreateParamsSchema>;

/** A thread opened from a list entry, with the read state to start from and an optional elevation. */
export const ForumThreadQuerySchema = z.object({
  /**
   * How far the user had read when the thread was opened from a list entry (its `readCount` and `postCount`).
   * A snapshot taken at navigation, because the thread fetch moves the server's read marker. Omitted when the
   * thread did not come from a list; the screen then takes the read state from its own fetch.
   */
  initialReadCount: z.number().optional(),
  initialPostCount: z.number().optional(),
  /**
   * Original title from the moderation API. Public `/forum/{id}` masks
   * quarantined threads as "Forum Title is under moderator review".
   */
  titleOverride: z.string().optional(),
  ...ElevationParams,
});
export type ForumThreadQuery = z.infer<typeof ForumThreadQuerySchema>;
export const ForumThreadParamsSchema = ForumThreadQuerySchema.extend({forumID: uuidParam});
export type ForumThreadParams = z.infer<typeof ForumThreadParamsSchema>;

/** A thread opened at one of its posts. `forumID` saves the screen looking the thread up when the caller knows it. */
export const ForumThreadPostQuerySchema = z.object({forumID: uuidParam.optional(), ...ElevationParams});
export type ForumThreadPostQuery = z.infer<typeof ForumThreadPostQuerySchema>;
export const ForumThreadPostParamsSchema = ForumThreadPostQuerySchema.extend({postID: numericIDParam});
export type ForumThreadPostParams = z.infer<typeof ForumThreadPostParamsSchema>;

export const ForumPostEditParamsSchema = z.object({postID: numericIDParam, ...ModerateIntentParams});
export type ForumPostEditParams = z.infer<typeof ForumPostEditParamsSchema>;

export const ForumThreadEditParamsSchema = z.object({forumID: uuidParam, ...ModerateIntentParams});
export type ForumThreadEditParams = z.infer<typeof ForumThreadEditParamsSchema>;

/** The posts that mention the user, or the privileged account in `asPrivilegedUser`. */
export const ForumPostMentionParamsSchema = z.object({...ElevationParams});
export type ForumPostMentionParams = z.infer<typeof ForumPostMentionParamsSchema>;

export const ForumPostPinnedParamsSchema = z.object({forumID: uuidParam});
export type ForumPostPinnedParams = z.infer<typeof ForumPostPinnedParamsSchema>;

export const ForumPostHashtagParamsSchema = z.object({hashtag: z.string()});
export type ForumPostHashtagParams = z.infer<typeof ForumPostHashtagParamsSchema>;

export const ForumPostAlertwordParamsSchema = z.object({alertWord: z.string()});
export type ForumPostAlertwordParams = z.infer<typeof ForumPostAlertwordParamsSchema>;

/** Both the threads-by-user and posts-by-user screens. */
export const ForumUserParamsSchema = z.object({userID: uuidParam});
export type ForumUserParams = z.infer<typeof ForumUserParamsSchema>;

export const ForumPostSelfParamsSchema = z.object({...ScrollToTopIntentParams});
export type ForumPostSelfParams = z.infer<typeof ForumPostSelfParamsSchema>;

/**
 * The lists of threads the user has a relationship with (favorites, mutes, owned, recent, unread). `cat` limits the
 * list to a category, as the web UI's links to these lists do.
 */
export const ForumRelationQuerySchema = z.object({cat: z.string().optional()});
export type ForumRelationQuery = z.infer<typeof ForumRelationQuerySchema>;
export const ForumRelationParamsSchema = ForumRelationQuerySchema.extend(ScrollToTopIntentParams);
export type ForumRelationParams = z.infer<typeof ForumRelationParamsSchema>;
