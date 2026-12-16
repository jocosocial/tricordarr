import {useAppState} from '@react-native-community/hooks';
import {useCallback, useEffect} from 'react';

import {useCall} from '#src/Context/Contexts/CallContext';
import {useEnableUserNotification} from '#src/Context/Contexts/EnableUserNotificationContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {SocketNotificationDataHelpers} from '#src/Helpers/Structs/SocketStructsHelpers';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import {parseSocketMessage} from '#src/Libraries/Network/Websockets';
import {recordNotificationEvent} from '#src/Libraries/NotificationLog';
import {openPath} from '#src/Libraries/OpenPath';
import {isEmulator, isIOS} from '#src/Libraries/Platform/Detection';
import {useAnnouncementsQuery} from '#src/Queries/Alert/AnnouncementQueries';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {NotificationTypeData, SocketNotificationDataSchema} from '#src/Structs/SocketStructs';

const logger = createLogger('NotificationDataListener.tsx');

/**
 * Functional component to respond to Notification Socket events from Swiftarr.
 * This is only responsible for any responses that should be processed within the React UI.
 * This is NOT responsible for push notifications.
 */
export const NotificationDataListener = () => {
  const {enableUserNotifications} = useEnableUserNotification();
  const {isLoggedIn, currentAccount} = useSession();
  const currentAccountID = currentAccount?.accountID;
  const {oobeCompleted} = useOobe();
  const {preRegistrationMode} = usePreRegistration();
  const {refetch: refetchUserNotificationData} = useUserNotificationDataQuery({
    enabled: oobeCompleted && isLoggedIn && !preRegistrationMode,
  });
  const appStateVisible = useAppState();
  const {notificationSocket} = useSocket();
  const {refetch: refetchAnnouncements} = useAnnouncementsQuery({enabled: false});
  const {receiveCall, callEndedRemotely, callAnsweredElsewhere} = useCall();
  const {invalidateFez} = useFezCacheReducer();

  const wsMessageHandler = useCallback(
    (event: WebSocketMessageEvent) => {
      logger.debug('wsMessageHandler received data from server:', event.data);
      void recordNotificationEvent(event.data, 'app', currentAccountID);
      const notificationData = parseSocketMessage(event.data, SocketNotificationDataSchema);
      if (!notificationData) {
        return;
      }
      const notificationType = SocketNotificationDataHelpers.getType(notificationData);
      logger.debug(`Notification type: ${notificationType}`);
      // Always refetch the UserNotificationData when we got a socket event.
      void refetchUserNotificationData();

      // Some kinds of socket events should update other areas of the state.
      switch (notificationType) {
        case NotificationTypeData.phoneCallEnded: {
          // The server sends this to both parties whenever a call ends: the other side hung up or
          // declined, or this user ended it on another device or from the notification. The server
          // has already torn the call down, so this only clears local state; endCall would POST a
          // decline back, and would end whatever call is current even if the event is for an old one.
          void callEndedRemotely(notificationData.contentID);
          break;
        }
        case NotificationTypeData.phoneCallAnswered: {
          // The callee picked up, possibly on another device, so stop ringing here.
          callAnsweredElsewhere(notificationData.contentID);
          break;
        }
        case NotificationTypeData.announcement: {
          void refetchAnnouncements();
          break;
        }
        case NotificationTypeData.incomingPhoneCall: {
          // For incoming phone calls:
          // - On iOS: Use CallKit for native incoming call UI
          // - On Android: nothing to do here. The native push service already posted the notification.
          logger.debug('Incoming phone call notification');

          if (isIOS) {
            const caller = notificationData.caller;
            if (caller) {
              isEmulator()
                .then(isSim => {
                  if (isSim) {
                    openPath(
                      AppPaths.krakenTalkReceive(notificationData.contentID, String(caller.userID), caller.username),
                      {inTab: true},
                    );
                    receiveCall(
                      notificationData.contentID,
                      {userID: caller.userID, username: caller.username},
                      {
                        useCallKit: false,
                      },
                    );
                  } else {
                    receiveCall(notificationData.contentID, {userID: caller.userID, username: caller.username});
                  }
                })
                .catch(error => logger.error('Failed to handle incoming phone call notification', error));
            } else {
              logger.warn('No caller info in phone call notification');
            }
          }
          break;
        }
        // The order matters here! Not the specifics of which case but that they
        // all fall through together.
        case NotificationTypeData.seamailUnreadMsg:
        case NotificationTypeData.privateEventUnreadMsg:
        case NotificationTypeData.fezUnreadMsg:
        case NotificationTypeData.addedToPrivateEvent:
        case NotificationTypeData.addedToLFG:
        case NotificationTypeData.lfgCanceled:
        case NotificationTypeData.privateEventCanceled:
        case NotificationTypeData.addedToSeamail: {
          void invalidateFez(notificationData.contentID);
          break;
        }
      }
    },
    [
      currentAccountID,
      invalidateFez,
      refetchAnnouncements,
      refetchUserNotificationData,
      receiveCall,
      callEndedRemotely,
      callAnsweredElsewhere,
    ],
  );

  const addHandler = useCallback(() => {
    logger.debug('Adding handler.');
    notificationSocket?.addEventListener('message', wsMessageHandler);
  }, [notificationSocket, wsMessageHandler]);

  const removeHandler = useCallback(() => {
    logger.debug('Removing handler.');
    notificationSocket?.removeEventListener('message', wsMessageHandler);
  }, [notificationSocket, wsMessageHandler]);

  useEffect(() => {
    // The check for active state may be redundant since the notification socket is only open
    // when the app is running. At least for now...
    // This effect does have the effect of removing the handler twice when the app
    // goes to background. I think this is acceptable to ensure that the handler gets removed.
    if (enableUserNotifications && appStateVisible === 'active' && isLoggedIn) {
      addHandler();
    } else {
      removeHandler();
    }
    return () => removeHandler();
  }, [addHandler, appStateVisible, enableUserNotifications, removeHandler, isLoggedIn]);

  return null;
};
