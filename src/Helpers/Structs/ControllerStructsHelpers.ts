import type {NotificationLogData} from '#src/Structs/ControllerStructs';
import type {NotificationTypeData} from '#src/Structs/SocketStructs';

/**
 * Helpers for reading server notification log entries.
 */
export const NotificationLogDataHelpers = {
  /**
   * Notification type of a server log entry. The entry's `type` object has a single key naming it, as on the socket.
   */
  getType: (notificationLogData: NotificationLogData) =>
    Object.keys(notificationLogData.type)[0] as `${NotificationTypeData}`,
} as const;
