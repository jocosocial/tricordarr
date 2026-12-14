import {useRoute} from '@react-navigation/native';
import {useMemo} from 'react';
import type {z} from 'zod';

import {decodeRouteParams, type RouteParamsResult, type RouteParamsSchema} from '#src/Libraries/Navigation/RouteParams';

/**
 * The one place a screen reads its route params. Returns the params typed by `schema` (see
 * `src/Navigation/RouteParams`), whether they came from `navigate` or, as strings, from a URL, or why they are
 * unusable. Under Expo Router only this hook changes: it will read `useLocalSearchParams()` instead.
 *
 * Wrap a screen in `RouteParamsScreen` to answer unusable params with the web view, and call `useRouteParamsValue`
 * inside it.
 */
export const useRouteParams = <S extends RouteParamsSchema>(schema: S): RouteParamsResult<z.infer<S>> => {
  const {params} = useRoute();
  return useMemo(() => decodeRouteParams(schema, params as Record<string, unknown> | undefined), [schema, params]);
};

/**
 * The params of a screen that `RouteParamsScreen` has already vetted. Throws if they are unusable, which the gate
 * above makes impossible; an error boundary logs it if it ever happens.
 */
export const useRouteParamsValue = <S extends RouteParamsSchema>(schema: S): z.infer<S> => {
  const result = useRouteParams(schema);
  if (!result.valid) {
    throw new Error(`Route params are not valid for this screen:\n${result.reason}`);
  }
  return result.params;
};
