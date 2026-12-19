import {z} from 'zod';

import {useExplicitPublicQuery, usePublicQuery} from '#src/Queries/OpenQuery';
import {
  PUBLIC_CODE_OF_CONDUCT_ENDPOINT,
  PUBLIC_FAQ_ENDPOINT,
  PUBLIC_HELP_TEXT_ENDPOINT,
} from '#src/Queries/Public/PublicCacheKeys';

export const useConductQuery = () => {
  return usePublicQuery<string>(PUBLIC_CODE_OF_CONDUCT_ENDPOINT, {schema: z.string()});
};

/**
 * The code of conduct of an explicit server, independent of the active session.
 */
export const useExplicitServerConductQuery = (serverUrl: string) => {
  return useExplicitPublicQuery<string>(serverUrl, PUBLIC_CODE_OF_CONDUCT_ENDPOINT, {schema: z.string()});
};

export const useHelpTextQuery = () => {
  return usePublicQuery<string>(PUBLIC_HELP_TEXT_ENDPOINT, {schema: z.string()});
};

export const useFaqQuery = () => {
  return usePublicQuery<string>(PUBLIC_FAQ_ENDPOINT, {schema: z.string()});
};
