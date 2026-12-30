import {z} from 'zod';

import {
  type CommunitySupportActionData,
  CommunitySupportActionDataSchema,
  type CommunitySupportReportListData,
  CommunitySupportReportListDataSchema,
} from '#src/Structs/CommunitySupportStructs.generated';
import {
  type NotificationLogData,
  NotificationLogDataSchema,
  type Paginated,
  PaginatedSchema,
  type ShutternautScheduleReportData,
  ShutternautScheduleReportDataSchema,
} from '#src/Structs/ControllerStructs.generated';

/**
 * Swiftarr API structs. The interfaces and their zod schemas (`<Name>Schema`) are generated from
 * Swiftarr's Swift source by scripts/generate-swiftarr-structs.js and re-exported here, so import
 * them from this module, never from a `*.generated` file. Tricordarr-only types follow.
 */
export * from '#src/Structs/ControllerStructs.generated';
export * from '#src/Structs/ModeratorControllerStructs.generated';
export * from '#src/Structs/CommunitySupportStructs.generated';

/**
 * Returned by `GET /api/v3/events/photographerreport`.
 */
export type ShutternautScheduleReportResponseData = Paginated<ShutternautScheduleReportData>;

/** Schema for `ShutternautScheduleReportResponseData`. */
export const ShutternautScheduleReportResponseDataSchema = PaginatedSchema(ShutternautScheduleReportDataSchema);

/**
 * A page of the server notification log, newest first. Returned by `GET /api/v3/notification/log`.
 */
export type NotificationLogPageData = Paginated<NotificationLogData>;

/** Schema for `NotificationLogPageData`. */
export const NotificationLogPageDataSchema = PaginatedSchema(NotificationLogDataSchema);

/**
 * A page of Community Support reports, newest first.
 */
export type CommunitySupportReportListPageData = Paginated<CommunitySupportReportListData>;

/** Schema for `CommunitySupportReportListPageData`. */
export const CommunitySupportReportListPageDataSchema = PaginatedSchema(CommunitySupportReportListDataSchema);

/**
 * A page of Community Support action log entries, newest first.
 */
export type CommunitySupportActionListData = Paginated<CommunitySupportActionData>;

/** Schema for `CommunitySupportActionListData`. */
export const CommunitySupportActionListDataSchema = PaginatedSchema(CommunitySupportActionDataSchema);

/**
 * Tricordarr's client config document, served alongside Swiftarr. Not a
 * Swiftarr struct, so it is defined here schema-first. `z.object` (unknown keys dropped, not kept)
 * keeps the inferred type free of an index signature.
 */
export const SwiftarrClientConfigSchema = z.object({
  apiVersion: z.string(),
  kind: z.string(),
  metadata: z.object({
    name: z.string(),
  }),
  spec: z.object({
    latestVersion: z.string(),
    /** Base URL of the Holland America Navigator API serving dining menus. Absent when the server has none. */
    menuContentBaseUrl: z.string().optional(),
    /**
     * The ship being sailed. Unchecked here so that a bad value does not reject the whole document; read it with
     * `ShipCodeHelpers.parse`.
     */
    shipCode: z.unknown().optional(),
  }),
});

/** Tricordarr's client config document. See `SwiftarrClientConfigSchema`. */
export type SwiftarrClientConfig = z.infer<typeof SwiftarrClientConfigSchema>;
