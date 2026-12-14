/**
 * A notification belongs to the account it was delivered for, which may not be the active one by
 * the time it is tapped. The native side marks each notification's deep link with that account
 * (`tricordarr://seamail/<id>?account=<accountID>`); these helpers read and remove the marker,
 * and hold a link across the session switch it causes. Universal links for a server other than the
 * active one are held the same way, keyed by server since no account has been chosen yet. A link that arrives
 * before first-run setup is done is held for the first session setup creates.
 */
import {normalizeServerUrl} from '#src/Libraries/ServerUrl';

const ACCOUNT_PARAM = 'account';

const accountParamPattern = new RegExp(`([?&])${ACCOUNT_PARAM}=([^&#]*)(&?)`);

/**
 * The account a link is addressed to, or undefined if it does not name one.
 */
export const getLinkAccountID = (url: string): string | undefined => {
  const match = accountParamPattern.exec(url);
  return match?.[2] ? decodeURIComponent(match[2]) : undefined;
};

/**
 * The link (or path) without its account marker, leaving any other query parameters in place.
 */
export const stripLinkAccount = (url: string): string =>
  url.replace(accountParamPattern, (_match, lead: string, _id: string, trail: string) => (trail ? lead : ''));

/**
 * Whether a link is addressed to an account other than the active one, and so must not be routed
 * in the current session.
 */
export const isOtherAccountLink = (url: string, currentAccountID?: string | null): boolean => {
  const accountID = getLinkAccountID(url);
  return accountID !== undefined && accountID !== currentAccountID;
};

/**
 * What a held link is waiting for: a particular account (notification taps) or any session on a
 * server (universal links, which cannot name an account before the user chooses one).
 */
type PendingLinkTarget = {accountID: string} | {serverUrl: string};

interface PendingLink<Target = PendingLinkTarget> {
  target: Target;
  url: string;
  stashedAt: number;
  ttlMs: number;
}

/**
 * How long a held link stays valid. A login the user backed out of must not leave a link armed for
 * a later manual switch.
 */
export const PENDING_LINK_TTL_MS = 10 * 60 * 1000;

/**
 * How long a link held for the end of first-run setup stays valid. Setup is slow (choosing a server,
 * registering or signing in), so this is longer than for a switch, but not forever.
 */
export const PENDING_SETUP_LINK_TTL_MS = 60 * 60 * 1000;

/**
 * The link held for a session switch. Separate from the one held for the end of setup (`pendingSetupLink`), so
 * neither can overwrite, expire or replay the other: a switch that does not happen clears only this slot.
 */
let pendingLink: PendingLink | undefined;

/** The link held for the end of first-run setup, whichever session setup creates. */
let pendingSetupLink: PendingLink<{afterSetup: true}> | undefined;

/**
 * Hold a link until its account is the active one. Switching accounts remounts everything under
 * SessionBoundaryProvider, so this lives at module scope to survive it.
 */
export const stashAccountLink = (accountID: string, url: string): void => {
  pendingLink = {target: {accountID}, url, stashedAt: Date.now(), ttlMs: PENDING_LINK_TTL_MS};
};

/**
 * Hold a link until a session on the given server is the active one, whichever account that is.
 */
export const stashServerLink = (serverUrl: string, url: string): void => {
  pendingLink = {
    target: {serverUrl: normalizeServerUrl(serverUrl)},
    url,
    stashedAt: Date.now(),
    ttlMs: PENDING_LINK_TTL_MS,
  };
};

/**
 * Hold a link that arrived before first-run setup finished, to open in the first session setup
 * creates. Opening it earlier would navigate underneath the setup flow with no session behind it.
 */
export const stashSetupLink = (url: string): void => {
  pendingSetupLink = {target: {afterSetup: true}, url, stashedAt: Date.now(), ttlMs: PENDING_SETUP_LINK_TTL_MS};
};

/**
 * Take (and clear) the link held for a switch if it is for the given session and has not expired. A link held
 * for any other account or server is dropped: the switch it was waiting for did not happen. The link held for
 * the end of setup is not touched (see `consumeSetupLink`).
 */
export const consumeAccountLink = (session: {accountID?: string | null; serverUrl?: string}): string | undefined => {
  const link = pendingLink;
  pendingLink = undefined;
  if (!link || Date.now() - link.stashedAt > link.ttlMs) {
    return undefined;
  }
  const {target} = link;
  const matches =
    'accountID' in target
      ? target.accountID === session.accountID
      : session.serverUrl !== undefined && target.serverUrl === normalizeServerUrl(session.serverUrl);
  return matches ? link.url : undefined;
};

/**
 * Take (and clear) the link held for the end of setup, if it has not expired. Call it once setup is done, in the
 * first session it created. It does not touch a link held for a switch.
 */
export const consumeSetupLink = (): string | undefined => {
  const link = pendingSetupLink;
  pendingSetupLink = undefined;
  return link && Date.now() - link.stashedAt <= link.ttlMs ? link.url : undefined;
};

/**
 * Forget the link held for a switch, for a switch that did not go through. The link held for the end of setup stays.
 */
export const clearAccountLink = (): void => {
  pendingLink = undefined;
};
