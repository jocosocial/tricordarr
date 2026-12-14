import {z} from 'zod';

import {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {ModerateIntentParams, ScrollToTopIntentParams, uuidParam} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the screens Today's stack and the drawer destinations hold. See `CommonRouteParams.ts`. */

export const PhotostreamParamsSchema = z.object({...ScrollToTopIntentParams}).optional();

export const QuartermasterListParamsSchema = z
  .object({
    category: z.enum(QuartermasterCategory).optional(),
    mine: z.boolean().optional(),
    ...ScrollToTopIntentParams,
  })
  .optional();
export const QuartermasterItemParamsSchema = z.object({itemID: uuidParam});
export const QuartermasterCreateParamsSchema = z
  .object({category: z.enum(QuartermasterCategory).optional()})
  .optional();
export const QuartermasterEditParamsSchema = z.object({itemID: uuidParam, ...ModerateIntentParams});

export const MicroKaraokeSongParamsSchema = z.object({songID: z.number()});
export const KaraokeLogPerformanceParamsSchema = z.object({
  songID: z.string(),
  artist: z.string(),
  songName: z.string(),
});

export const BoardgameParamsSchema = z.object({boardgameID: uuidParam});

export const HuntParamsSchema = z.object({huntID: uuidParam});
export const HuntPuzzleParamsSchema = z.object({puzzleID: uuidParam});
export const HuntEditParamsSchema = z.object({huntID: z.string().optional()});
export const HuntPuzzleEditParamsSchema = z.object({huntID: z.string(), puzzleID: z.string()});
