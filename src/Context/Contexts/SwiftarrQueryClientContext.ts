import type {QueryKey} from '@tanstack/react-query';
import type {AxiosInstance, AxiosRequestConfig, AxiosResponse} from 'axios';
import {createContext, type Dispatch, type SetStateAction, useContext} from 'react';
import type {z} from 'zod';

/**
 * Axios request config plus an optional schema the response body must match. A body that doesn't
 * match throws `ResponseValidationError`.
 */
export type ApiRequestConfig<TResponseData> = AxiosRequestConfig & {schema?: z.ZodType<TResponseData>};

export interface SwiftarrQueryClientContextType {
  errorCount: number;
  setErrorCount: Dispatch<SetStateAction<number>>;
  disruptionDetected: boolean;
  /** TRUE while a server URL switch is in progress; suppresses the generic error Snackbar. */
  serverSwitchInProgress: boolean;
  setServerSwitchInProgress: Dispatch<SetStateAction<boolean>>;
  ServerQueryClient: AxiosInstance;
  PublicQueryClient: AxiosInstance;
  apiGet: <TData, TQueryParams>(
    url: string,
    queryParams?: TQueryParams,
    config?: ApiRequestConfig<TData>,
  ) => Promise<AxiosResponse<TData>>;
  apiPost: <TResponseData = void, TRequestData = void>(
    url: string,
    body?: TRequestData | undefined,
    config?: ApiRequestConfig<TResponseData>,
  ) => Promise<AxiosResponse<TResponseData, TResponseData>>;
  apiDelete: <TResponseData = void>(
    url: string,
    config?: ApiRequestConfig<TResponseData>,
  ) => Promise<AxiosResponse<TResponseData, TResponseData>>;
  queryKeyExtraData: QueryKey;
  publicGet: <TData, TQueryParams>(
    url: string,
    queryParams?: TQueryParams,
    config?: ApiRequestConfig<TData>,
  ) => Promise<AxiosResponse<TData>>;
  publicPost: <TResponseData = void, TRequestData = void>(
    url: string,
    body?: TRequestData | undefined,
    config?: ApiRequestConfig<TResponseData>,
  ) => Promise<AxiosResponse<TResponseData, TResponseData>>;
  serverUrl: string;
}

export const SwiftarrQueryClientContext = createContext(<SwiftarrQueryClientContextType>{});

export const useSwiftarrQueryClient = () => useContext(SwiftarrQueryClientContext);
