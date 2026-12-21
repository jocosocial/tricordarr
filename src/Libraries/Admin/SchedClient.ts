import {parseSchedSessionExport} from '#src/Libraries/Admin/SchedSessionExport';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('SchedClient.ts');

/**
 * A failure talking to sched.com. The message is safe to show and log: it never contains the request
 * URL or the API key, because the URL carries the key as a query parameter.
 */
export class SchedClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SchedClientError';
  }
}

/**
 * Sched's site sits behind a filter that rejects some non-browser clients, and Swiftarr sends the same
 * browser User-Agent for its own requests.
 */
const SCHED_USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * Joins a Sched base URL and a path. Returns undefined when the base is blank or not an http(s) URL.
 */
const buildSchedUrl = (baseUrl: string, path: string): URL | undefined => {
  const base = baseUrl.trim().replace(/\/+$/, '');
  if (!base) {
    return undefined;
  }
  try {
    const url = new URL(`${base}/${path}`);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Hides the API key in text bound for the log: the `api_key` query parameter, and the key itself wherever
 * it appears (an error body can echo it back).
 */
const redact = (text: string, apiKey?: string): string => {
  let redacted = text.replace(/api_key=[^&\s"']*/g, 'api_key=REDACTED');
  if (apiKey) {
    redacted = redacted.split(apiKey).join('REDACTED');
  }
  return redacted;
};

/**
 * GETs a URL as text. Plain `fetch`, not the app's axios client, so no interceptor ever sees the URL. The
 * request and response are written to the debug log with the API key redacted. Every failure is rethrown as a
 * SchedClientError without the URL.
 */
const getText = async (url: URL, what: string, apiKey?: string): Promise<string> => {
  const loggedUrl = redact(url.toString(), apiKey);
  logger.debug(`Sched ${what} request: GET ${loggedUrl}`);
  let response: Response;
  try {
    response = await fetch(url.toString(), {headers: {'User-Agent': SCHED_USER_AGENT}});
  } catch (error) {
    logger.debug(`Sched ${what} request to ${loggedUrl} failed before a response: ${redact(String(error), apiKey)}`);
    throw new SchedClientError('Could not reach sched.com. Check this device\u2019s connection.');
  }
  logger.debug(
    `Sched ${what} response: ${response.status} ${response.statusText}, ` +
      `content-type ${response.headers.get('content-type')}, server ${response.headers.get('server')}`,
  );
  if (!response.ok) {
    try {
      const body = redact(await response.text(), apiKey);
      logger.debug(`Sched ${what} error body: ${body.slice(0, 500)}`);
    } catch {
      logger.debug(`Sched ${what} error body could not be read.`);
    }
    throw new SchedClientError(`Sched ${what} request failed with status ${response.status}.`);
  }
  try {
    return await response.text();
  } catch {
    throw new SchedClientError(`Could not read the Sched ${what} response.`);
  }
};

/**
 * Gets every session from the Sched API (`session/export`), the same data Swiftarr's own fetch gets. Sched
 * reports errors such as a bad API key as a plain-text `ERR: ...` body with a 200 status, so that is checked
 * before parsing.
 *
 * @param baseUrl The cruise's Sched site, e.g. `https://jococruise2026.sched.com`.
 * @param apiKey The admin's Sched API key.
 * @returns The raw session objects, ready to upload to Swiftarr.
 */
export const fetchSchedSessions = async ({baseUrl, apiKey}: {baseUrl: string; apiKey: string}): Promise<unknown[]> => {
  const url = buildSchedUrl(baseUrl, 'api/session/export');
  if (!url) {
    throw new SchedClientError('The Sched base URL is not a valid web address.');
  }
  if (!apiKey.trim()) {
    throw new SchedClientError('No Sched API key is stored on this device.');
  }
  url.searchParams.set('api_key', apiKey.trim());
  url.searchParams.set('format', 'json');
  const body = (await getText(url, 'API', apiKey.trim())).trim();
  if (body.startsWith('ERR:')) {
    throw new SchedClientError(`Sched API returned an error: ${body.slice(0, 200)}`);
  }
  const sessions = parseSchedSessionExport(body);
  if (!sessions) {
    throw new SchedClientError('Sched did not return a list of sessions.');
  }
  return sessions;
};

/**
 * Gets every venue from the Sched API (`venue/list`), the same data Swiftarr's own fetch gets. Errors come back
 * the same way as for sessions, as an `ERR: ...` body with a 200 status.
 *
 * @param baseUrl The cruise's Sched site, e.g. `https://jococruise2026.sched.com`.
 * @param apiKey The admin's Sched API key.
 * @returns The raw venue objects, ready to upload to Swiftarr.
 */
export const fetchSchedVenues = async ({baseUrl, apiKey}: {baseUrl: string; apiKey: string}): Promise<unknown[]> => {
  const url = buildSchedUrl(baseUrl, 'api/venue/list');
  if (!url) {
    throw new SchedClientError('The Sched base URL is not a valid web address.');
  }
  if (!apiKey.trim()) {
    throw new SchedClientError('No Sched API key is stored on this device.');
  }
  url.searchParams.set('api_key', apiKey.trim());
  url.searchParams.set('format', 'json');
  const body = (await getText(url, 'API', apiKey.trim())).trim();
  if (body.startsWith('ERR:')) {
    throw new SchedClientError(`Sched API returned an error: ${body.slice(0, 200)}`);
  }
  const venues = parseSchedSessionExport(body);
  if (!venues?.length) {
    throw new SchedClientError('Sched did not return a list of venues.');
  }
  return venues;
};

/**
 * Gets the schedule as an iCalendar file (`all.ics`) from the Sched site. Needs no API key.
 *
 * @deprecated Sched serves `all.ics` behind a Cloudflare security challenge that a plain HTTP request cannot
 * pass: it answers 403 with a "Security verification" page, whatever the User-Agent. Use `fetchSchedSessions`,
 * whose `/api/` endpoint is not challenged, or have the admin upload an `.ics` they downloaded in a browser.
 *
 * @param baseUrl The cruise's Sched site.
 * @returns The `.ics` text, ready to upload to Swiftarr.
 */
export const fetchSchedIcs = async ({baseUrl}: {baseUrl: string}): Promise<string> => {
  const url = buildSchedUrl(baseUrl, 'all.ics');
  if (!url) {
    throw new SchedClientError('The Sched base URL is not a valid web address.');
  }
  const body = await getText(url, 'calendar');
  if (!body.includes('BEGIN:VCALENDAR')) {
    throw new SchedClientError('Sched did not return a calendar file.');
  }
  return body;
};
