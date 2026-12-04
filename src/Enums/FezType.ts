/**
 * Lifted from https://github.com/jocosocial/swiftarr/blob/master/Sources/App/Enumerations/FezType.swift
 * These have to stay lower-case in the values since those are what get POST'd to the server.
 */
export enum FezType {
  announcement = 'announcement',
  /// A closed chat. Participants are set at creation and can't be changed. No location, start/end time, or capacity. Not moderated.
  closed = 'closed',
  /// An open chat. Participants can be added/removed after creation *and your UI should make this clear*. No location, start/end time, or capacity.
  open = 'open',
  /// Some type of activity.
  activity = 'activity',
  /// A dining LFG.
  dining = 'dining',
  /// A gaming LFG.
  gaming = 'gaming',
  /// A general meetup.
  meetup = 'meetup',
  /// A music-related LFG.
  music = 'music',
  /// Some other type of LFG.
  other = 'other',
  /// A shore excursion LFG.
  shore = 'shore',
  /// A personal calendar event. Has a location and start/end time, but no participants and no chat. Operates just like an event in your phone's Calendar app.
  personalEvent = 'personalEvent',
  /// A calendar event where the owner can add other users (like an open chat), but should display the event's location and time. No capacity.
  /// Unlike LFGs, there's no searching for events you don't belong to.
  privateEvent = 'privateEvent',
}

export enum FezChatCategory {
  seamail = 'seamail',
  privateEvent = 'privateEvent',
  lfg = 'lfg',
}
