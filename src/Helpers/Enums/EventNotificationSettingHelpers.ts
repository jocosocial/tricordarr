import {EventNotificationSetting} from '#src/Enums/EventNotificationSetting';

/**
 * Returns a consumer-friendly label for the notification setting.
 */
const getLabel = (setting: EventNotificationSetting): string => {
  switch (setting) {
    case EventNotificationSetting.disabled:
      return 'Disabled';
    case EventNotificationSetting.cruiseWeek:
      return 'Cruise Week';
    case EventNotificationSetting.current:
      return 'Current Time';
  }
};

/**
 * Returns a user-facing description of how the setting affects notifications.
 */
const getDescription = (setting: EventNotificationSetting): string => {
  switch (setting) {
    case EventNotificationSetting.disabled:
      return 'Do not send upcoming event notifications.';
    case EventNotificationSetting.cruiseWeek:
      return 'Fire notifications as if the device were on the cruise calendar.';
    case EventNotificationSetting.current:
      return 'Fire notifications based on the real current time.';
  }
};

/**
 * All known settings, excluding unknown future values.
 */
const all: EventNotificationSetting[] = [
  EventNotificationSetting.disabled,
  EventNotificationSetting.cruiseWeek,
  EventNotificationSetting.current,
];

/**
 * Labels and the ordered list of event notification settings.
 */
export const EventNotificationSettingHelpers = {
  getLabel,
  getDescription,
  all,
} as const;
