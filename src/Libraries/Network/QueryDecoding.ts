import {z} from 'zod';

/** A URL query as parsed from a string: a repeated key gives several values. */
export type RawQuery = Record<string, string | string[] | undefined>;

/**
 * Thrown when a query value can't be read as its field's type. Mirrors the 400 Swiftarr answers a
 * malformed query parameter with.
 */
export class QueryDecodingError extends Error {
  constructor(
    readonly key: string,
    readonly value: string,
    reason: string,
  ) {
    super(`Query parameter "${key}" ${reason}: "${value}"`);
    this.name = 'QueryDecodingError';
  }
}

/** The zod definition of a schema, loosely typed: only `type` and the few members read below. */
interface LooseDef {
  type: string;
  shape?: Record<string, z.ZodType>;
  innerType?: z.ZodType;
  element?: z.ZodType;
  entries?: Record<string, string | number>;
}

const defOf = (schema: z.ZodType): LooseDef => (schema as unknown as {_zod: {def: LooseDef}})._zod.def;

/** Strip `optional`/`nullable`/`default`/`catch` wrappers down to the schema that reads the value. */
const unwrap = (schema: z.ZodType): z.ZodType => {
  let current = schema;
  for (;;) {
    const def = defOf(current);
    if (def.innerType && ['optional', 'nullable', 'default', 'catch', 'prefault'].includes(def.type)) {
      current = def.innerType;
    } else {
      return current;
    }
  }
};

/**
 * Read one string as the type `field` describes. Booleans take what Vapor does (`true`, `1`, `on`,
 * `false`, `0`, `off`, any letter case, and a bare `?flag`), numbers are whole and strict (every number in a Swiftarr query DTO is an `Int`), enums are
 * exact raw values, and a string is taken as is.
 */
const decodeScalar = (field: z.ZodType, key: string, raw: string): unknown => {
  const def = defOf(field);
  switch (def.type) {
    case 'number': {
      if (!/^-?\d+$/.test(raw)) {
        throw new QueryDecodingError(key, raw, 'is not a whole number');
      }
      return Number(raw);
    }
    case 'boolean': {
      const lower = raw.toLowerCase();
      if (lower === '' || lower === 'true' || lower === '1' || lower === 'on') {
        return true;
      }
      if (lower === 'false' || lower === '0' || lower === 'off') {
        return false;
      }
      throw new QueryDecodingError(key, raw, 'is not a boolean');
    }
    case 'enum': {
      const values = Object.values(def.entries ?? {});
      if (!values.includes(raw)) {
        throw new QueryDecodingError(key, raw, 'is not a recognized value');
      }
      return raw;
    }
    default:
      return raw;
  }
};

/**
 * Read the value(s) of one query key as the type `schema` gives that field. An array field takes
 * every repeat of the key; a scalar field takes the last.
 */
export const decodeQueryField = (schema: z.ZodType, key: string, raw: string | string[]): unknown => {
  const shape = defOf(schema).shape;
  const fieldSchema = shape?.[key];
  if (!fieldSchema) {
    // A key the DTO doesn't declare passes through, as the schemas are loose.
    return Array.isArray(raw) ? raw[raw.length - 1] : raw;
  }
  const field = unwrap(fieldSchema);
  const values = Array.isArray(raw) ? raw : [raw];
  const def = defOf(field);
  if (def.type === 'array' && def.element) {
    const element = unwrap(def.element);
    return values.map(value => decodeScalar(element, key, value));
  }
  return decodeScalar(field, key, values[values.length - 1]);
};

/**
 * Decode a parsed URL query into the typed shape of a query DTO, like Swiftarr's
 * `Request.decodeQuery`. Throws `QueryDecodingError` for a value that can't be read as its field's
 * type, or `Error` if the result still doesn't match the schema.
 */
export const decodeQuery = <T>(schema: z.ZodType<T>, query: RawQuery): T => {
  const decoded: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(query)) {
    if (raw !== undefined) {
      decoded[key] = decodeQueryField(schema, key, raw);
    }
  }
  const result = schema.safeParse(decoded);
  if (!result.success) {
    throw new Error(`Query does not match its schema:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
};

/**
 * `decodeQuery` that returns `undefined` for a query that can't be decoded instead of throwing.
 */
export const safeDecodeQuery = <T>(schema: z.ZodType<T>, query: RawQuery): T | undefined => {
  try {
    return decodeQuery(schema, query);
  } catch {
    return undefined;
  }
};

/**
 * A `parse` function for one field of a React Navigation linking config, built from a query DTO's
 * schema. A value that can't be decoded gives `undefined`, so the screen opens as if it were absent.
 */
export const queryFieldParser =
  (schema: z.ZodType, key: string) =>
  (value?: string | string[]): unknown => {
    if (value === undefined) {
      return undefined;
    }
    try {
      return decodeQueryField(schema, key, value);
    } catch {
      return undefined;
    }
  };

/**
 * Split a raw query string (`a=1&b=2&b=3`, no leading `?`) into a `RawQuery`. A key repeated gives an
 * array; a key without `=` gives an empty string.
 */
export const splitQueryString = (queryString: string): RawQuery => {
  const query: RawQuery = {};
  for (const pair of queryString.split('&')) {
    if (!pair) {
      continue;
    }
    const at = pair.indexOf('=');
    const key = decodeURIComponent(at < 0 ? pair : pair.slice(0, at));
    const value = at < 0 ? '' : decodeURIComponent(pair.slice(at + 1).replace(/\+/g, ' '));
    if (!key) {
      continue;
    }
    const existing = query[key];
    query[key] = existing === undefined ? value : Array.isArray(existing) ? [...existing, value] : [existing, value];
  }
  return query;
};
