import {useCallback} from 'react';
import {Alert} from 'react-native';

import {useCommunitySupportCacheReducer} from '#src/Hooks/CommunitySupport/useCommunitySupportCacheReducer';
import {createLogger} from '#src/Libraries/Logger';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportDiscussionMutation} from '#src/Queries/CommunitySupport/CommunitySupportMutations';

const logger = createLogger('useCommunitySupportDiscussion.ts');

interface OpenDiscussionOptions {
  reportID: string;
  /** The thread's ID, when the caller already has it. */
  forumID?: string;
  /** True if the report already has a thread, even when its ID isn't known to the caller. */
  hasDiscussion?: boolean;
  /** Called after a thread is newly started, e.g. to refresh a timeline that now has a new entry. */
  onStarted?: () => void;
  /** Called once the user has committed to opening the thread, or declined the prompt to start one. */
  onSettled?: () => void;
}

/**
 * Opens a Community Support report's private discussion thread. With a known thread it navigates
 * straight there. When the report has a thread whose ID is unknown (list rows only carry a flag), or
 * the user confirms starting one, it calls the discussion endpoint, which starts the thread or returns
 * the existing one, and navigates to it. A report with no thread asks before starting one. A failure
 * has already raised the error snackbar via useTokenAuthMutation, so it is only logged here.
 */
export const useCommunitySupportDiscussion = () => {
  const navigation = useCommonStack();
  const discussionMutation = useCommunitySupportDiscussionMutation();
  const {startDiscussion} = useCommunitySupportCacheReducer();

  const startAndOpen = useCallback(
    async (reportID: string, onStarted?: () => void) => {
      try {
        const response = await discussionMutation.mutateAsync({reportID});
        startDiscussion(reportID, response.data.forumID);
        onStarted?.();
        navigation.push(CommonStackComponents.forumThreadScreen, {forumID: response.data.forumID});
      } catch (error) {
        logger.error('Community Support discussion start failed.', error);
      }
    },
    [discussionMutation, startDiscussion, navigation],
  );

  const openDiscussion = useCallback(
    ({reportID, forumID, hasDiscussion, onStarted, onSettled}: OpenDiscussionOptions) => {
      // The mutation has no disabled state at the call sites that matter (swipe buttons), so a second
      // request while one is in flight is ignored here.
      if (discussionMutation.isPending) {
        return;
      }
      if (forumID) {
        navigation.push(CommonStackComponents.forumThreadScreen, {forumID});
        onSettled?.();
        return;
      }
      if (hasDiscussion) {
        void startAndOpen(reportID, onStarted).finally(() => onSettled?.());
        return;
      }
      Alert.alert(
        'Start Discussion',
        'This report has no discussion thread yet. Start one?',
        [
          {text: 'Cancel', style: 'cancel', onPress: () => onSettled?.()},
          {
            text: 'Yes',
            onPress: () => {
              void startAndOpen(reportID, onStarted).finally(() => onSettled?.());
            },
          },
        ],
        {onDismiss: () => onSettled?.()},
      );
    },
    [discussionMutation.isPending, navigation, startAndOpen],
  );

  return {openDiscussion, isPending: discussionMutation.isPending};
};
