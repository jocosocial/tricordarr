import type {QueryKey} from '@tanstack/react-query';

/** The two performer lists Swiftarr serves. */
export type PerformerType = 'official' | 'shadow';

/** Endpoint, and so cache key prefix, of the list of official performers. */
export const PERFORMER_OFFICIAL_ENDPOINT = '/performer/official';

/** Endpoint, and so cache key prefix, of the list of shadow performers. */
export const PERFORMER_SHADOW_ENDPOINT = '/performer/shadow';

/** Both performer list endpoints. */
export const PERFORMER_LIST_ENDPOINTS: readonly string[] = [PERFORMER_OFFICIAL_ENDPOINT, PERFORMER_SHADOW_ENDPOINT];

/** Keys of both performer lists, for a change that can touch either (a bulk import). */
export const getPerformerListCacheKeys = (): QueryKey[] => PERFORMER_LIST_ENDPOINTS.map(endpoint => [endpoint]);

/** Endpoint TwitarrTeam creates or updates any performer with. */
export const PERFORMER_ADMIN_UPSERT_ENDPOINT = '/admin/performer/upsert';

/** Endpoint TwitarrTeam deletes any performer with. */
export const getPerformerAdminEndpoint = (performerID: string): string => `/admin/performer/${performerID}`;

/** Endpoint, and so cache key prefix, of a performer list. */
export const getPerformerListEndpoint = (performerType: PerformerType): string => `/performer/${performerType}`;

/** Endpoint, and so cache key prefix, of the current user's own performer record. */
export const PERFORMER_SELF_ENDPOINT = '/performer/self';

/** Endpoint, and so cache key prefix, of one performer's detail query. */
export const getPerformerEndpoint = (performerID: string): string => `/performer/${performerID}`;

/** Endpoint of the performers linked to an event. */
export const getPerformerForEventEndpoint = (eventID: string): string => `/performer/forevent/${eventID}`;

/**
 * Whether `endpoint` is a performer detail query (`/performer/self` or `/performer/:id`) rather than a
 * list. The ID of a detail query is not known to a reducer that patches every performer's embedded data.
 */
export const isPerformerDetailEndpoint = (endpoint: string): boolean =>
  endpoint.startsWith('/performer/') && !PERFORMER_LIST_ENDPOINTS.includes(endpoint);
