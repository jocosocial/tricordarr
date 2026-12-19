import {
  EVENT_FEEDBACK_EVENTLIST_ENDPOINT,
  getEventFeedbackByIdEndpoint,
  getEventFeedbackByUidEndpoint,
} from '#src/Queries/EventFeedback/EventFeedbackCacheKeys';
import {type TokenAuthQueryOptionsType, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type EventFeedbackReport,
  EventFeedbackReportSchema,
  type EventFeedbackSelectionData,
  EventFeedbackSelectionDataSchema,
} from '#src/Structs/ControllerStructs';
import type {EventListFeedbackQuery} from '#src/Structs/QueryStructs';

/**
 * Eligible shadow/workshop events the current user can report on.
 * Optional `room` fills `matchingRoom` via a location prefix filter.
 */
export const useEventFeedbackEventListQuery = (
  room?: string,
  options: TokenAuthQueryOptionsType<EventFeedbackSelectionData> = {},
) => {
  const queryParams: EventListFeedbackQuery | undefined = room ? {room} : undefined;
  return useTokenAuthQuery<EventFeedbackSelectionData>(
    EVENT_FEEDBACK_EVENTLIST_ENDPOINT,
    {...options, schema: EventFeedbackSelectionDataSchema},
    queryParams,
  );
};

/**
 * Existing feedback for the current user by Sched ICS UID, or an empty prefilled report.
 */
export const useEventFeedbackByUidQuery = (
  {eventUID}: {eventUID: string},
  options: TokenAuthQueryOptionsType<EventFeedbackReport> = {},
) => {
  return useTokenAuthQuery<EventFeedbackReport>(getEventFeedbackByUidEndpoint(eventUID), {
    ...options,
    schema: EventFeedbackReportSchema,
  });
};

/**
 * Existing feedback for the current user by Twitarr event ID. 204 when none exists.
 */
export const useEventFeedbackByIdQuery = (
  {eventID}: {eventID: string},
  options: TokenAuthQueryOptionsType<EventFeedbackReport> = {},
) => {
  return useTokenAuthQuery<EventFeedbackReport>(getEventFeedbackByIdEndpoint(eventID), {
    ...options,
    schema: EventFeedbackReportSchema,
  });
};
