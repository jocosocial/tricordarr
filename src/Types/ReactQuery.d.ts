import '@tanstack/react-query';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /**
       * The screen renders `RateLimitWarningView` for this mutation, so a 429 skips the error
       * snackbar. Every other error still shows it.
       */
      inlineRateLimitNotice?: boolean;
      /**
       * The screen offers to queue or draft the content when the server cannot be reached, so an
       * unanswered request (network error, timeout, 5XX) skips the error snackbar. Every other error
       * still shows it.
       */
      offlinePrompt?: boolean;
    };
  }
}
