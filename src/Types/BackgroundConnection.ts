/**
 * Health of one account's background notification socket, as reported by the native side
 * (Android's TwitarrPushService, or iOS's LocalPushExtension socket). Not a Swiftarr struct.
 * `failedCount` and `startedAt` are Android-only today. Timestamps are epoch milliseconds.
 */
export interface PerAccountStatus {
  accountID: string;
  state?: string;
  lastHealthcheckAt?: number;
  lastHealthcheckSuccess?: boolean;
  failedCount?: number;
  startedAt?: number;
  lastError?: string;
  lastErrorAt?: number;
}
