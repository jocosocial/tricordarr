import {z} from 'zod';

import {
  ElevationParams,
  ModerateIntentParams,
  NoDrawerParamsFields,
  ScrollToTopIntentParams,
  uuidParam,
} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the schedule, event, seamail and photostream screens. See `CommonRouteParams.ts`. */

export const EventParamsSchema = z.object({eventID: uuidParam});
export const EventAddPerformerParamsSchema = EventParamsSchema;
export const EventPerformersManageParamsSchema = EventParamsSchema;
export const EventLocationParamsSchema = z.object({location: z.string(), cruiseDay: z.number().optional()});

/** The day's schedule, and what it opens with: a day, the personal filter, only new items. */
export const ScheduleDayParamsSchema = z.object({
  cruiseDay: z.number().optional(),
  setPersonalFilter: z.boolean().optional(),
  onlyNew: z.boolean().optional(),
  intent: z.string().optional(),
  ...NoDrawerParamsFields,
});
export const ScheduleDayPlannerParamsSchema = z.object({cruiseDay: z.number().optional()});

/** Exactly one of `eventID` (an official or shadow event) and `fezID` (an LFG or private event) names the item. */
export const ScheduleOverlapParamsSchema = z.object({eventID: z.string().optional(), fezID: z.string().optional()});

export const PersonalEventParamsSchema = z.object({eventID: uuidParam});
export const PersonalEventEditParamsSchema = z.object({fezID: uuidParam, ...ModerateIntentParams});
export const PersonalEventCreateParamsSchema = z
  .object({initialUserIDs: z.string().optional(), cruiseDay: z.number().optional()})
  .optional();

/** The event feedback form, and the list of events a user can leave feedback for, which may start at a room. */
export const EventFeedbackSelectParamsSchema = z.object({room: z.string().optional()});
export const EventFeedbackFormParamsSchema = z.object({eventUID: z.string()});
export const EventHelpParamsSchema = z.object({mode: z.enum(['official', 'shadow']).optional()}).optional();
export const EventFeedbackHelpParamsSchema = z.object({mode: z.literal('admin').optional()}).optional();

export const DailyThemeParamsSchema = z.object({cruiseDay: z.number()});

/** The seamail list. `asPrivilegedUser` opens the privileged account's. */
export const SeamailListParamsSchema = z.object({
  onlyNew: z.boolean().optional(),
  ...ElevationParams,
  ...ScrollToTopIntentParams,
  ...NoDrawerParamsFields,
});
export const SeamailSearchParamsSchema = z.object({forUser: z.string().optional()}).optional();
export const SeamailCreateParamsSchema = z
  .object({
    /** Prefills the seamail subject. */
    initialTitle: z.string().optional(),
    initialUserIDs: z.string().optional(),
    ...ElevationParams,
  })
  .optional();
export const SeamailAddParticipantParamsSchema = z.object({fezID: uuidParam});
export const SeamailEditParamsSchema = z.object({fezID: uuidParam, ...ModerateIntentParams});
export const KrakenTalkReceiveParamsSchema = z.object({
  callID: z.string(),
  callerUserID: z.string(),
  callerUsername: z.string(),
});
export const KrakenTalkCreateParamsSchema = z
  .object({
    /** The user to call at once. Omitted to pick one. */
    initialUserID: z.string().optional(),
  })
  .optional();
export const KrakenTalkActiveCallParamsSchema = z.object({callID: z.string()}).optional();

/** The photostream of one event or one user. */
export const PhotostreamEventParamsSchema = z.object({eventID: uuidParam, ...ScrollToTopIntentParams});
export const PhotostreamUserParamsSchema = z.object({userID: uuidParam, ...ScrollToTopIntentParams});
