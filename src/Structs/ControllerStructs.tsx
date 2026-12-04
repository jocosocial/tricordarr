import {z} from 'zod';

import {
  CommunitySupportActionData,
  CommunitySupportActionDataSchema,
  CommunitySupportReportListData,
  CommunitySupportReportListDataSchema,
} from '#src/Structs/CommunitySupportStructs.generated';
import {
  Paginated,
  PaginatedSchema,
  ShutternautScheduleReportData,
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
 * Tricordarr's client config document (latest app version), served alongside Swiftarr. Not a
 * Swiftarr struct, so it is defined here schema-first.
 */
export const SwiftarrClientConfigSchema = z.looseObject({
  apiVersion: z.string(),
  kind: z.string(),
  metadata: z.looseObject({
    name: z.string(),
  }),
  spec: z.looseObject({
    latestVersion: z.string(),
  }),
});

/** Tricordarr's client config document. See `SwiftarrClientConfigSchema`. */
export type SwiftarrClientConfig = z.infer<typeof SwiftarrClientConfigSchema>;
