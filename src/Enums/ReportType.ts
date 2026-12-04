/**
 * The type of entity being reported. Matches Swiftarr's `ReportType`.
 * Distinct from `ReportContentType`, which is the URL path used when filing a report.
 * https://github.com/jocosocial/swiftarr/blob/master/Sources/swiftarr/Enumerations/ReportType.swift
 */
export enum ReportType {
  forum = 'forum',
  forumPost = 'forumPost',
  twarrt = 'twarrt',
  userProfile = 'userProfile',
  fez = 'fez',
  fezPost = 'fezPost',
  mkSong = 'mkSong',
  mkSongSnippet = 'mkSongSnippet',
  streamPhoto = 'streamPhoto',
  privateEvent = 'privateEvent',
  quartermasterItem = 'quartermasterItem',
}
