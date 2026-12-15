import '@tanstack/react-query';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /**
       * The screen renders `RateLimitWarningView` for this mutation, so a 429 skips the error
       * snackbar. Every other error still shows it.
       */
      inlineRateLimitNotice?: boolean;
    };
  }
}
