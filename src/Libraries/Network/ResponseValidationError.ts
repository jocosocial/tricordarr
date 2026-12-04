// Kept free of imports so lightweight modules (Retry.ts) can check for it without loading the logger.

/**
 * Thrown when an API response doesn't match the schema for its endpoint. A query that throws it ends
 * in its normal error state. It is deterministic (a retry gets the same body), so it is never
 * retried and doesn't count toward the server disruption threshold.
 */
export class ResponseValidationError extends Error {
  constructor(
    public endpoint: string,
    public issues: string,
  ) {
    super(`Response from ${endpoint} did not match the expected shape:\n${issues}`);
    this.name = 'ResponseValidationError';
  }
}
