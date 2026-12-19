import {z} from 'zod';

import {CheckpointPreview} from '#src/Enums/CheckpointPreview';
import {OobeLocation} from '#src/Enums/OobeLocation';
import {onboardingModeParam} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the Settings pages and the setup flow's steps. See `CommonRouteParams.ts`. */

export const PushNotificationSettingsParamsSchema = z.object({notificationType: z.string().optional()});
export const QueryDataSettingsParamsSchema = z.object({queryHash: z.string()});
export const SessionDetailsParamsSchema = z.object({sessionID: z.string()});
export const CheckpointPreviewSettingParamsSchema = z.object({preview: z.enum(CheckpointPreview)});

/** The server step: the server to start on (defaulting to the active session's) and where the user is. */
export const OobeServerParamsSchema = z.object({
  mode: onboardingModeParam,
  serverUrl: z.string().optional(),
  location: z.enum(OobeLocation).optional(),
});
export type OobeServerQuery = z.infer<typeof OobeServerParamsSchema>;
export const OobeAccountParamsSchema = z.object({mode: onboardingModeParam, serverUrl: z.string()});
export type OobeAccountQuery = z.infer<typeof OobeAccountParamsSchema>;
export const OobeSessionParamsSchema = z.object({mode: onboardingModeParam});
export type OobeSessionQuery = z.infer<typeof OobeSessionParamsSchema>;
