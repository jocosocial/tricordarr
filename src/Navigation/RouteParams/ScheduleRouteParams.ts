import {z} from 'zod';

import {FezChatCategory} from '#src/Enums/FezType';
import {
  ElevationParams,
  ModerateIntentParams,
  NoDrawerParamsFields,
  uuidParam,
} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the schedule, event, seamail and photostream screens. See `CommonRouteParams.ts`. */

export const EventParamsSchema = z.object({eventID: uuidParam});
export const EventAddPerformerParamsSchema = EventParamsSchema;
export const EventPerformersManageParamsSchema = EventParamsSchema;
/** The day an event location's list starts at, beside the `location` of its path. */
export const EventLocationQuerySchema = z.object({cruiseDay: z.number().optional()});
export type EventLocationQuery = z.infer<typeof EventLocationQuerySchema>;
export const EventLocationParamsSchema = EventLocationQuerySchema.extend({location: z.string()});

/** The day's schedule, and what it opens with: a day and the personal filter. */
export const ScheduleDayParamsSchema = z.object({
  cruiseDay: z.number().optional(),
  setPersonalFilter: z.boolean().optional(),
  intent: z.string().optional(),
  ...NoDrawerParamsFields,
});
/** What the day schedule opens on. `intent` is a one-time timestamp, not part of where the screen is. */
export const ScheduleDayQuerySchema = ScheduleDayParamsSchema.omit({intent: true});
export type ScheduleDayQuery = z.infer<typeof ScheduleDayQuerySchema>;
export const ScheduleDayPlannerQuerySchema = z.object({cruiseDay: z.number().optional()});
export type ScheduleDayPlannerQuery = z.infer<typeof ScheduleDayPlannerQuerySchema>;
export const ScheduleDayPlannerParamsSchema = ScheduleDayPlannerQuerySchema;

/** Exactly one of `eventID` (an official or shadow event) and `fezID` (an LFG or private event) names the item. */
export const ScheduleOverlapQuerySchema = z.object({eventID: z.string().optional(), fezID: z.string().optional()});
export type ScheduleOverlapQuery = z.infer<typeof ScheduleOverlapQuerySchema>;
export const ScheduleOverlapParamsSchema = ScheduleOverlapQuerySchema;

export const PersonalEventParamsSchema = z.object({eventID: uuidParam});
export const PersonalEventEditParamsSchema = z.object({fezID: uuidParam, ...ModerateIntentParams});
/** The private event form's prefilled fields. It has no path params, so its query is all of its params. */
export const PersonalEventCreateQuerySchema = z.object({
  /** User IDs joined with `joinUserIDs`. */
  initialUserIDs: z.string().optional(),
  cruiseDay: z.number().optional(),
  /** An outbox item to reopen: the form is prefilled from it, and sending it removes it. */
  outboxID: z.string().optional(),
});
export type PersonalEventCreateQuery = z.infer<typeof PersonalEventCreateQuerySchema>;
export const PersonalEventCreateParamsSchema = PersonalEventCreateQuerySchema.optional();

/** The event feedback form, and the list of events a user can leave feedback for, which may start at a room. */
export const EventFeedbackSelectParamsSchema = z.object({room: z.string().optional()});
export const EventFeedbackFormParamsSchema = z.object({eventUID: z.string()});
export const EventHelpQuerySchema = z.object({mode: z.enum(['official', 'shadow']).optional()});
export type EventHelpQuery = z.infer<typeof EventHelpQuerySchema>;
export const EventHelpParamsSchema = EventHelpQuerySchema.optional();
export const EventFeedbackHelpQuerySchema = z.object({mode: z.literal('admin').optional()});
export type EventFeedbackHelpQuery = z.infer<typeof EventFeedbackHelpQuerySchema>;
export const EventFeedbackHelpParamsSchema = EventFeedbackHelpQuerySchema.optional();

export const DailyThemeParamsSchema = z.object({cruiseDay: z.number()});

/**
 * The seamail list. `asPrivilegedUser` opens the privileged account's. `onlyNew` and `chatCategory` open it filtered,
 * replacing whatever filters were selected.
 */
export const SeamailListParamsSchema = z.object({
  onlyNew: z.boolean().optional(),
  chatCategory: z.enum(FezChatCategory).optional(),
  ...ElevationParams,
  ...NoDrawerParamsFields,
});
export type SeamailListQuery = z.infer<typeof SeamailListParamsSchema>;
export const SeamailSearchQuerySchema = z.object({forUser: z.string().optional()});
export type SeamailSearchQuery = z.infer<typeof SeamailSearchQuerySchema>;
export const SeamailSearchParamsSchema = SeamailSearchQuerySchema.optional();
/** The seamail form's prefilled fields. It has no path params, so its query is all of its params. */
export const SeamailCreateQuerySchema = z.object({
  /** Prefills the seamail subject. */
  initialTitle: z.string().optional(),
  /** User IDs joined with `joinUserIDs`. */
  initialUserIDs: z.string().optional(),
  /** An outbox item to reopen: the form is prefilled from it, and sending it removes it. */
  outboxID: z.string().optional(),
  ...ElevationParams,
});
export type SeamailCreateQuery = z.infer<typeof SeamailCreateQuerySchema>;
export const SeamailCreateParamsSchema = SeamailCreateQuerySchema.optional();
export const SeamailAddParticipantParamsSchema = z.object({fezID: uuidParam});
export const SeamailEditParamsSchema = z.object({fezID: uuidParam, ...ModerateIntentParams});
export const KrakenTalkReceiveQuerySchema = z.object({
  /**
   * Answer as soon as the screen opens. Set by the Answer button on the Android incoming call
   * notification, so that one tap answers rather than opening a screen with a second Answer button.
   */
  autoAnswer: z.boolean().optional(),
});
export const KrakenTalkReceiveParamsSchema = z.object({
  callID: z.string(),
  callerUserID: z.string(),
  callerUsername: z.string(),
  ...KrakenTalkReceiveQuerySchema.shape,
});
export const KrakenTalkCreateQuerySchema = z.object({
  /** The user to call. */
  initialUserID: z.string(),
});
export type KrakenTalkCreateQuery = z.infer<typeof KrakenTalkCreateQuerySchema>;
export const KrakenTalkCreateParamsSchema = KrakenTalkCreateQuerySchema;
export const KrakenTalkActiveCallQuerySchema = z.object({callID: z.string()});
export type KrakenTalkActiveCallQuery = z.infer<typeof KrakenTalkActiveCallQuerySchema>;
export const KrakenTalkActiveCallParamsSchema = KrakenTalkActiveCallQuerySchema.optional();

/** The photostream of one event or one user. */
export const PhotostreamEventParamsSchema = z.object({eventID: uuidParam});
export const PhotostreamUserParamsSchema = z.object({userID: uuidParam});
