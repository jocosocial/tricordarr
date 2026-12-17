import {z} from 'zod';

import {FezType} from '#src/Enums/FezType';
import {ElevationParams, ModerateIntentParams, uuidParam} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the LFG and Fez (chat) screens. See `CommonRouteParams.ts`. */

const lfgListEndpointParam = z.enum(['all', 'joined', 'owner', 'former']);

/** The LFG list's filters, beside the endpoint that is part of its path. */
export const LfgListQuerySchema = z.object({
  onlyNew: z.boolean().optional(),
  cruiseDay: z.number().optional(),
});
export type LfgListQuery = z.infer<typeof LfgListQuerySchema>;
export const LfgListParamsSchema = LfgListQuerySchema.extend({
  endpoint: lfgListEndpointParam.optional(),
  intent: z.string().optional(),
});
export type LfgListParams = z.infer<typeof LfgListParamsSchema>;

export const LfgSearchParamsSchema = z.object({endpoint: lfgListEndpointParam});
export type LfgSearchParams = z.infer<typeof LfgSearchParamsSchema>;

/** Screens that show one LFG and nothing else: its page, its members, and the details of a chat. */
export const FezIDParamsSchema = z.object({fezID: uuidParam});
export type FezIDParams = z.infer<typeof FezIDParamsSchema>;

export const LfgEditParamsSchema = z.object({fezID: uuidParam, ...ModerateIntentParams});
export type LfgEditParams = z.infer<typeof LfgEditParamsSchema>;

export const LfgAddParticipantParamsSchema = z.object({fezID: uuidParam, fezType: z.enum(FezType)});
export type LfgAddParticipantParams = z.infer<typeof LfgAddParticipantParamsSchema>;

/** The LFG form's prefilled fields. It has no path params, so its query is all of its params. */
export const LfgCreateParamsSchema = z.object({
  /** User IDs joined with `joinUserIDs`. */
  initialUserIDs: z.string().optional(),
  cruiseDay: z.number().optional(),
  title: z.string().optional(),
  info: z.string().optional(),
  fezType: z.enum(FezType).optional(),
  maxCapacity: z.number().optional(),
  /** An outbox item to reopen: the form is prefilled from it, and sending it removes it. */
  outboxID: z.string().optional(),
});
export type LfgCreateParams = z.infer<typeof LfgCreateParamsSchema>;
export const LfgCreateQuerySchema = LfgCreateParamsSchema;
export type LfgCreateQuery = LfgCreateParams;

/**
 * The chat screen of a seamail, an LFG or a private event. Only a seamail carries elevation; the others never have
 * the param.
 */
export const FezChatParamsSchema = z.object({
  fezID: uuidParam,
  initialReadCount: z.number().optional(),
  ...ElevationParams,
});
export type FezChatParams = z.infer<typeof FezChatParamsSchema>;

/** A chat screen's unread marker: how many messages the user had read when the chat was opened. */
export const ChatQuerySchema = FezChatParamsSchema.pick({initialReadCount: true});
export type ChatQuery = z.infer<typeof ChatQuerySchema>;

/** A seamail chat, which can also be opened acting as a privileged account. */
export const SeamailChatQuerySchema = FezChatParamsSchema.omit({fezID: true});
export type SeamailChatQuery = z.infer<typeof SeamailChatQuerySchema>;

/** The query of the add participant link: which kind of chat the person joins, beside the `fezID` of its path. */
export const LfgAddParticipantQuerySchema = LfgAddParticipantParamsSchema.omit({fezID: true});
export type LfgAddParticipantQuery = z.infer<typeof LfgAddParticipantQuerySchema>;
