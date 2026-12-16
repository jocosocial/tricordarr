import {z} from 'zod';

import {onboardingModeParam, SiteUISectionParams, uuidParam} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the user, profile and performer screens. See `CommonRouteParams.ts`. */

export const UserProfileParamsSchema = z.object({userID: uuidParam});
export const UserRegCodeParamsSchema = UserProfileParamsSchema;
export const UserPrivateNoteParamsSchema = UserProfileParamsSchema;
export const ModerateChangeUsernameParamsSchema = UserProfileParamsSchema;
export const UsernameProfileParamsSchema = z.object({username: z.string()});

/** Another user's profile to edit, as a moderator. Omitted to edit your own. */
export const EditUserProfileQuerySchema = z.object({userID: z.string().optional()});
export type EditUserProfileQuery = z.infer<typeof EditUserProfileQuerySchema>;
export const EditUserProfileParamsSchema = EditUserProfileQuerySchema.optional();

/** The favorite, block or mute list a user list or search screen shows. */
export const userRelationModeParam = z.enum(['favorite', 'block', 'mute']);
export const UsersListParamsSchema = z.object({mode: userRelationModeParam.optional()});
export const SearchUsersParamsSchema = z.object({mode: userRelationModeParam});

/** Whether a performer is an official one or a shadow event's. */
export const performerTypeParam = z.enum(['official', 'shadow']);
export const PerformerListParamsSchema = z.object({performerType: performerTypeParam.optional()});
export const PerformerSearchQuerySchema = PerformerListParamsSchema;
export type PerformerSearchQuery = z.infer<typeof PerformerSearchQuerySchema>;
/** The event a performer is opened or edited from, beside the performer's ID. */
export const PerformerQuerySchema = z.object({eventID: z.string().optional()});
export type PerformerQuery = z.infer<typeof PerformerQuerySchema>;
export const PerformerParamsSchema = PerformerQuerySchema.extend({id: uuidParam});
export const PerformerCreateParamsSchema = z.object({
  performerType: performerTypeParam,
  eventID: z.string().optional(),
});
export type PerformerCreateQuery = z.infer<typeof PerformerCreateParamsSchema>;
export const PerformerEditParamsSchema = PerformerQuerySchema.extend({performerID: uuidParam});

/**
 * The login, recovery and account forms: the server they are for (defaulting to the active session's) and, inside the
 * setup flow, why it is running. `username` pre-fills the sign-in form; `viewOnly` shows the conduct agreement without
 * the button that accepts it.
 */
export const AccountFormQuerySchema = z.object({
  serverUrl: z.string().optional(),
  username: z.string().optional(),
  mode: onboardingModeParam.optional(),
  viewOnly: z.boolean().optional(),
});
export type AccountFormQuery = z.infer<typeof AccountFormQuerySchema>;
export const AccountFormParamsSchema = AccountFormQuerySchema.optional();

/**
 * A fresh account's recovery key. The key and the token that signs the account in are secrets: they are held in memory
 * (`stashPendingSignIn`) under the `pendingSignInID` the param carries, never in the param, so they can't end up in a
 * URL or a navigation state dump.
 */
export const RecoveryKeyQuerySchema = z.object({
  pendingSignInID: z.string(),
  serverUrl: z.string().optional(),
  mode: onboardingModeParam.optional(),
});
export type RecoveryKeyQuery = z.infer<typeof RecoveryKeyQuerySchema>;
export const RecoveryKeyParamsSchema = RecoveryKeyQuerySchema;

/**
 * Where the SiteUI web view starts. `moderate` and `admin` pick the site's moderator or admin section, so they are
 * params only the app may set (`APP_ONLY_PARAM_NAMES`).
 */
export const SiteUIQuerySchema = z.object(SiteUISectionParams);
export type SiteUIQuery = z.infer<typeof SiteUIQuerySchema>;
export const SiteUIParamsSchema = SiteUIQuerySchema.extend({
  resource: z.string().optional(),
  id: z.string().optional(),
  action: z.string().optional(),
  timestamp: z.string().optional(),
});

/** What the deck map shows: a deck, or a place found by venue, room or a raw location string. */
export const MapQuerySchema = z.object({
  region: z.enum(['forward', 'midship', 'aft']).optional(),
  venue: z.string().optional(),
  room: z.string().optional(),
  location: z.string().optional(),
});
export type MapQuery = z.infer<typeof MapQuerySchema>;
export const MapParamsSchema = MapQuerySchema.extend({deckNumber: z.number().optional()});
