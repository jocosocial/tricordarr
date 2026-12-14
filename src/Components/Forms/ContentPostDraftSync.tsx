import {useFormikContext} from 'formik';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';
import {
  ComposerDraftStorage,
  type ComposerDraftTarget,
  getComposerDraftID,
} from '#src/Libraries/Storage/ComposerDraftStorage';
import type {PostContentData} from '#src/Structs/ControllerStructs';

/**
 * How long the text must sit unchanged before it is written. Photos are written as soon as they change.
 */
const TEXT_SAVE_DELAY_MS = 750;

interface ContentPostDraftSyncProps {
  /** What the draft belongs to. The draft is keyed by it, so there is one per thread or chat. */
  target: ComposerDraftTarget;
  /** The composer's photo limit, which a restored draft is clamped to. */
  maxPhotos: number;
}

/**
 * Keeps the composer's unsent text and photos as a draft for the current session: restores it when the
 * composer opens empty, saves changes as they happen, and flushes on unmount and when the app leaves the
 * foreground. Renders nothing. Posting deletes the draft in the mutation hook, not here, so it also
 * happens when the user has already left the screen. Must be inside the form's Formik context.
 */
export const ContentPostDraftSync = ({target, maxPhotos}: ContentPostDraftSyncProps) => {
  const {values, setValues} = useFormikContext<PostContentData>();
  const {currentSession} = useSession();
  // A draft belongs to an account's session; an anonymous session has no one to keep it for.
  const sessionID = currentSession?.accountID ? currentSession.sessionID : undefined;
  const draftID = getComposerDraftID(target);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  // What storage already holds, so a restore or a no-op re-render is not written back.
  const savedText = useRef('');
  const savedImages = useRef(values.images);
  const latest = useLatestRef({values, target, sessionID});

  /**
   * Writes the text if it differs from what is saved.
   */
  const flushText = useCallback(() => {
    const {values: current, target: currentTarget, sessionID: currentSessionID} = latest.current;
    if (!readyRef.current || !currentSessionID || current.text === savedText.current) {
      return;
    }
    savedText.current = current.text;
    void ComposerDraftStorage.setText(currentSessionID, currentTarget, current.text);
  }, [latest]);

  // Restore, once per session and draft. The draft is applied only to a composer the user has not touched.
  useEffect(() => {
    if (!sessionID) {
      return undefined;
    }
    let cancelled = false;
    void ComposerDraftStorage.get(sessionID, draftID).then(draft => {
      if (cancelled) {
        return;
      }
      const current = latest.current.values;
      if (draft && current.text === '' && current.images.length === 0) {
        const images = draft.images.slice(0, maxPhotos);
        savedText.current = draft.text;
        savedImages.current = images;
        // One call for both fields. Two setFieldValue calls in a row validate the second against the state from
        // before the first lands, which leaves a stale "Post is required" error and a disabled send button.
        void setValues(previous => ({...previous, text: draft.text, images}));
      }
      readyRef.current = true;
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [sessionID, draftID, maxPhotos, latest, setValues]);

  useEffect(() => {
    if (!ready || !sessionID || values.text === savedText.current) {
      return undefined;
    }
    const timer = setTimeout(flushText, TEXT_SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, sessionID, values.text, flushText]);

  useEffect(() => {
    if (!ready || !sessionID || values.images === savedImages.current) {
      return;
    }
    savedImages.current = values.images;
    void ComposerDraftStorage.setImages(sessionID, latest.current.target, values.images);
  }, [ready, sessionID, values.images, latest]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        flushText();
      }
    });
    return () => {
      subscription.remove();
      flushText();
    };
  }, [flushText]);

  return null;
};
