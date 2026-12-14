import {z} from 'zod';

import {
  getForumPinnedPostsEndpoint,
  getForumThreadByPostEndpoint,
  getForumThreadEndpoint,
} from '#src/Queries/Forum/ForumCacheKeys';
import {
  type TokenAuthPaginationQueryOptionsTypeV2,
  useTokenAuthPaginationQuery,
  useTokenAuthQuery,
} from '#src/Queries/TokenAuthQuery';
import {type ForumData, ForumDataSchema, type PostData, PostDataSchema} from '#src/Structs/ControllerStructs';
import type {ForumThreadQuery} from '#src/Structs/QueryStructs';

/**
 * Loads a forum thread, optionally starting at a specific post.
 *
 * `GET /forum/post/{id}/forum` looks up the post first and 404s when that post is
 * soft-deleted. `GET /forum/{forumID}?startPost={id}` looks up the thread by UUID
 * and uses the post ID only as a pagination offset — the same approach as the site UI.
 * Prefer both IDs whenever the caller has them (moderation View in Context).
 *
 * Like opening a Fez chat, this refetches on mount and window focus by default so the thread is always current.
 */
export const useForumThreadQuery = (
  forumID?: string,
  postID?: string,
  options: TokenAuthPaginationQueryOptionsTypeV2<ForumData> = {
    refetchOnWindowFocus: 'always',
    refetchOnMount: 'always',
  },
) => {
  // With neither ID there is nothing to fetch. Return a disabled query rather than throwing during render.
  const missingIDs = !forumID && !postID;
  let endpoint = getForumThreadEndpoint(forumID ?? '');
  let queryParams: ForumThreadQuery | undefined;
  if (forumID && postID) {
    queryParams = {startPost: Number(postID)};
  } else if (postID) {
    endpoint = getForumThreadByPostEndpoint(postID);
  }
  return useTokenAuthPaginationQuery<ForumData, ForumThreadQuery>(
    endpoint,
    {...(missingIDs ? {...options, enabled: false} : options), schema: ForumDataSchema},
    queryParams,
  );
};

export const useForumThreadPinnedPostsQuery = (forumID?: string) => {
  return useTokenAuthQuery<PostData[]>(getForumPinnedPostsEndpoint(forumID ?? ''), {
    schema: z.array(PostDataSchema),
    enabled: !!forumID,
  });
};
