import {SocketNotificationData} from '#src/Structs/SocketStructs';
import {NotificationTypeData} from '#src/Structs/SocketStructs';

/**
 * Helpers for reading socket notification payloads.
 */
export const SocketNotificationDataHelpers = {
  /**
   * Notification type of a socket notification. The payload's `type` object has a single key naming it.
   */
  getType: (socketNotificationData: SocketNotificationData) =>
    Object.keys(socketNotificationData.type)[0] as `${NotificationTypeData}`,
} as const;
