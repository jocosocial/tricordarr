import {
  type InfiniteData,
  useInfiniteQuery,
  type UseInfiniteQueryResult,
  useQuery,
  type UseQueryOptions,
  type UseQueryResult,
} from '@tanstack/react-query';
import axios, {type AxiosError} from 'axios';
import type {z} from 'zod';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useMaintenanceGate} from '#src/Hooks/Server/useMaintenanceBlocked';
import {AppConstants} from '#src/Libraries/AppConstants';
import {getClientIdentityHeaders} from '#src/Libraries/Network/ClientHeaders';
import {validateResponse} from '#src/Libraries/Network/Validation';
import {joinUrl} from '#src/Libraries/UrlParser';
import {CLIENT_HEALTH_ENDPOINT} from '#src/Queries/Client/ClientCacheKeys';
import {
  getNextPageParam,
  getPreviousPageParam,
  type PaginationQueryOptionsType,
  type PaginationQueryParams,
  type WithPaginator,
} from '#src/Queries/Pagination';
import type {ErrorResponse, FezData} from '#src/Structs/ControllerStructs';

/**
 * Meta for a query that reads an explicit server rather than the session's. The session's
 * QueryCache handlers leave the disruption error count alone for these, since a result from a
 * server the user is only choosing says nothing about the session's own server. Never persisted.
 */
export const EXPLICIT_SERVER_QUERY_META = {explicitServer: true, noDehydrate: true};

type ExplicitServerQueryOptions<TData, TError extends Error> = Omit<
  UseQueryOptions<TData, TError, TData>,
  'queryKey' | 'queryFn'
>;

/**
 * Shared body of the explicit-server queries. A bare request with no token, so nothing of the
 * session (its server, token or gating) is involved; disabled only until there is a server.
 * The response must match `schema`. `recover` turns a thrown error (a validation failure included)
 * into data for endpoints that answer with a body on failure.
 */
const useExplicitServerQuery = <TData, TError extends Error>(
  serverUrl: string | undefined,
  endpoint: string,
  apiPrefixed: boolean,
  options: ExplicitServerQueryOptions<TData, TError> & {schema: z.ZodType<TData>},
  recover?: (error: unknown) => TData,
): UseQueryResult<TData, TError> => {
  const {schema, ...queryOptions} = options;
  return useQuery<TData, TError, TData>({
    gcTime: 0,
    ...queryOptions,
    queryKey: [endpoint, {serverUrl}],
    queryFn: async () => {
      const url = joinUrl(serverUrl, apiPrefixed ? AppConstants.urlPrefix : undefined, endpoint);
      try {
        const response = await axios.get<TData>(url, {
          headers: getClientIdentityHeaders(),
          timeout: AppConstants.requestTimeout,
          timeoutErrorMessage: 'Tricordarr/Axios request timeout.',
        });
        return validateResponse(endpoint, response.data, schema);
      } catch (error) {
        if (recover) {
          return recover(error);
        }
        throw error;
      }
    },
    meta: {...options.meta, ...EXPLICIT_SERVER_QUERY_META},
    enabled: !!serverUrl && (options.enabled ?? true),
  });
};

/**
 * Clone of useOpenQuery against an explicit server instead of the session's, for flows that choose
 * a server without switching to it (the setup flow before its commit). See useExplicitServerQuery.
 */
export function useExplicitOpenQuery<TData, TError extends Error = AxiosError<ErrorResponse>>(
  serverUrl: string | undefined,
  endpoint: string,
  options: ExplicitServerQueryOptions<TData, TError> & {schema: z.ZodType<TData>},
  recover?: (error: unknown) => TData,
): UseQueryResult<TData, TError> {
  return useExplicitServerQuery<TData, TError>(serverUrl, endpoint, true, options, recover);
}

/**
 * Clone of usePublicQuery against an explicit server instead of the session's. See
 * useExplicitOpenQuery.
 */
export function useExplicitPublicQuery<TData, TError extends Error = AxiosError<ErrorResponse>>(
  serverUrl: string | undefined,
  endpoint: string,
  options: ExplicitServerQueryOptions<TData, TError> & {schema: z.ZodType<TData>},
): UseQueryResult<TData, TError> {
  return useExplicitServerQuery<TData, TError>(serverUrl, endpoint, false, options);
}

/**
 * Clone of useQuery for endpoints that do not require a logged-in user. The response must match
 * `schema` (see useTokenAuthQuery).
 * Disabled while Session is hydrating and while there is no session at all (first-run setup
 * before a server has been chosen), so a request only ever goes to the session's server.
 */
export function useOpenQuery<TData, TQueryParams = Object, TError extends Error = AxiosError<ErrorResponse>>(
  endpoint: string,
  // Reminder: onError is deprecated. It's in SwiftarrQueryClientProvider.tsx instead.
  options: Omit<UseQueryOptions<TData, TError, TData>, 'initialData' | 'queryKey'> & {
    initialData?: () => undefined;
    schema: z.ZodType<TData>;
  },
  queryParams?: TQueryParams,
): UseQueryResult<TData, TError> {
  const {schema, queryFn, ...queryOptions} = options;
  const {isLoading, currentSession} = useSession();
  const {disruptionDetected, apiGet, queryKeyExtraData} = useSwiftarrQueryClient();
  const maintenanceGated = useMaintenanceGate(endpoint);
  // The healthcheck is how a disruption gets diagnosed and cleared, so it must keep running
  // through one. Otherwise a re-keyed health query (e.g. after a server switch) never fetches.
  const disruptionGated = disruptionDetected && endpoint !== CLIENT_HEALTH_ENDPOINT;
  const queryKey = [endpoint, queryParams, ...queryKeyExtraData];
  const enabled = !isLoading && !!currentSession && !disruptionGated && !maintenanceGated && (options.enabled ?? true);

  const result = useQuery<TData, TError, TData>({
    queryKey,
    ...queryOptions,
    queryFn: async context => {
      const data =
        typeof queryFn === 'function'
          ? await queryFn(context)
          : (await apiGet<TData, TQueryParams>(endpoint, queryParams)).data;
      return validateResponse(endpoint, data, schema);
    },
    enabled,
  });
  return result;
}

/**
 * Clone of useQuery for unauthenticated public (non-API-prefix) endpoints. The response must match
 * `schema` (see useTokenAuthQuery).
 * Disabled while Session is hydrating and while there is no session at all (first-run setup
 * before a server has been chosen), so a request only ever goes to the session's server.
 */
export function usePublicQuery<TData, TQueryParams = Object, TError extends Error = AxiosError<ErrorResponse>>(
  endpoint: string,
  // Reminder: onError is deprecated. It's in SwiftarrQueryClientProvider.tsx instead.
  options: Omit<UseQueryOptions<TData, TError, TData>, 'initialData' | 'queryKey'> & {
    initialData?: () => undefined;
    schema: z.ZodType<TData>;
  },
  queryParams?: TQueryParams,
): UseQueryResult<TData, TError> {
  const {schema, queryFn, ...queryOptions} = options;
  const {isLoading, currentSession} = useSession();
  const {disruptionDetected, publicGet, queryKeyExtraData} = useSwiftarrQueryClient();
  const queryKey = [endpoint, queryParams, ...queryKeyExtraData];
  const enabled = !isLoading && !!currentSession && !disruptionDetected && (options.enabled ?? true);

  const result = useQuery<TData, TError, TData>({
    queryKey,
    ...queryOptions,
    queryFn: async context => {
      const data =
        typeof queryFn === 'function'
          ? await queryFn(context)
          : (await publicGet<TData, TQueryParams>(endpoint, queryParams)).data;
      return validateResponse(endpoint, data, schema);
    },
    enabled,
  });
  return result;
}

/**
 * Clone of useTokenAuthPaginationQuery for paginated endpoints that swiftarr registers in an
 * optional-auth (`flexRoutes`) group -- the performer lists, for example. Those return data to a
 * logged-out client, so gating the query on `isLoggedIn` the way the token-auth wrapper does would
 * leave the screen permanently empty for pre-registration users.
 *
 * Auth is still sent when we have it (`apiGet` attaches the bearer token), which is what
 * `flexRoutes` wants: the server tailors the response to the requesting user when there is one.
 * Like `useOpenQuery`, this stays disabled while Session is hydrating so the request uses the
 * session server URL rather than a stale fallback.
 *
 * Every page must match `schema` (see useTokenAuthPaginationQuery). Use `useTokenAuthPaginationQuery`
 * for anything under `tokenRoutes`.
 */
export function useOpenPaginationQuery<
  // The raw API data.
  TQueryFnData extends WithPaginator | FezData,
  // Query and pagination parameters.
  TQueryParams = PaginationQueryParams & Record<string, unknown>,
  // Data that this function returns, optionally transformed data.
  TData = InfiniteData<TQueryFnData, PaginationQueryParams>,
  // Error
  TError extends Error = AxiosError<ErrorResponse>,
>(
  endpoint: string,
  options: PaginationQueryOptionsType<TQueryFnData, TError, TData> & {schema: z.ZodType<TQueryFnData>},
  queryParams?: TQueryParams,
): UseInfiniteQueryResult<TData, TError> {
  const {schema, queryFn, ...queryOptions} = options;
  const {isLoading, currentSession} = useSession();
  const {disruptionDetected, apiGet, queryKeyExtraData} = useSwiftarrQueryClient();
  const {appConfig} = useConfig();
  const maintenanceGated = useMaintenanceGate(endpoint);

  const defaultQueryFn = async ({pageParam}: {pageParam: PaginationQueryParams}) => {
    const {data: responseData} = await apiGet<TQueryFnData, TQueryParams>(endpoint, {
      ...(pageParam?.limit !== undefined ? {limit: pageParam.limit} : undefined),
      ...(pageParam?.start !== undefined ? {start: pageParam.start} : undefined),
      ...queryParams,
    } as TQueryParams);
    return responseData;
  };

  return useInfiniteQuery({
    ...queryOptions,
    queryKey: [endpoint, queryParams, ...queryKeyExtraData],
    queryFn: async context => {
      const data = typeof queryFn === 'function' ? await queryFn(context) : await defaultQueryFn(context);
      return validateResponse(endpoint, data, schema);
    },
    initialPageParam: {start: undefined, limit: appConfig.apiClientConfig.defaultPageSize},
    getNextPageParam: (lastPage: TQueryFnData) => getNextPageParam(lastPage),
    getPreviousPageParam: (firstPage: TQueryFnData) => getPreviousPageParam(firstPage),
    enabled: !isLoading && !!currentSession && !disruptionDetected && !maintenanceGated && (options.enabled ?? true),
  });
}
