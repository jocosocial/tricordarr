import type {QueryKey} from '@tanstack/react-query';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useIdempotencyKey} from '#src/Hooks/Util/useIdempotencyKey';
import {getPostContentFingerprint} from '#src/Libraries/Network/IdempotencyKey';
import {isHttpConflictError} from '#src/Libraries/Network/Retry';
import {ComposerDraftIDs, ComposerDraftStorage} from '#src/Libraries/Storage/ComposerDraftStorage';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type PostContentData, type PostData, PostDataSchema, type UserHeader} from '#src/Structs/ControllerStructs';

interface ForumPostDeleteMutationProps {
  postID: string;
  /** Thread the post is viewed through, so the thread, pinned and list caches can be patched. */
  forumID?: string;
  /** Category the thread is listed in, if the post is viewed through one. */
  categoryID?: string;
  /** Set by the moderate screen: its `/mod/*` views, refetched on success along with the action log. */
  moderationKeys?: QueryKey[];
}

/**
 * Deletes a forum post. Shared by the public menu item and the moderate screen; onSuccess removes the post
 * from the cached threads and lowers the counts for both. The delete is confirmed by the server, so there
 * is no optimistic write and no rollback.
 */
export const useForumPostDeleteMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const {deletePost} = useForumCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const deleteQueryHandler = async ({postID}: ForumPostDeleteMutationProps) => {
    return await apiDelete(`/forum/post/${postID}`);
  };

  return useTokenAuthMutation(deleteQueryHandler, {
    onSuccess: async (_data, {postID, forumID, categoryID, moderationKeys}) => {
      deletePost(Number(postID), forumID, categoryID);
      if (moderationKeys) {
        await invalidateModerationViews(moderationKeys);
      }
    },
  });
};

interface ForumPostCreateMutationProps {
  forumID: string;
  postData: PostContentData;
  /** Category the thread is listed in, so its cached list rows pick up the new post. */
  categoryID: string;
}

/**
 * Posts in a forum thread. onSuccess appends the returned post to the cached thread and updates the list
 * rows' post counts and last poster, and the thread's composer draft is dropped (here rather than in the screen,
 * so it happens even if the user has left meanwhile).
 * The request carries an idempotency key that stays the same while the same content is re-sent, so a re-send after
 * a lost response returns the existing post rather than creating a second one. The key is cleared on success and
 * on a 409 (key already spent); any other failure keeps it.
 * POST /api/v3/forum/:id/create
 */
export const useForumPostCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {appendPost} = useForumCacheReducer();
  const {currentSession} = useSession();
  const sessionID = currentSession?.sessionID;
  const {keyFor, clear} = useIdempotencyKey();

  const createQueryHandler = async ({forumID, postData}: ForumPostCreateMutationProps) => {
    const idempotencyKey = keyFor(getPostContentFingerprint(forumID, postData));
    return await apiPost<PostData, PostContentData>(
      `/forum/${forumID}/create`,
      {...postData, idempotencyKey},
      {schema: PostDataSchema},
    );
  };

  return useTokenAuthMutation(createQueryHandler, {
    onSuccess: (response, {forumID, categoryID}) => {
      clear();
      appendPost(forumID, categoryID, response.data);
      if (sessionID) {
        void ComposerDraftStorage.remove(sessionID, ComposerDraftIDs.forum(forumID));
      }
    },
    onError: error => {
      if (isHttpConflictError(error)) {
        clear();
      }
    },
  });
};

interface ForumPostUpdateMutationProps {
  postID: string;
  postContentData: PostContentData;
  /** Thread the post is viewed through, so the thread caches can be patched. */
  forumID?: string;
  /** Set when a moderator edits from the moderate screen: the post before the edit and the editor. */
  moderation?: {previousPost: PostData; editor: UserHeader};
}

/**
 * Edits a forum post. onSuccess replaces the post in the cached threads and searches and, for a moderator
 * edit, patches the forum-post moderation cache with the submitted content (the public post may carry
 * quarantine placeholder copy).
 * POST /api/v3/forum/post/:id/update
 */
export const useForumPostUpdateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updatePost, updatePostModeration} = useForumCacheReducer();

  const forumPostUpdateHandler = async ({postID, postContentData}: ForumPostUpdateMutationProps) => {
    return await apiPost<PostData, PostContentData>(`/forum/post/${postID}/update`, postContentData, {
      schema: PostDataSchema,
    });
  };

  return useTokenAuthMutation(forumPostUpdateHandler, {
    onSuccess: (response, {postID, postContentData, forumID, moderation}) => {
      updatePost(Number(postID), forumID, response.data);
      if (moderation) {
        updatePostModeration(
          Number(postID),
          moderation.previousPost,
          postContentData.text,
          postContentData.images
            .map(image => image.filename)
            .filter((filename): filename is string => Boolean(filename)),
          moderation.editor,
        );
      }
    },
  });
};
