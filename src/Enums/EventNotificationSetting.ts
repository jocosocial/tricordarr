/**
 * Different settings for event and LFG notifications.
 *
 * From https://github.com/jocosocial/swiftarr/blob/master/Sources/swiftarr/Enumerations/EventNotificationSetting.swift
 */
export enum EventNotificationSetting {
  /// Notifications should be disabled.
  disabled = 'disabled',
  /// Pretend that we are at this time but during the cruise week.
  cruiseWeek = 'cruiseWeek',
  /// The current actual real time and date.
  current = 'current',
}
