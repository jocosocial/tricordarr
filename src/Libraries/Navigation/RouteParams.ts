import {z} from 'zod';

import {decodeQueryField} from '#src/Libraries/Network/QueryDecoding';

/** What `decodeRouteParams` reads: the params object of a route, or `undefined` for a screen opened without any. */
export type RawRouteParams = Record<string, unknown> | undefined;

/** The outcome of reading a route's params: the typed params, or why they can't be used. */
export type RouteParamsResult<T> = {valid: true; params: T} | {valid: false; reason: string};

/** A schema over the params of one screen. Every key is a primitive that can live in a URL. */
export type RouteParamsSchema = z.ZodObject<z.ZodRawShape>;

/**
 * Read one raw param as the type its field describes. A string (from a URL) is decoded with the rules of
 * `QueryDecoding.ts`; anything else (a typed param from `navigate`) is already what the field wants.
 */
const readParam = (schema: RouteParamsSchema, key: string, raw: unknown): unknown => {
  if (typeof raw === 'string' || (Array.isArray(raw) && raw.every(item => typeof item === 'string'))) {
    return decodeQueryField(schema, key, raw as string | string[]);
  }
  return raw;
};

/** True when `field` accepts a missing value, so a bad value for it can be dropped. */
const isOptionalField = (field: z.core.$ZodType): boolean => z.safeParse(field, undefined).success;

/**
 * Read a screen's route params into the typed shape of `schema`. Params from a URL arrive as strings and are decoded
 * like a query (strict numbers, `true`/`1`/`on` booleans, exact enum values); params from `navigate` are already typed
 * and pass through. A value that can't be read, or that fails the schema, is dropped when its field is optional, so the
 * screen opens as if it were absent (as a deep link's `parse` does). A required field that is missing or bad makes
 * the params invalid, which the screen answers with the web view.
 *
 * This is for route params only. It adds no transforms to the schema, and Swiftarr wire schemas are never read
 * through it.
 */
export const decodeRouteParams = <S extends RouteParamsSchema>(
  schema: S,
  raw: RawRouteParams,
): RouteParamsResult<z.infer<S>> => {
  const decoded: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw ?? {})) {
    if (value === undefined || !(key in schema.shape)) {
      continue;
    }
    try {
      decoded[key] = readParam(schema, key, value);
    } catch {
      // Undecodable: leave it out. A required field then reports itself missing below.
    }
  }

  let result = schema.safeParse(decoded);
  if (!result.success) {
    // Drop each optional field that failed, then read again; whatever still fails is required.
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && isOptionalField(schema.shape[key])) {
        delete decoded[key];
      }
    }
    result = schema.safeParse(decoded);
  }
  if (!result.success) {
    return {valid: false, reason: z.prettifyError(result.error)};
  }
  return {valid: true, params: result.data as z.infer<S>};
};
