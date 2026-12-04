import {z} from 'zod';

/**
 * Configure zod for React Native. zod v4 compiles object parsers with `new Function` (a JIT) when
 * it can; Hermes doesn't support that the way V8 does, so turn the JIT off rather than rely on
 * zod's runtime detection. Call once at startup, before any schema parses.
 */
export const configureValidation = () => {
  z.config({jitless: true});
};

/**
 * Validate already-decoded JSON against a schema. Returns the parsed value, or `{error}` with a
 * readable list of the fields that didn't match (path and reason per line).
 */
export const validateWithSchema = <T>(
  value: unknown,
  schema: z.ZodType<T>,
): {success: true; data: T} | {success: false; error: string} => {
  const result = schema.safeParse(value);
  if (result.success) {
    return {success: true, data: result.data};
  }
  return {success: false, error: z.prettifyError(result.error)};
};
