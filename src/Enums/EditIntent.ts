/**
 * Why the user opened a web UI edit form, from the `intent` URL query parameter. Matches
 * Swiftarr's `MessagePostContext.EditIntent`.
 */
export enum EditIntent {
  /** The user reached the edit form the ordinary way, from the content itself. */
  normal = 'normal',
  /** The user reached the edit form from a moderation view, and should be returned there. */
  modEdit = 'modEdit',
}
