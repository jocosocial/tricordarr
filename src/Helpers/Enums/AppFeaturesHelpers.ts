import {SwiftarrClientApp, SwiftarrFeature} from '#src/Enums/AppFeatures';

/**
 * Display helpers for Swiftarr client apps.
 */
export const SwiftarrClientAppHelpers = {
  /**
   * Consumer-friendly name for a client app in admin UI.
   */
  getLabel: (app: SwiftarrClientApp | string): string => {
    switch (app) {
      case SwiftarrClientApp.swiftarr:
        return 'Swiftarr Web';
      case SwiftarrClientApp.tricordarr:
        return 'Tricordarr';
      case SwiftarrClientApp.kraken:
        return 'Kraken';
      case SwiftarrClientApp.cruisemonkey:
        return 'Cruise Monkey';
      case SwiftarrClientApp.rainbowmonkey:
        return 'Rainbow Monkey';
      case SwiftarrClientApp.tacobarr:
        return 'TacoBarr';
      case SwiftarrClientApp.all:
        return 'All Clients';
      default:
        return app;
    }
  },
} as const;

/**
 * Labels and descriptions for Swiftarr features.
 */
export const SwiftarrFeatureHelpers = {
  /**
   * Consumer-friendly name for a feature in admin UI.
   */
  getLabel: (feature: SwiftarrFeature | string): string => {
    switch (feature) {
      case SwiftarrFeature.tweets:
        return 'Tweets';
      case SwiftarrFeature.forums:
        return 'Forums';
      case SwiftarrFeature.seamail:
        return 'Seamail';
      case SwiftarrFeature.schedule:
        return 'Schedule';
      case SwiftarrFeature.friendlyfez:
        return 'Looking For Group';
      case SwiftarrFeature.karaoke:
        return 'Karaoke';
      case SwiftarrFeature.microkaraoke:
        return 'Micro Karaoke';
      case SwiftarrFeature.gameslist:
        return 'Board Games';
      case SwiftarrFeature.images:
        return 'Images';
      case SwiftarrFeature.users:
        return 'Users';
      case SwiftarrFeature.phone:
        return 'KrakenTalk';
      case SwiftarrFeature.directphone:
        return 'Direct Phone';
      case SwiftarrFeature.photostream:
        return 'Photostream';
      case SwiftarrFeature.performers:
        return 'Performers';
      case SwiftarrFeature.personalevents:
        return 'Personal Events';
      case SwiftarrFeature.registration:
        return 'Registration';
      case SwiftarrFeature.hunts:
        return 'Puzzle Hunts';
      case SwiftarrFeature.eventFeedback:
        return 'Event Feedback';
      case SwiftarrFeature.quartermaster:
        return 'Quartermaster';
      case SwiftarrFeature.notificationLog:
        return 'Notification Log';
      case SwiftarrFeature.communitySupport:
        return 'Community Support';
      case SwiftarrFeature.all:
        return 'All Features';
      default:
        return feature;
    }
  },

  /**
   * Short description of what disabling this feature does.
   */
  getDescription: (feature: SwiftarrFeature | string): string => {
    switch (feature) {
      case SwiftarrFeature.all:
        return 'Disable every feature for the selected client(s).';
      case SwiftarrFeature.tweets:
        return 'The tweet / twarrt stream.';
      case SwiftarrFeature.forums:
        return 'Forum categories, threads, and posts.';
      case SwiftarrFeature.seamail:
        return 'Private messaging.';
      case SwiftarrFeature.schedule:
        return 'Official events and the calendar.';
      case SwiftarrFeature.friendlyfez:
        return 'Looking For Group events.';
      case SwiftarrFeature.karaoke:
        return 'Karaoke song list and performances.';
      case SwiftarrFeature.microkaraoke:
        return 'Micro Karaoke clips and songs.';
      case SwiftarrFeature.gameslist:
        return 'Board game catalog.';
      case SwiftarrFeature.images:
        return 'Image upload and display.';
      case SwiftarrFeature.users:
        return 'User directory and profiles.';
      case SwiftarrFeature.phone:
        return 'On-board voice calls.';
      case SwiftarrFeature.directphone:
        return 'Direct (non-server) phone calls.';
      case SwiftarrFeature.photostream:
        return 'Photostream uploads and feed.';
      case SwiftarrFeature.performers:
        return 'Official and shadow performers.';
      case SwiftarrFeature.personalevents:
        return 'Personal events and the day planner.';
      case SwiftarrFeature.registration:
        return 'New account creation.';
      case SwiftarrFeature.hunts:
        return 'Puzzle hunts and quizzes.';
      case SwiftarrFeature.eventFeedback:
        return 'Shadow event host feedback form.';
      case SwiftarrFeature.quartermaster:
        return 'Have / need item board.';
      case SwiftarrFeature.notificationLog:
        return "Web UI page showing a user's notification history.";
      case SwiftarrFeature.communitySupport:
        return 'Community Support reports, private forum, and shared mailbox.';
      default:
        return '';
    }
  },
} as const;
