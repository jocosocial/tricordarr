import {EVENT_PHOTOGRAPHER_REPORT_ENDPOINT} from '#src/Queries/Events/EventCacheKeys';
import {type TokenAuthPaginationQueryOptionsTypeV2, useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {
  type ShutternautScheduleReportResponseData,
  ShutternautScheduleReportResponseDataSchema,
} from '#src/Structs/ControllerStructs';
import type {PhotographerReportQuery} from '#src/Structs/QueryStructs';

/**
 * Paginated photography-coverage report from `GET /api/v3/events/photographerreport`.
 * Swiftarr restricts this to Shutternaut Managers and TwitarrTeam and above; everyone else gets a 403.
 *
 * Photographer changes do not update this report's cache (see "Optimistic Cache Updates" in
 * docs/conventions/data/cache-and-state.md), so it refetches on every mount rather than showing a stale copy.
 *
 * @param queryParams Optional cruise day filter. Omit the param entirely for all days.
 * @param options Standard pagination query options.
 */
export const useEventPhotographerReportQuery = (
  queryParams?: PhotographerReportQuery,
  options: TokenAuthPaginationQueryOptionsTypeV2<ShutternautScheduleReportResponseData> = {refetchOnMount: 'always'},
) => {
  return useTokenAuthPaginationQuery<ShutternautScheduleReportResponseData, PhotographerReportQuery>(
    EVENT_PHOTOGRAPHER_REPORT_ENDPOINT,
    {...options, schema: ShutternautScheduleReportResponseDataSchema},
    queryParams,
  );
};
