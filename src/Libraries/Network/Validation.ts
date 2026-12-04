import type {AxiosResponse} from 'axios';
import {z} from 'zod';

import {createLogger} from '#src/Libraries/Logger';
import {ResponseValidationError} from '#src/Libraries/Network/ResponseValidationError';

const logger = createLogger('Validation.ts');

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

/**
 * Validate an API response body against `schema`. Returns the parsed body, or logs the fields that
 * failed and throws `ResponseValidationError`.
 */
export const validateResponse = <T>(endpoint: string, data: unknown, schema: z.ZodType<T>): T => {
  const result = validateWithSchema(data, schema);
  if (!result.success) {
    logger.error(`Response from ${endpoint} failed validation:\n${result.error}`);
    throw new ResponseValidationError(endpoint, result.error);
  }
  return result.data;
};

/**
 * Validate an axios response's body when a schema is given, returning the response with the parsed
 * body. Without a schema the response is returned untouched.
 */
export const withValidatedData = <T>(
  endpoint: string,
  response: AxiosResponse<T, T>,
  schema?: z.ZodType<T>,
): AxiosResponse<T, T> => {
  if (!schema) {
    return response;
  }
  return {...response, data: validateResponse(endpoint, response.data, schema)};
};
