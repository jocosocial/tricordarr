import type {UserHeader} from '#src/Structs/ControllerStructs';

/**
 * Joins user IDs into the single URL-safe string a route param carries (`initialUserIDs`), since a route
 * param must be a primitive. User IDs are UUIDs, so a comma never appears inside one.
 */
export const joinUserIDs = (userIDs: string[]): string => userIDs.join(',');

/**
 * Splits a route param made by `joinUserIDs` back into IDs. A missing or empty value is no users.
 */
export const splitUserIDs = (userIDs: string | undefined): string[] =>
  userIDs ? userIDs.split(',').filter(id => id.length > 0) : [];

/** The IDs of `headers`, joined for a route param. */
export const joinHeaderUserIDs = (headers: UserHeader[]): string => joinUserIDs(headers.map(h => h.userID));
