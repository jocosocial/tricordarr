import {z} from 'zod';

import {EVENT_LIST_ENDPOINT, getEventEndpoint} from '#src/Queries/Events/EventCacheKeys';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {type EventData, EventDataSchema} from '#src/Structs/ControllerStructs';
import type {EventsQuery} from '#src/Structs/QueryStructs';

type EventsQueryOpenOptions = Omit<Parameters<typeof useOpenQuery<EventData[]>>[1], 'schema'>;

interface EventsQueryOptions {
  cruiseDay?: number;
  day?: string;
  date?: Date;
  time?: Date;
  eventType?: 'official' | 'shadow';
  search?: string;
  location?: string;
  dayplanner?: boolean;
  /**
   * Shutternaut-only filter. True returns events with at least one photographer; false returns events
   * flagged as needing one that nobody has taken. The server rejects either for other users.
   */
  hasPhotographer?: boolean;
  options?: EventsQueryOpenOptions;
}

/**
 * List/search the public schedule. Swiftarr GETs are flex routes (optional auth), so this uses
 * `useOpenQuery`. `isFavorite` on each result is `false` for a logged-out request, and the
 * `dayplanner` param's personalized fields require a token; callers must hide/gate the UI that
 * would need those while logged out (see ScheduleDayScreen's LFG/personal-event/day-planner bits).
 * `hasPhotographer` is sent whenever it is defined, since `false` is its own filter.
 */
export const useEventsQuery = ({
  cruiseDay,
  day,
  date,
  time,
  eventType,
  search,
  location,
  dayplanner,
  hasPhotographer,
  options,
}: EventsQueryOptions) => {
  const queryParams: EventsQuery = {
    ...(cruiseDay !== undefined && {cruiseday: cruiseDay}),
    ...(day && {day: day}),
    ...(date && {date: date.toISOString()}),
    ...(time && {time: time.toISOString()}),
    ...(eventType && {type: eventType}),
    ...(search && {search: search}),
    ...(location && {location: location}),
    ...(dayplanner && {dayplanner: true}),
    ...(hasPhotographer !== undefined && {hasPhotographer: hasPhotographer}),
  };
  return useOpenQuery<EventData[]>(EVENT_LIST_ENDPOINT, {...options, schema: z.array(EventDataSchema)}, queryParams);
};

/**
 * Single event. Flex auth, same as useEventsQuery.
 */
export const useEventQuery = ({eventID}: {eventID: string}) => {
  return useOpenQuery<EventData>(getEventEndpoint(eventID), {schema: EventDataSchema});
};
