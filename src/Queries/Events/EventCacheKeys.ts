import type {QueryKey} from '@tanstack/react-query';

/** Endpoint, and so cache key prefix, of every event list and search. Does not match `/events/:id`. */
export const EVENT_LIST_ENDPOINT = '/events';

/** Endpoint, and so cache key prefix, of one event's detail query. */
export const getEventEndpoint = (eventID: string): string => `/events/${eventID}`;

/** Endpoint, and so cache key prefix, of the Shutternaut photography-coverage report. */
export const EVENT_PHOTOGRAPHER_REPORT_ENDPOINT = '/events/photographerreport';

/** Endpoint of the photographer report CSV download. */
export const EVENT_PHOTOGRAPHER_REPORT_DOWNLOAD_ENDPOINT = '/events/photographerreport/download';

/** Endpoint of one event's ICS calendar download. */
export const getEventIcsEndpoint = (eventID: string): string => `/events/${eventID}/calendarevent.ics`;

/**
 * React Query keys of the event caches. Invalidation is an escape hatch for rollback, desync and the
 * admin schedule upload: successful mutations go through `useEventCacheReducer`.
 *
 * @param eventID When set, also includes that event's detail query.
 */
export const getEventCacheKeys = ({eventID}: {eventID?: string} = {}): QueryKey[] => {
  const keys: QueryKey[] = [[EVENT_LIST_ENDPOINT]];
  if (eventID) {
    keys.push([getEventEndpoint(eventID)]);
  }
  return keys;
};
