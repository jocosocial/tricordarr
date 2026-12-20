import {z} from 'zod';

import {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {ModerateIntentParams, uuidParam} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the screens Today's stack and the drawer destinations hold. See `CommonRouteParams.ts`. */

export const QuartermasterListParamsSchema = z
  .object({
    category: z.enum(QuartermasterCategory).optional(),
    mine: z.boolean().optional(),
  })
  .optional();
export const QuartermasterItemParamsSchema = z.object({itemID: uuidParam});
export const QuartermasterCreateQuerySchema = z.object({category: z.enum(QuartermasterCategory).optional()});
export type QuartermasterCreateQuery = z.infer<typeof QuartermasterCreateQuerySchema>;
export const QuartermasterCreateParamsSchema = QuartermasterCreateQuerySchema.optional();
export const QuartermasterEditParamsSchema = z.object({itemID: uuidParam, ...ModerateIntentParams});

export const MicroKaraokeSongParamsSchema = z.object({songID: z.number()});
/** The song a performance is logged for, beside the `songID` of its path. */
export const KaraokeLogPerformanceQuerySchema = z.object({artist: z.string(), songName: z.string()});
export type KaraokeLogPerformanceQuery = z.infer<typeof KaraokeLogPerformanceQuerySchema>;
export const KaraokeLogPerformanceParamsSchema = KaraokeLogPerformanceQuerySchema.extend({songID: z.string()});

export const BoardgameParamsSchema = z.object({boardgameID: uuidParam});

/** A Holland America venue, by the last segment of its path. */
export const HalVenueParamsSchema = z.object({venueKey: z.string()});
/** A Holland America menu, by its ID. */
export const HalMenuParamsSchema = z.object({menuID: z.string()});

export const HuntParamsSchema = z.object({huntID: uuidParam});
export const HuntPuzzleParamsSchema = z.object({puzzleID: uuidParam});
export const HuntEditParamsSchema = z.object({huntID: z.string().optional()}).optional();
export const HuntPuzzleEditParamsSchema = z.object({huntID: z.string(), puzzleID: z.string()});
