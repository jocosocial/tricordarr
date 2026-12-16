import type {TokenStringData} from '#src/Structs/ControllerStructs';

/**
 * A sign-in that has authenticated but is waiting on the user, such as a fresh registration held on the recovery key
 * screen until they acknowledge saving the key. It holds the recovery key too, which is as secret as the token: it
 * resets the account's password.
 */
export interface PendingSignIn {
  token: TokenStringData;
  siteCookie: string | null;
  /** The new account's recovery key, shown once on the recovery key screen. */
  recoveryKey: string;
  /** The new account's username, shown beside its recovery key. */
  username: string;
}

/**
 * In-memory only, and never persisted or put in a route param: it holds a session token, which must not end up in
 * a URL, a navigation state dump or the query cache that is written to storage.
 */
const pendingSignIns = new Map<string, PendingSignIn>();
let nextPendingSignInID = 0;

/**
 * Holds a pending sign-in until it is taken, and returns the ID a route param can carry in its place.
 */
export const stashPendingSignIn = (pending: PendingSignIn): string => {
  nextPendingSignInID += 1;
  const id = String(nextPendingSignInID);
  pendingSignIns.set(id, pending);
  return id;
};

/**
 * The pending sign-in held under `id`, left in place so a repeat attempt after a failed sign-in can retry.
 */
export const getPendingSignIn = (id: string | undefined): PendingSignIn | undefined =>
  id === undefined ? undefined : pendingSignIns.get(id);

/**
 * Forgets a pending sign-in once it has been committed or abandoned.
 */
export const clearPendingSignIn = (id: string | undefined): void => {
  if (id !== undefined) {
    pendingSignIns.delete(id);
  }
};
