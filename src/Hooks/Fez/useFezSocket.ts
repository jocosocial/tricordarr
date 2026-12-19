import {notifyManager} from '@tanstack/react-query';
import {useCallback, useEffect, useRef} from 'react';
import type ReconnectingWebSocket from 'reconnecting-websocket';
import {z} from 'zod';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {WebSocketStorageActions} from '#src/Context/Reducers/Fez/FezSocketReducer';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';
import {createLogger} from '#src/Libraries/Logger';
import {parseSocketMessage} from '#src/Libraries/Network/Websockets';
import {
  SocketFezMemberChangeDataSchema,
  SocketFezPostDataSchema,
  SocketFezReactionDataSchema,
} from '#src/Structs/SocketStructs';

const logger = createLogger('useFezSocket.ts');

/** Everything the fez socket sends: a new post, a membership change, or a reaction update. */
const fezSocketMessageSchema = z.union([
  SocketFezPostDataSchema,
  SocketFezMemberChangeDataSchema,
  SocketFezReactionDataSchema,
]);

interface UseFezSocketOptions {
  fezID: string;
  /**
   * Called, in the same render as the append, when a post by the current user arrives: from this
   * device (the socket echo usually beats the HTTP response) or from another of the user's devices.
   */
  onOwnPost: () => void;
}

/**
 * Keeps a chat's socket attached while its screen is mounted and applies what arrives to the cache:
 * new posts are appended, reaction updates replace that post's reactions, and membership changes
 * show a snackbar.
 *
 * The socket is opened once per fezID. The message handler is read from a ref, so changes to its
 * inputs do not reopen the socket and create duplicates.
 */
export const useFezSocket = ({fezID, onOwnPost}: UseFezSocketOptions) => {
  const {setSnackbarPayload} = useSnackbar();
  const {openFezSocket, dispatchFezSockets, closeFezSocket} = useSocket();
  const {appendPost, setPostReactions} = useFezCacheReducer();
  const {currentUserID} = useSession();
  const fezSocketWithHandlerRef = useRef<{
    ws: ReconnectingWebSocket;
    handler: (e: WebSocketMessageEvent) => void;
  } | null>(null);
  const lastProcessedPostIDRef = useRef<number | null>(null);

  const fezSocketMessageHandler = useCallback(
    (event: WebSocketMessageEvent) => {
      logger.info('fezSocketMessageHandler responding event', event);
      const socketMessage = parseSocketMessage(event.data, fezSocketMessageSchema);
      if (!socketMessage) {
        return;
      }
      // A reaction update also carries a postID, so it is handled before the new-post branch.
      if ('reactionUpdate' in socketMessage) {
        setPostReactions(fezID, socketMessage.postID, socketMessage.reactions, socketMessage.reactionRevision);
        return;
      }
      if ('joined' in socketMessage) {
        const changeActionString = socketMessage.joined ? 'joined' : 'left';
        const changeString = `User ${socketMessage.user.username} has ${changeActionString} the chat.`;
        setSnackbarPayload({message: changeString});
      } else if ('postID' in socketMessage) {
        if (lastProcessedPostIDRef.current === socketMessage.postID) {
          return;
        }
        lastProcessedPostIDRef.current = socketMessage.postID;
        // Include self-authored posts so other devices of the same user stay in
        // sync. appendPost is idempotent, so the posting device does not double-apply.
        // A post this user wrote is never unread. The socket echo of a post sent from this device
        // usually beats the HTTP response, and a post from another of this user's devices has no
        // response here at all; without the reset the frozen read count fell one behind postCount,
        // so the "New" divider showed above the user's own post (and alignAtEnd latched off).
        // Batched so the cache write's notifications and the reset flush together: the
        // re-captured read count renders with the appended post, never a render after it.
        notifyManager.batch(() => {
          appendPost(fezID, socketMessage);
          if (socketMessage.author.userID === currentUserID) {
            notifyManager.schedule(onOwnPost);
          }
        });
      }
    },
    [appendPost, currentUserID, fezID, onOwnPost, setPostReactions, setSnackbarPayload],
  );
  const fezSocketMessageHandlerRef = useLatestRef(fezSocketMessageHandler);

  // Open/attach once per fezID (route param). Cleanup removes the listener and closes only on
  // unmount or fezID change.
  useEffect(() => {
    let cancelled = false;
    const attachSocket = async () => {
      const socketInfo = await openFezSocket(fezID);
      if (cancelled || !socketInfo.ws) {
        if (socketInfo.ws) {
          socketInfo.ws.close();
        }
        return;
      }
      const wrapper = (e: WebSocketMessageEvent) => fezSocketMessageHandlerRef.current?.(e);
      socketInfo.ws.addEventListener('message', wrapper);
      fezSocketWithHandlerRef.current = {ws: socketInfo.ws, handler: wrapper};
      if (socketInfo.isNew) {
        dispatchFezSockets({
          type: WebSocketStorageActions.upsert,
          key: fezID,
          socket: socketInfo.ws,
        });
      }
      logger.debug(`Fez socket attached for fez ${fezID} (isNew: ${socketInfo.isNew})`);
    };
    attachSocket().catch(error => logger.error(`Failed to attach fez socket for fez ${fezID}`, error));
    return () => {
      const current = fezSocketWithHandlerRef.current;
      if (current) {
        current.ws.removeEventListener('message', current.handler);
        fezSocketWithHandlerRef.current = null;
      }
      closeFezSocket(fezID);
    };
  }, [fezID, closeFezSocket, dispatchFezSockets, fezSocketMessageHandlerRef, openFezSocket]);
};
