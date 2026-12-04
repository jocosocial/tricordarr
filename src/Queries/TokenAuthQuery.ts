import {
  type InfiniteData,
  type QueryKey,
  useInfiniteQuery,
  type UseInfiniteQueryOptions,
  type UseInfiniteQueryResult,
  useQuery,
  type UseQueryOptions,
  type UseQueryResult,
} from '@tanstack/react-query';
import type {AxiosError} from 'axios';
import type {z} from 'zod';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useMaintenanceGate} from '#src/Hooks/Server/useMaintenanceBlocked';
import {shouldQueryEnable} from '#src/Libraries/Network/APIClient';
import {validateResponse} from '#src/Libraries/Network/Validation';
import {
  getNextPageParam,
  getPreviousPageParam,
  // PageParam,
  type PaginationQueryOptionsType,
  type PaginationQueryParams,
  type WithPaginator,
} from '#src/Queries/Pagination';
import type {ErrorResponse, FezData} from '#src/Structs/ControllerStructs';

export type TokenAuthQueryOptionsType<TData, TError extends Error = AxiosError<ErrorResponse>> = Omit<
  UseQueryOptions<TData, TError, TData>,
  'initialData' | 'queryKey' | 'onError' | 'enabled'
> & {
  // React Query v5 allows for enabled to be a function. We are disabling that
  // for now to maintain simplicity in the query wrappers.
  enabled?: boolean;
};

/**
 * Clone of useQuery but coded to require the user be logged in.
 * Some endpoints can be used without authentication such as the schedule.
 * The response, from the default fetch or a custom `queryFn`, must match `schema`; one that doesn't
 * fails the query with a `ResponseValidationError`.
 */
export function useTokenAuthQuery<TData, TQueryParams = Object, TError extends Error = AxiosError<ErrorResponse>>(
  endpoint: string,
  // Reminder: onError is deprecated. It's in SwiftarrQueryClientProvider.tsx instead.
  options: TokenAuthQueryOptionsType<TData, TError> & {schema: z.ZodType<TData>},
  queryParams?: TQueryParams,
): UseQueryResult<TData, TError> {
  const {schema, queryFn, ...queryOptions} = options;
  const {isLoggedIn} = useSession();
  const {disruptionDetected, apiGet, queryKeyExtraData} = useSwiftarrQueryClient();
  const maintenanceGated = useMaintenanceGate(endpoint);
  const enabled = shouldQueryEnable(isLoggedIn, disruptionDetected || maintenanceGated, options.enabled);
  const queryKey = [endpoint, queryParams, ...queryKeyExtraData];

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
 * I don't know if my overrides of the TQueryFnData with TData are a good thing or not.
 * Though maybe because I'm not returning the entire query response object (TQueryFnData)
 * then maybe it's OK? This is some meta voodoo.
 * @param endpoint
 * @param options
 * @param queryParams
 */
// export function useTokenAuthPaginationQuery<
//   TQueryFnData extends WithPaginator | FezData,
//   TData = TQueryFnData,
//   TError extends Error = AxiosError<ErrorResponse>,
//   TQueryParams extends PaginationQueryParams = PaginationQueryParams,
// >(
//   endpoint: string,
//   options?: TokenAuthPaginationQueryOptionsType<TData, PaginationQueryParams, TError>,
//   queryParams?: TQueryParams,
// ) {
//   const {isLoggedIn} = useSession();
//   const {disruptionDetected, apiGet, queryKeyExtraData} = useSwiftarrQueryClient();
//   const {appConfig} = useConfig();

//   const defaultQueryFn = async ({pageParam}: {pageParam: PaginationQueryParams}) => {
//     const {data: responseData} = await apiGet<TData, PaginationQueryParams>(endpoint, {
//       ...(pageParam.limit !== undefined ? {limit: pageParam.limit} : undefined),
//       ...(pageParam.start !== undefined ? {start: pageParam.start} : undefined),
//       ...queryParams,
//     });
//     return responseData;
//   };

//   return useInfiniteQuery({
//     queryKey: [endpoint, queryParams, ...queryKeyExtraData],
//     // queryFn: options?.queryFn || defaultQueryFn,
//     // queryFn: defaultQueryFn,
//     // queryFn: testFunction,
//     queryFn: defaultQueryFn,
//     initialPageParam: {start: undefined, limit: appConfig.apiClientConfig.defaultPageSize},
//     getNextPageParam: (lastPage: TData) => getNextPageParam(lastPage),
//     getPreviousPageParam: (firstPage: TData) => getPreviousPageParam(firstPage),
//     ...options,
//     enabled: shouldQueryEnable(isLoggedIn, disruptionDetected, options?.enabled),
//   });
// }

// export function useTokenAuthPaginationQueryV2<
//   TData extends WithPaginator | FezData,
//   TError extends Error = AxiosError<ErrorResponse>,
//   TQueryParams extends PaginationQueryParams = PaginationQueryParams,
// >(
//   endpoint: string,
//   options?: TokenAuthPaginationQueryOptionsType<TData, PaginationQueryParams, TError>,
//   queryParams?: TQueryParams,
// ) {
//   const {isLoggedIn} = useSession();
//   const {disruptionDetected, apiGet, queryKeyExtraData} = useSwiftarrQueryClient();

//   // const defaultQueryFn = async ({pageParam}: {pageParam: PaginationQueryParams}) => {
//   //   const {data: responseData} = await apiGet<TData, PaginationQueryParams>(endpoint, {
//   //     ...(pageParam.limit !== undefined ? {limit: pageParam.limit} : undefined),
//   //     ...(pageParam.start !== undefined ? {start: pageParam.start} : undefined),
//   //     ...queryParams,
//   //   });
//   //   return responseData;
//   // };

//   // const queryFn = async ({pageParam}: {pageParam: object}) => {
//   //   return {} as TData;
//   // };

//   return useInfiniteQuery<TData, TError, InfiniteData<TData>>({
//     queryKey: [endpoint, queryParams, ...queryKeyExtraData],
//     queryFn: queryFn,
//     // initialPageParam: {start: undefined, limit: 50},
//     // getNextPageParam: (lastPage: TData) => getNextPageParam(lastPage),
//     // getPreviousPageParam: (firstPage: TData) => getPreviousPageParam(firstPage),
//     // ...options,
//     // enabled: shouldQueryEnable(isLoggedIn, disruptionDetected, options?.enabled),
//   });
// }

export type TokenAuthPaginationQueryOptionsType<
  TData,
  TPageParam = PaginationQueryParams,
  TError extends Error = AxiosError<ErrorResponse>,
> = Omit<
  UseInfiniteQueryOptions<TData, TError, InfiniteData<TData, TPageParam>>,
  'initialData' | 'queryKey' | 'onError' | 'enabled'
> & {
  // React Query v5 allows for enabled to be a function. We are disabling that
  // for now to maintain simplicity in the query wrappers.
  enabled?: boolean;
};

/**
 * Options for `useTokenAuthPaginationQuery`. Alias of the shared `PaginationQueryOptionsType`
 * in `#src/Queries/Pagination`, which `useOpenPaginationQuery` uses too.
 */
export type TokenAuthPaginationQueryOptionsTypeV2<
  TQueryFnData,
  TError extends Error = AxiosError<ErrorResponse>,
  TData = InfiniteData<TQueryFnData, PaginationQueryParams>,
  TQueryKey extends QueryKey = QueryKey,
> = PaginationQueryOptionsType<TQueryFnData, TError, TData, TQueryKey>;

/**
 * Wrapper around useInfiniteQuery with a default query function signature. Every page must match
 * `schema`; one that doesn't fails the query with a `ResponseValidationError`.
 */
export function useTokenAuthPaginationQuery<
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
  options: TokenAuthPaginationQueryOptionsTypeV2<TQueryFnData, TError, TData> & {schema: z.ZodType<TQueryFnData>},
  queryParams?: TQueryParams,
): UseInfiniteQueryResult<TData, TError> {
  const {schema, queryFn, ...queryOptions} = options;
  const {isLoggedIn} = useSession();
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
    enabled: shouldQueryEnable(isLoggedIn, disruptionDetected || maintenanceGated, options.enabled),
  });
}
