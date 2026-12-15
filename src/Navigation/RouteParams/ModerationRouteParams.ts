import {z} from 'zod';

import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {IdParamsSchema, uuidParam} from '#src/Navigation/RouteParams/CommonRouteParams';

/** Route param schemas of the moderation, report and community support screens. See `CommonRouteParams.ts`. */

/** The moderators' pages for one piece of content, all of which take its `id`. */
export const ModerateContentParamsSchema = IdParamsSchema;

export const ReportParamsSchema = z.object({
  contentType: z.enum(ReportContentType),
  contentID: z.union([z.string(), z.number()]),
});

export const ModeratorReportsParamsSchema = z.object({closed: z.boolean().optional()});

export const CommunitySupportReportParamsSchema = z.object({reportID: uuidParam});
export const CommunitySupportReportStatusQuerySchema = z.object({
  /** Status to pre-select in the form. Defaults to the first status other than the current one. */
  status: z.enum(CommunitySupportReportStatus).optional(),
});
export type CommunitySupportReportStatusQuery = z.infer<typeof CommunitySupportReportStatusQuerySchema>;
export const CommunitySupportReportStatusParamsSchema = CommunitySupportReportParamsSchema.extend(
  CommunitySupportReportStatusQuerySchema.shape,
);

/** An edit screen a moderator opens on someone else's item, with the item's ID by the name its path gives it. */
