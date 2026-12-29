import {useOpenPaginationQuery, useOpenQuery} from '#src/Queries/OpenQuery';
import type {PaginationQueryOptionsType} from '#src/Queries/Pagination';
import {
  getPerformerEndpoint,
  getPerformerListEndpoint,
  PERFORMER_SELF_ENDPOINT,
  type PerformerType,
} from '#src/Queries/Performer/PerformerCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type PerformerData,
  PerformerDataSchema,
  type PerformerResponseData,
  PerformerResponseDataSchema,
} from '#src/Structs/ControllerStructs';
import type {PerformerListQuery} from '#src/Structs/QueryStructs';

export type {PerformerType};

interface PerformersQueryOptions {
  performerType: PerformerType;
  search?: string;
  options?: PaginationQueryOptionsType<PerformerResponseData>;
}

/**
 * Paginated list of official or shadow performers. Swiftarr supports an optional
 * ?search= param on both endpoints, which the performer search screen uses.
 *
 * Optional-auth: swiftarr registers `/performer/official`, `/performer/shadow` and
 * `/performer/:id` on `flexRoutes` and marks them `setUsedForPreregistration()`, so these
 * screens have to work for a logged-out user browsing during pre-registration.
 */
export const usePerformersQuery = ({performerType, search, options}: PerformersQueryOptions) => {
  const queryParams: PerformerListQuery = {
    ...(search && search.trim() && {search: search.trim()}),
  };
  return useOpenPaginationQuery<PerformerResponseData, PerformerListQuery>(
    getPerformerListEndpoint(performerType),
    {...options, schema: PerformerResponseDataSchema},
    queryParams,
  );
};

/** Optional-auth, like the lists above. */
export const usePerformerQuery = (performer: string) => {
  return useOpenQuery<PerformerData>(getPerformerEndpoint(performer), {schema: PerformerDataSchema});
};

/** The user's own performer profile. Without one, Swiftarr answers with an empty profile that has no ID. */
export const usePerformerSelfQuery = ({enabled}: {enabled?: boolean} = {}) => {
  return useTokenAuthQuery<PerformerData>(PERFORMER_SELF_ENDPOINT, {schema: PerformerDataSchema, enabled});
};
