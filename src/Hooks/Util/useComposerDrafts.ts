import {useFocusEffect} from '@react-navigation/native';
import {useCallback, useState} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {
  type ComposerDraft,
  ComposerDraftStorage,
  getComposerDraftID,
} from '#src/Libraries/Storage/ComposerDraftStorage';

/**
 * The current session's composer drafts, newest first, reloaded each time the calling screen is focused so
 * that coming back from a thread shows what that thread did to its draft. Drafts live on the device, not on
 * the server, so this is not a query and there is nothing to refresh. `removeDraft` discards one.
 */
export const useComposerDrafts = () => {
  const {currentSession} = useSession();
  const sessionID = currentSession?.accountID ? currentSession.sessionID : undefined;
  const [drafts, setDrafts] = useState<ComposerDraft[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!sessionID) {
        setDrafts([]);
        setIsLoading(false);
        return undefined;
      }
      let cancelled = false;
      void ComposerDraftStorage.list(sessionID).then(loaded => {
        if (!cancelled) {
          setDrafts(loaded);
          setIsLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [sessionID]),
  );

  /**
   * Deletes a draft, text and photos, and drops it from the list at once.
   */
  const removeDraft = useCallback(
    (draft: ComposerDraft) => {
      if (!sessionID) {
        return;
      }
      const draftID = getComposerDraftID(draft.target);
      setDrafts(current => current.filter(candidate => getComposerDraftID(candidate.target) !== draftID));
      void ComposerDraftStorage.remove(sessionID, draftID);
    },
    [sessionID],
  );

  return {drafts, isLoading, removeDraft};
};
