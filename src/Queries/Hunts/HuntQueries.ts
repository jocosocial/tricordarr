import type {UseQueryOptions} from '@tanstack/react-query';
import type {AxiosError} from 'axios';

import {getHuntEndpoint, getHuntPuzzleEndpoint, HUNT_LIST_ENDPOINT} from '#src/Queries/Hunts/HuntCacheKeys';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {
  type ErrorResponse,
  type HuntData,
  HuntDataSchema,
  type HuntListData,
  HuntListDataSchema,
  type HuntPuzzleDetailData,
  HuntPuzzleDetailDataSchema,
} from '#src/Structs/ControllerStructs';

export type HuntOpenQueryOptions<TData> = Omit<
  UseQueryOptions<TData, AxiosError<ErrorResponse>, TData>,
  'initialData' | 'queryKey'
> & {
  initialData?: () => undefined;
};

/**
 * List of puzzle hunts. Swiftarr GETs are flex routes (optional auth), so this uses
 * `useOpenQuery`. The API client still sends a bearer token when logged in.
 */
export const useHuntsQuery = (options?: HuntOpenQueryOptions<HuntListData>) => {
  return useOpenQuery<HuntListData>(HUNT_LIST_ENDPOINT, {...options, schema: HuntListDataSchema});
};

interface HuntQueryOptions {
  huntID: string;
  options?: HuntOpenQueryOptions<HuntData>;
}

/**
 * Single hunt with currently unlocked puzzles.
 */
export const useHuntQuery = ({huntID, options}: HuntQueryOptions) => {
  return useOpenQuery<HuntData>(getHuntEndpoint(huntID), {...options, schema: HuntDataSchema});
};

interface HuntPuzzleQueryOptions {
  puzzleID: string;
  options?: HuntOpenQueryOptions<HuntPuzzleDetailData>;
}

/**
 * Puzzle detail including the current user's call-in history.
 */
export const useHuntPuzzleQuery = ({puzzleID, options}: HuntPuzzleQueryOptions) => {
  return useOpenQuery<HuntPuzzleDetailData>(getHuntPuzzleEndpoint(puzzleID), {
    ...options,
    schema: HuntPuzzleDetailDataSchema,
  });
};
