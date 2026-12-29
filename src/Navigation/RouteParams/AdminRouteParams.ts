import {z} from 'zod';

import {UserRoleType} from '#src/Enums/UserRoleType';

/** Route param schemas of the admin screens. See `CommonRouteParams.ts`. */

/** The announcement to edit. Omitted to create one. */
export const AdminAnnouncementEditParamsSchema = z.object({announcementID: z.number().optional()}).optional();
/** The daily theme to edit. Omitted to create one. */
export const AdminDailyThemeEditParamsSchema = z.object({themeID: z.string().optional()}).optional();
/** The client app to edit. Omitted to create one. */
export const AdminClientAppEditParamsSchema = z.object({clientAppID: z.string().optional()}).optional();
/** The location to edit. Omitted to add a custom one. */
export const AdminLocationEditParamsSchema = z.object({locationID: z.string().optional()}).optional();
/** The performer to edit, under the name the web UI's own query uses. Omitted to add an official one. */
export const AdminPerformerEditQuerySchema = z.object({performer: z.string().optional()});
export type AdminPerformerEditQuery = z.infer<typeof AdminPerformerEditQuerySchema>;
export const AdminPerformerEditParamsSchema = AdminPerformerEditQuerySchema.optional();
export const AdminScheduleLogParamsSchema = z.object({logID: z.number()});
export const AdminUserRolesParamsSchema = z.object({role: z.enum(UserRoleType).optional()});
export const AdminAccessLevelsParamsSchema = z.object({level: z.enum(['moderator', 'twitarrteam', 'tho']).optional()});
export const AdminEventFeedbackReportsQuerySchema = z.object({
  location: z.string().optional(),
  userID: z.string().optional(),
});
export type AdminEventFeedbackReportsQuery = z.infer<typeof AdminEventFeedbackReportsQuerySchema>;
export const AdminEventFeedbackReportsParamsSchema = AdminEventFeedbackReportsQuerySchema;
export const AdminEventFeedbackReportParamsSchema = z.object({feedbackID: z.string()});

/** The keys of a daily report's text sections (`DailyReportSectionKey`). */
export const dailyReportSectionParam = z.enum([
  'uptime',
  'accounts',
  'content',
  'features',
  'moderation',
  'escalations',
  'helpDesk',
  'regCodesAndFlags',
  'communitySupport',
  'jocoActions',
  'funStats',
  'processNotes',
]);
export const AdminDailyReportParamsSchema = z.object({reportID: z.string()});
export const AdminDailyReportSectionEditParamsSchema = AdminDailyReportParamsSchema.extend({
  section: dailyReportSectionParam,
});
