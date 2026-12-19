import {joinUrl} from '#src/Libraries/UrlParser';

/**
 * Builds the https URL of a user's Day Planner calendar feed on the Swiftarr site. Calendar apps
 * authenticate to it with HTTP Basic using the user's own username and password.
 *
 * @param serverUrl Server base URL, without the API prefix.
 * @param username The user whose Day Planner the feed serves. Swiftarr rejects any other user.
 */
export const getDayPlannerFeedUrl = (serverUrl: string, username: string): string =>
  joinUrl(serverUrl, 'dayplanner', encodeURIComponent(username), 'jocoDayPlanner.ics');

/**
 * Swaps the http(s) scheme of a URL for webcal so the OS opens its calendar subscription flow
 * instead of downloading the file once. A URL that is not http(s) is returned unchanged.
 */
export const toWebcalUrl = (url: string): string => url.replace(/^https?:\/\//i, 'webcal://');
