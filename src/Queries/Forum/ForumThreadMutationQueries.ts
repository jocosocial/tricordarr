import type {QueryKey} from '@tanstack/react-query';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import type {BulkActionProps} from '#src/Libraries/BulkAction';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type ForumCreateData, type ForumData, ForumDataSchema, type UserHeader} from '#src/Structs/ControllerStructs';

interface ForumCreateMutationProps {
  categoryId: string;
  forumCreateData: ForumCreateData;
}

/**
 * Creates a forum thread. onSuccess prepends the returned thread to the cached category, recent and owner
 * lists.
 * POST /api/v3/forum/categories/:id/create
 */
export const useForumCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {createThread} = useForumCacheReducer();

  const forumCreateQueryHandler = async ({categoryId, forumCreateData}: ForumCreateMutationProps) => {
    return await apiPost<ForumData, ForumCreateData>(`/forum/categories/${categoryId}/create`, forumCreateData, {
      schema: ForumDataSchema,
    });
  };

  return useTokenAuthMutation(forumCreateQueryHandler, {
    onSuccess: response => createThread(response.data),
  });
};

interface ForumRenameMutationProps {
  forumID: string;
  name: string;
  /** Category the thread is listed in, if any, so its cached list rows pick up the new title. */
  categoryID?: string;
  /** Set when a moderator renames from the moderate screen: the title before the edit and the editor. */
  moderation?: {previousTitle: string; editor: UserHeader};
}

/**
 * Renames a forum thread. onSuccess patches the title into the cached lists and thread and, for a moderator
 * rename, the forum moderation cache using the submitted title (the public title is masked for quarantined
 * threads).
 * POST /api/v3/forum/:id/rename/:name
 */
export const useForumRenameMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {renameThread, renameThreadModeration} = useForumCacheReducer();

  const forumRenameQueryHandler = async ({forumID, name}: ForumRenameMutationProps) => {
    return await apiPost(`/forum/${forumID}/rename/${encodeURIComponent(name)}`);
  };

  return useTokenAuthMutation(forumRenameQueryHandler, {
    onSuccess: (_data, {forumID, name, categoryID, moderation}) => {
      renameThread(forumID, categoryID, name);
      if (moderation) {
        renameThreadModeration(forumID, moderation.previousTitle, name, moderation.editor);
      }
    },
  });
};

/**
 * Marks a forum thread read without fetching it. One-way action with no inverse: onMutate applies
 * `markRead` and there is no rollback, because the prior read counts are not captured. A failed request
 * self-heals on the next refetch of the lists.
 * POST /api/v3/forum/:id/markRead
 */
export const useForumMarkReadMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {markRead} = useForumCacheReducer();

  const forumMarkReadQueryHandler = async ({forumID}: {forumID: string; categoryID?: string} & BulkActionProps) => {
    return await apiPost(`/forum/${forumID}/markRead`);
  };

  return useTokenAuthMutation(forumMarkReadQueryHandler, {
    onMutate: ({forumID, categoryID}) => {
      markRead(forumID, categoryID);
    },
  });
};

/**
 * Soft-deletes a forum and its posts, then removes it from the cached lists. Moderators can delete forums
 * they do not own; the moderate screen is the only caller. `categoryID` is the category that holds it,
 * which the server does not return. `moderationKeys` are the `/mod/*` views, refetched with the action log.
 * POST /api/v3/forum/:id/delete
 */
export const useForumDeleteMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {deleteThread} = useForumCacheReducer();
  const {invalidateModerationViews} = useModerationCacheReducer();

  const forumDeleteQueryHandler = async ({
    forumID,
  }: {
    forumID: string;
    categoryID: string;
    moderationKeys: QueryKey[];
  }) => {
    return await apiPost(`/forum/${forumID}/delete`);
  };

  return useTokenAuthMutation(forumDeleteQueryHandler, {
    onSuccess: async (_data, {forumID, categoryID, moderationKeys}) => {
      deleteThread(forumID, categoryID);
      await invalidateModerationViews(moderationKeys);
    },
  });
};
