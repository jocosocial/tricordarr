import type {MutationFunction} from '@tanstack/query-core';
import {useMutation, type UseMutationOptions, type UseMutationResult} from '@tanstack/react-query';
import type {AxiosError} from 'axios';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {createLogger} from '#src/Libraries/Logger';
import {isRateLimitError} from '#src/Libraries/Network/RateLimit';
import {isResponseValidationError, isUnansweredError} from '#src/Libraries/Network/Retry';
import {getRejectedToken} from '#src/Libraries/Network/ServerAccess';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';

const logger = createLogger('TokenAuthMutation.ts');

/**
 * Extracts a formatted error message from an AxiosError, including the HTTP status code.
 * Format: "STATUS: error message"
 * Enhanced based on the error handling pattern in SwiftarrQueryClientProvider.
 * @param error The AxiosError to extract the message from
 * @returns A formatted error message string
 */
function getErrorMessage(error: AxiosError<ErrorResponse>): string {
  // The server accepted the request; only its reply was unreadable. Say so, so nobody repeats a
  // write that already happened (#533).
  if (isResponseValidationError(error)) {
    return 'The server accepted this, but its reply was not understood. Refresh to see the result.';
  }
  const statusCode = error.response?.status;
  let errorMessage: string;

  // Try to extract the reason from the error response data, similar to SwiftarrQueryClientProvider
  if (error.response) {
    try {
      const errorData = error.response.data as ErrorResponse;
      if (errorData?.reason) {
        errorMessage = errorData.reason;
      } else {
        // Fall back to error.message if reason is not available
        errorMessage = error.message || String(error);
      }
    } catch {
      // If we can't parse the error response, use error.message which is cleaner than String(error)
      errorMessage = error.message || String(error);
    }
  } else {
    // No response means network error or request didn't complete
    errorMessage = error.message || String(error);
  }

  // Format with status code prefix if available
  if (statusCode !== undefined) {
    return `${statusCode}: ${errorMessage}`;
  }

  return errorMessage;
}

/**
 * Common mutation wrapper. Somewhat of a misnomer being called "Token Auth Mutation" because
 * there is no check to see if you're logged in or not. A hook-level `options.onError` runs in
 * addition to the default snackbar/log handler rather than replacing it. A mutation with
 * `meta.inlineRateLimitNotice` skips the snackbar for a 429, because its screen shows
 * `RateLimitWarningView` instead, and one with `meta.offlinePrompt` skips it for an unanswered request,
 * because its screen asks the user what to do with the content. A rejected token is left to
 * `SwiftarrQueryClientProvider`, whose message offers to sign in again.
 * @param mutationFn
 * @param options
 */
export function useTokenAuthMutation<
  TData = unknown,
  TError extends AxiosError<ErrorResponse> = AxiosError<ErrorResponse>,
  TVariables = void,
  TContext = unknown,
>(
  mutationFn: MutationFunction<TData, TVariables>,
  options?: Omit<UseMutationOptions<TData, TError, TVariables, TContext>, 'mutationFn'>,
): UseMutationResult<TData, TError, TVariables, TContext> {
  const {setSnackbarPayload} = useSnackbar();
  const {onError: optionsOnError, ...restOptions} = options ?? {};
  return useMutation<TData, TError, TVariables, TContext>({
    mutationFn: mutationFn,
    ...restOptions,
    onError: (error, variables, context, mutationContext) => {
      const handledElsewhere =
        getRejectedToken(error) !== undefined ||
        (restOptions.meta?.inlineRateLimitNotice && isRateLimitError(error)) ||
        (restOptions.meta?.offlinePrompt && isUnansweredError(error));
      if (!handledElsewhere) {
        setSnackbarPayload({message: getErrorMessage(error), messageType: 'error'});
      }
      logger.error('Token auth mutation failed.', error);
      return optionsOnError?.(error, variables, context, mutationContext);
    },
  });
}
