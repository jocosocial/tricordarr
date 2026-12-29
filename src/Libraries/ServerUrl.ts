import URLParse from 'url-parse';
import isIP from 'validator/lib/isIP';
import isURL from 'validator/lib/isURL';

/**
 * Canonical form of a server URL, used wherever one identifies an Account, Session or ServerProfile:
 * lowercase scheme and host, port kept unless it is the scheme default, no path, no trailing slash.
 * Input that does not parse as an absolute URL comes back trimmed of trailing slashes only.
 */
export const normalizeServerUrl = (url: string): string => {
  const trimmed = url.trim();
  const parsed = new URLParse(trimmed);
  if (!parsed.protocol || !parsed.host) {
    return trimmed.replace(/\/+$/, '');
  }
  return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}`;
};

/**
 * The full URL meant by a hand-typed server address: whitespace (including any a keyboard or a paste put inside it)
 * is removed, and an address with no scheme gets `https://`.
 */
export const completeServerUrl = (input: string): string => {
  const compact = input.replace(/[\s\u200B]/g, '');
  if (!compact) {
    return '';
  }
  return compact.includes('://') ? compact : `https://${compact}`;
};

/** The lowercase scheme and host of a completed URL, or undefined when it can't be a server's address. */
export const parseServerUrl = (url: string): {scheme: string; host: string} | undefined => {
  const isHttpUrl = isURL(url, {
    protocols: ['http', 'https'],
    require_protocol: true,
    require_tld: false,
    disallow_auth: true,
  });
  if (!isHttpUrl) {
    return undefined;
  }
  const {protocol, hostname} = new URLParse(url);
  const host = hostname.toLowerCase();
  // A single word is far more likely to be an unfinished address than a server.
  const isComplete = host.startsWith('[') || host.includes('.') || host === 'localhost';
  return isComplete ? {scheme: protocol.slice(0, -1).toLowerCase(), host} : undefined;
};

/**
 * Whether the native network config lets the app talk plain http to this host. Must square with
 * network_security_config.xml (Android, per build type) and NSAppTransportSecurity in Info.plist (iOS, which only
 * exempts local-network targets).
 */
export const isCleartextPermitted = (host: string, build: {isIOS: boolean; isDev: boolean}): boolean => {
  if (!build.isIOS) {
    return build.isDev;
  }
  // An IPv6 host is bracketed in a URL.
  const isIPAddress = isIP(host.replace('[', '').replace(']', ''));
  return isIPAddress || host === 'localhost' || host.endsWith('.local');
};

/**
 * Compact "host" form of a server URL for list rows (no scheme).
 */
export const serverUrlHost = (url: string): string => url.replace(/^https?:\/\//, '');

/** An invisible character that text may wrap at. */
const ZERO_WIDTH_SPACE = '\u200B';

/**
 * `serverUrlHost` for a narrow space: it can wrap after each dot, where text otherwise breaks a long name in the middle
 * of a word. Only for display, since the result is not the same string as the host.
 */
export const wrappableServerUrlHost = (url: string): string =>
  serverUrlHost(url).split('.').join(`.${ZERO_WIDTH_SPACE}`);
