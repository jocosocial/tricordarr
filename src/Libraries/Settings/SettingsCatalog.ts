import {AppPaths} from '#src/Libraries/AppPaths';
import {contentNotificationSections} from '#src/Libraries/Notifications/Content';
import {TODAY_CARDS} from '#src/Libraries/TodayCards';

/** Who can see a page or a setting. Leave a field out when it makes no difference. */
interface SettingsAudience {
  /** Only with developer options turned on. */
  developer?: true;
  /** Only while signed in to an account. */
  signedIn?: true;
  /** Only on this platform. */
  platform?: 'android' | 'ios';
}

/** One control on a settings page, as search finds it. */
export interface SettingInfo extends SettingsAudience {
  /** The label the user sees on the page. */
  title: string;
  /** The help text on the page. Searched, but not shown in the results. */
  description?: string;
  /**
   * The `testID` of the row, or the `id` of the `SettingAnchor` around the control. Opening the result scrolls to it.
   * Without one the result only opens the page.
   */
  id?: string;
  /** The group it is in, for a label that says too little without it. */
  section?: string;
  /** Other words people might search for. */
  keywords?: string;
}

/** A page that Settings opens. */
export interface SettingsPage extends SettingsAudience {
  title: string;
  description: string;
  path: string;
  /** Other words people might search for. */
  keywords?: string;
  settings?: SettingInfo[];
}

export interface SettingsGroup extends SettingsAudience {
  title: string;
  /** Found by search but not listed in the Settings menu, because the pages are reached from somewhere else. */
  searchOnly?: true;
  pages: SettingsPage[];
}

/**
 * Every settings page and what is on it. The Settings menu and its search are both built from this. A unit test
 * compares the settings with the pages' own source, so a new or renamed row has to be changed here too.
 */
export const SETTINGS_CATALOG: SettingsGroup[] = [
  {
    title: 'General',
    pages: [
      {
        title: 'Accounts',
        description: 'Switch between, add and remove the accounts on this device.',
        path: AppPaths.accountsSettings(),
        keywords: 'login log in sign in user session',
      },
      {
        title: 'Server URL',
        description: 'URL of the Twitarr server.',
        path: AppPaths.configServerUrl(),
        keywords: 'address host connection',
      },
      {
        title: 'Appearance',
        description: 'Theme and styling options for this app.',
        path: AppPaths.appearanceSettings(),
        keywords: 'display accessibility',
        settings: [
          {
            id: 'useSystemTheme-switch',
            title: 'Use System Theme',
            description: 'Match your devices color scheme automatically.',
            keywords: 'dark light mode',
          },
          {
            id: 'darkMode-switch',
            title: 'Dark Mode',
            description: 'White or light text on black or dark background.',
            keywords: 'night light theme',
          },
          {
            id: 'textScale-slider',
            title: 'Text Size',
            description: "Default follows your device's text size. Other sizes replace it.",
            keywords: 'font scale large bigger zoom',
          },
          {
            id: 'reverseSwipeOrientation-switch',
            title: 'Reverse Swipe Orientation',
            description:
              'Switches the orientation of certain horizontal swipe gestures and UI components. Could be useful if you are left-handed.',
          },
          {
            id: 'showSwipeGrip-switch',
            title: 'Show Swipe Grips',
            description: 'Show a grip on the edges of list items that can be swiped.',
          },
          {
            id: 'showScrollButton-switch',
            title: 'Show Scroll Buttons',
            description: 'Show buttons to scroll to the top or bottom of long lists.',
          },
          {
            id: 'deselectOnAction-switch',
            title: 'Deselect on Action',
            description: 'Clear the selection after performing an action on the selected list items.',
          },
        ],
      },
    ],
  },
  {
    title: 'Notifications',
    pages: [
      {
        title: 'Push Notifications',
        description: 'Configure what events you wish to trigger a push notification.',
        path: AppPaths.pushNotificationSettings(),
        keywords: 'alerts permission',
        settings: [
          ...contentNotificationSections.flatMap(section =>
            section.categories.map(category => ({
              id: `${category.configKey}-switch`,
              title: category.title,
              description: category.description,
              section: section.title,
            })),
          ),
          {id: 'temporaryMute', title: 'Temporary Mute', keywords: 'snooze silence pause do not disturb'},
          {
            id: 'markReadCancelPush-switch',
            title: 'Dismiss Notifications on Read',
            description: 'Applies to Seamails, LFGs, and Private Events.',
            keywords: 'auto cancel clear',
          },
        ],
      },
      {
        title: 'Background Worker',
        description: 'Manage the worker that maintains a connection to the server when this app is not running.',
        path: AppPaths.backgroundConnectionSettings(),
        keywords: 'background connection foreground service socket',
        settings: [
          {
            id: 'enableBackgroundWorker-switch',
            title: 'Enable Background Worker',
            description: 'Use this to disable the worker if it is causing problems.',
          },
          {
            id: 'keepRunningAfterCruise-switch',
            title: 'Keep Running After the Cruise',
            description:
              'After the cruise ends, the worker stops restarting itself when the phone reboots or the app updates. Opening the app still starts it.',
            platform: 'android',
          },
          {
            id: 'backgroundNotifications-switch',
            title: 'Notify When Not Active',
            description:
              'Keep getting notifications for this account while you are using another one. Each account kept connected uses a little more battery.',
            signedIn: true,
          },
          {title: 'Battery Optimization', keywords: 'power', platform: 'android'},
          {
            id: 'fgsWorkerHealthTimer-slider',
            title: 'Healthcheck Interval',
            description:
              "Interval at which the app checks that the socket is open. Don't change this unless instructed to.",
            platform: 'ios',
          },
          {title: 'WiFi Networks', keywords: 'wireless ssid', platform: 'ios'},
        ],
      },
      {
        title: 'Polling',
        description: 'Configure periodic notification updates that happen while the app is running.',
        path: AppPaths.notificationPollerSettings(),
        settings: [
          {
            id: 'notificationPollingEnable-switch',
            title: 'Enable Notification Polling',
            description:
              'Enable periodic notification data polling. This functionality is redundant with the WebSockets and Background Worker, but exists in the event those perform poorly.',
          },
          {
            id: 'notificationPollingInterval-slider',
            title: 'Poll Interval',
            description: 'Minutes between automatic refreshing of notification information from the server.',
          },
        ],
      },
      {
        title: 'Notification Log',
        description: 'A record of every event this device received from the Twitarr server.',
        path: AppPaths.notificationLog(),
        keywords: 'history missed',
      },
    ],
  },
  {
    title: 'Content',
    pages: [
      {
        title: 'Drafts & Pending',
        description: 'Unsent content saved on this device: drafts, and anything waiting to be sent.',
        path: AppPaths.draftsSettings(),
        keywords: 'outbox queue offline',
      },
      {
        title: 'Chat Settings',
        description: 'Settings for Seamail and KrakenTalk.',
        path: AppPaths.chatSettings(),
        keywords: 'message call',
        settings: [
          {title: 'Microphone Permission', keywords: 'allow krakentalk call audio'},
          {
            id: 'seamailIncludeLfgs-switch',
            title: 'Include LFGs',
            description:
              'Show chats for Looking For Group events you have joined in the Seamail list. LFGs can always be viewed under the LFG tab.',
          },
          {
            id: 'seamailIncludePrivateEvents-switch',
            title: 'Include Private Events',
            description:
              'Show chats for private events you are invited to in the Seamail list. Private events can always be viewed in the Schedule.',
          },
        ],
      },
      {
        title: 'Forum Settings',
        description: 'Settings for Forum threads and categories.',
        path: AppPaths.forumSettings(),
        settings: [
          {
            id: 'defaultForumSortOrder-button',
            title: 'Default Sort Order',
            description: "The order threads start in when the app opens. None uses each category's default order.",
          },
          {
            id: 'defaultForumSortDirection-button',
            title: 'Default Sort Direction',
            description: 'The direction threads start in when the app opens. None uses the default for the sort order.',
            keywords: 'ascending descending',
          },
          {
            id: 'highlightForumAlertWords-switch',
            title: 'Highlight Forum Alert Words',
            description:
              'Visually identify your alert keywords in forums like 🚨this🚨. Disabling this has no effect on your notifications for the alert words.',
          },
          {
            id: 'imageGalleryView-switch',
            title: 'Gallery View',
            description:
              'Show the images in a post in one row that scrolls sideways. When off, each image is shown on its own line.',
            keywords: 'photo picture',
          },
        ],
      },
      {
        title: 'Image Settings',
        description: 'Manage settings for images.',
        path: AppPaths.imageSettings(),
        keywords: 'photo picture camera',
        settings: [
          {
            id: 'imageGalleryView-switch',
            title: 'Gallery View',
            description:
              'Show the images in a post in one row that scrolls sideways. When off, each image is shown on its own line.',
          },
          {
            id: 'autoPlayAnimatedImages-switch',
            title: 'Auto-Play Animated Images',
            description:
              'Play GIFs and other animated images as soon as they are shown. When off, tap the play button to start one.',
            keywords: 'gif animation pause',
          },
          {
            id: 'skipThumbnails-switch',
            title: 'Load Full-Size Images First',
            description: 'Skip loading image thumbnails first and instead load the full-size image.',
          },
          {
            id: 'imagePreloadDelaySeconds-slider',
            title: 'Full-Size Image Preload Delay',
            description:
              'Wait this long after showing a thumbnail before preloading the full-size image. Set to 0 to preload immediately.',
          },
          {
            id: 'autosavePhotos-switch',
            title: 'Auto-Save Taken Photos',
            description: "Automatically save photos taken with the camera in this app to your device's photo library.",
          },
          {
            id: 'autoCompressOversizedImages-switch',
            title: 'Auto-Compress Oversized Images',
            description:
              'Automatically resize photos that exceed the server image size limit. When off, oversized photos are rejected instead.',
          },
        ],
      },
      {
        title: 'LFG Settings',
        description: 'Settings for community organized events.',
        path: AppPaths.lfgSettings(),
        keywords: 'looking for group',
        settings: [
          {
            id: 'hidePastLfgs-switch',
            title: 'Hide Past LFGs by Default',
            description:
              'Default to not showing LFGs that have already happened. You can still use the filters to view them.',
          },
        ],
      },
      {
        title: 'Schedule Settings',
        description: 'Settings related to the day and schedule.',
        path: AppPaths.eventSettings(),
        keywords: 'events calendar day planner',
        settings: [
          {
            id: 'compactThemeEvents-switch',
            title: 'Compact Theme Events',
            description:
              'Show daily theme events as compact cards in the Day Planner instead of spanning their full duration (typically all day). The event itself is unchanged — only the card size is affected.',
          },
          {
            id: 'expandTimelinesByDefault-switch',
            title: 'Expand Timelines by Default',
            description:
              'Open the Day Planner, Shutternaut Calendar, and Overlapping Events timeline with Expand on, giving each event a fixed width and scrolling sideways. The Expand button still switches it for that visit.',
          },
          {
            id: 'showMarkersOutsideCruiseWeek-switch',
            title: 'Time Markers Outside Cruise Week',
            description:
              'Show "Now" and "Soon" markers on schedule cards even when the current date is outside the cruise week (e.g. during Preregistration). When off, these markers only appear during the actual cruise.',
          },
          {id: 'timeZoneLabels', title: 'Timezone Labels', keywords: 'offset abbreviation gmt utc'},
          {
            id: 'eventsShowJoinedLfgs-switch',
            title: 'Show Joined LFGs',
            description:
              'Display community-created Looking For Group events that you have joined in the Schedule screen along with Official and Shadow Cruise events. These can always be viewed under the LFG tab of this app.',
          },
          {
            id: 'eventsShowOpenLfgs-switch',
            title: 'Show Open LFGs',
            description:
              'Display community-created Looking For Group events that are open to you in the Schedule screen along with Official and Shadow Cruise events. These can always be viewed under the LFG tab of this app.',
          },
          {
            id: 'overlapExcludeDurationHours-slider',
            title: 'Exclude Long Events from Overlap',
            description:
              'Events with a duration equal to or longer than this value (in hours) will be excluded from the overlap list. Set to 0 to show all overlapping events regardless of duration.',
          },
          {
            id: 'overlapOnlyYourEvents-switch',
            title: 'Show Only Your Events by Default',
            description:
              'Start the Overlapping Events screen showing only events you have joined, own, or favorited. A temporary toggle is available in the header.',
            section: 'Overlapping Events',
          },
          {id: 'overlapView', title: 'Overlapping View', keywords: 'list planner'},
        ],
      },
      {
        title: 'Share Settings',
        description: 'Settings for sharing content with other users and apps.',
        path: AppPaths.shareSettings(),
        settings: [
          {
            id: 'shareOpensSheet-switch',
            title: 'Use Advanced Sharing by Default',
            description:
              'Tapping any Share button opens the advanced share sheet instead of sharing the link to other apps.',
          },
        ],
      },
      {
        title: 'Today Settings',
        description: 'Choose which cards appear on the Today screen.',
        path: AppPaths.todaySettings(),
        keywords: 'home',
        settings: [
          ...TODAY_CARDS.map(card => ({
            id: `todayCard-${card.key}-switch`,
            title: card.title,
            description: card.description,
            section: 'Cards',
          })),
          {
            id: 'todayCard-welcomeAboard-switch',
            title: 'Welcome Aboard',
            description: 'The introduction to the app, shown once registration is open.',
            section: 'Cards',
          },
          {
            id: 'todayCard-timezoneWarning-switch',
            title: 'Time Zone Warnings',
            description:
              'Warn when this device and the server are in different time zones. Also on the Time settings screen.',
          },
          {
            id: 'todayCard-maintenanceWarning-switch',
            title: 'Maintenance Mode Warning',
            description:
              'Show the banner when the server has a minimum access level restriction. Also on the Cruise Settings screen.',
          },
        ],
      },
    ],
  },
  {
    title: 'Troubleshooting',
    pages: [
      {
        title: 'Logging',
        description: 'Configure app logging and export log files.',
        path: AppPaths.loggingSettings(),
        keywords: 'debug view download clear logs',
        settings: [{id: 'logLevel', title: 'Log Level', keywords: 'debug info warn error verbose'}],
      },
      {
        title: 'Time',
        description: 'Clock and time settings for this app.',
        path: AppPaths.timeSettings(),
        settings: [
          {
            id: 'silenceTimezoneWarnings-switch',
            title: 'Silence Timezone Warnings',
            description: 'Hide the time zone and device clock warnings throughout the app.',
          },
          {
            id: 'forceShowTimezoneWarning-switch',
            title: 'Force Show Timezone Warning',
            description: 'Always show the timezone warning throughout schedule, event, LFG, and private event screens.',
            developer: true,
          },
        ],
      },
      {
        title: 'Cruise Settings',
        description: 'Settings for the cruise.',
        path: AppPaths.cruiseSettings(),
        keywords: 'voyage embarkation start date reload from server',
        settings: [
          {title: 'Ship'},
          {title: 'Cruise Length (in days)'},
          {title: 'Port Time Zone ID'},
          {title: 'Sched Base Url'},
          {title: 'Sched API Key'},
          {id: 'preRegistration', title: 'Pre-Registration'},
          {
            id: 'dismissMinAccessWarning-switch',
            title: 'Hide Maintenance Mode Warning',
            description: 'Hide the banner shown when the server has a minimum access level restriction.',
          },
        ],
      },
      {
        title: 'Manage Features',
        description: 'Show server feature state and manage experiments.',
        path: AppPaths.featureSettings(),
        keywords: 'disabled',
        settings: [
          {
            id: 'enableExperiments-switch',
            title: 'Enable Experiments',
            description:
              'Enable experimental features in this app that are not yet ready for general consumption. This will almost certainly void your non-existent warranty.',
            keywords: 'beta',
          },
        ],
      },
      {
        title: 'Query Client',
        description: 'Settings for the Twitarr API client.',
        path: AppPaths.querySettings(),
        keywords: 'clear query image cache storage network',
        settings: [
          {
            id: 'pendingContentEnabled-switch',
            title: 'Queue When Offline',
            description:
              'When Twitarr cannot be reached, offer to queue new content and send it automatically once the server is back, or to save it as a draft. Turn this off if queued content is misbehaving: saving will simply fail while offline. Turning it off discards anything waiting to be sent. Drafts are kept.',
            keywords: 'outbox pending',
          },
          {
            id: 'queryPageSize-slider',
            title: 'Page Size',
            description: 'Number of results in each page of paginated responses.',
            developer: true,
          },
          {
            id: 'queryRetry-slider',
            title: 'Retries',
            description: 'Number of retry attempts to make if a query fails. Client errors (4XX) are never retried.',
            developer: true,
          },
          {
            id: 'queryDisruptionThreshold-slider',
            title: 'Disruption Threshold',
            description:
              'Number of failed query attempts before the server is considered disrupted, disabling future automatic queries. Client errors (4XX) do not count.',
            developer: true,
          },
          {
            id: 'queryStaleTime-slider',
            title: 'Stale Time',
            description:
              'Amount of time for query response data to be considered fresh before automatically refreshed.',
            developer: true,
          },
          {
            id: 'queryCacheTime-slider',
            title: 'Cache Time',
            description: 'Amount of time for query response data to be cached.',
            developer: true,
          },
          {
            id: 'queryImageStaleTime-slider',
            title: 'Image Stale Time',
            description:
              'Amount of time for image response data to be considered fresh before automatically refreshed.',
            developer: true,
          },
          {
            id: 'queryMutationTimeout-slider',
            title: 'Mutation Timeout',
            description:
              'Amount of time to wait for a write request (post, edit, delete) to complete before giving up.',
            developer: true,
          },
        ],
      },
      {
        title: 'About',
        description: 'Show version information about this app and your device.',
        path: AppPaths.aboutSettings(),
        keywords: 'build number device id',
      },
    ],
  },
  {
    title: 'Developers',
    developer: true,
    pages: [
      {title: 'Errors', description: 'Generate test error messages.', path: AppPaths.testError()},
      {
        title: 'Form Gallery',
        description: 'Preview every form field to check layout and spacing.',
        path: AppPaths.formGallery(),
      },
      {
        title: 'Text Gallery',
        description: 'Preview every text style at the chosen text size.',
        path: AppPaths.textGallery(),
      },
      {
        title: 'Today Card Gallery',
        description: 'Preview every Today card layout to check spacing.',
        path: AppPaths.todayCardGallery(),
      },
      {
        title: 'Sockets',
        description: 'Manage websocket internals.',
        path: AppPaths.socketSettings(),
        settings: [
          {
            id: 'enableNotificationSocket-switch',
            title: 'Enable',
            description:
              'Used for general purpose notifications across all app features. Not used for background connection.',
            section: 'Notification Socket',
          },
          {
            id: 'enableFezSocket-switch',
            title: 'Enable',
            description:
              'Opened when a fez is loaded. Provides membership change messages in addition to content updates.',
            section: 'Fez Socket',
          },
        ],
      },
      {
        title: 'Checkpoints',
        description: 'Preview each of the checkpoint screens.',
        path: AppPaths.checkpointSetting(),
      },
      {title: 'Out-of-box Experience', description: 'Internal OOBE information.', path: AppPaths.oobeSettings()},
    ],
  },
  {
    title: 'Account',
    searchOnly: true,
    signedIn: true,
    pages: [
      {
        title: 'Account Management',
        description: 'Manage your account and log out.',
        path: AppPaths.accountManagement(),
        keywords: 'logout sign out signout',
      },
      {title: 'Change Username', description: 'Change the name on your account.', path: AppPaths.changeUsername()},
      {title: 'Change Password', description: 'Change the password of your account.', path: AppPaths.changePassword()},
      {
        title: 'Create Alt Account',
        description: 'Create another account linked to yours.',
        path: AppPaths.createAltAccount(),
        keywords: 'alternate second',
      },
    ],
  },
];

/** What decides which pages and settings exist for the user right now. */
export interface SettingsViewer {
  developer: boolean;
  signedIn: boolean;
  platform: 'android' | 'ios';
}

/** Whether the viewer can see something meant for `audience`. */
const isVisibleTo = (audience: SettingsAudience, viewer: SettingsViewer): boolean =>
  (!audience.developer || viewer.developer) &&
  (!audience.signedIn || viewer.signedIn) &&
  (!audience.platform || audience.platform === viewer.platform);

/** The catalog without anything the viewer can't see. */
export const visibleSettings = (viewer: SettingsViewer): SettingsGroup[] =>
  SETTINGS_CATALOG.filter(group => isVisibleTo(group, viewer)).map(group => ({
    ...group,
    pages: group.pages
      .filter(page => isVisibleTo(page, viewer))
      .map(page => ({...page, settings: page.settings?.filter(setting => isVisibleTo(setting, viewer))})),
  }));
