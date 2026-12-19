import moment from 'moment-timezone';
import React from 'react';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {getRateLimitNotice} from '#src/Libraries/Network/RateLimit';

interface RateLimitWarningViewProps {
  /** A mutation's `error`. Anything other than a 429 renders nothing. */
  error: unknown;
  /** The mutation's `submittedAt`, the base for the server's `Retry-After`. */
  submittedAt?: number;
}

/**
 * Banner telling the user the server is rate limiting them and, when the server says so, when to
 * try again. Pairs with `meta.inlineRateLimitNotice` on the mutation, which hides the snackbar.
 * It clears when the next attempt resets the mutation's error.
 */
export const RateLimitWarningView = ({error, submittedAt}: RateLimitWarningViewProps) => {
  const notice = getRateLimitNotice(error, submittedAt);
  if (!notice) {
    return null;
  }
  const retryCopy = notice.retryAt ? ` (until ${moment(notice.retryAt).format('h:mm a')})` : '';
  return <BaseWarningView title={'Too Many Attempts'} message={`${notice.message}${retryCopy}`} />;
};
