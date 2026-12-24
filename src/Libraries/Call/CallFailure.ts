/** A call whose socket closes sooner than this never got going, so an error close counts as a failure to connect. */
const QUICK_CLOSE_MS = 5000;

const REJECTED_HINT = 'User may not be available, may have blocked you, or may not have favorited you.';

/** What is known about a call's socket when it closes. */
export interface CallSocketClose {
  code: number;
  reason?: string;
  wasClean?: boolean;
  /** Whether the socket ever opened. */
  socketOpened: boolean;
  /** How long ago the socket was created. */
  msSinceCreation: number;
  /** How long the call had been connected (0 if it never was), or undefined if the call is not known. */
  callDurationMs?: number;
}

/**
 * The message to show when a call's socket closes because the call failed, or undefined for a normal hang-up. A server can
 * reject a call with a clean close during the handshake, so a socket that never opened is a failure whatever its code.
 */
export const getCallFailureMessage = ({
  code,
  reason,
  wasClean,
  socketOpened,
  msSinceCreation,
  callDurationMs,
}: CallSocketClose): string | undefined => {
  // 1002 = Protocol Error
  // 1006 = Abnormal Closure (no close frame received)
  // 1008 = Policy Violation (often used for auth/validation failures)
  // 1000 (Normal Closure) and 1001 (Going Away) are normal once the socket has opened.
  const isErrorCode = code === 1002 || code === 1006 || code === 1008 || (code >= 4000 && code < 5000);
  const isUncleanNormalClose = !wasClean && (code === 1000 || code === 1001) && !socketOpened;
  const isLikelyRejection =
    !socketOpened || (msSinceCreation < QUICK_CLOSE_MS && (isErrorCode || isUncleanNormalClose));

  if (!isLikelyRejection) {
    return undefined;
  }
  if (callDurationMs === undefined) {
    return `Call failed. Connection rejected. ${REJECTED_HINT}`;
  }
  if (callDurationMs >= QUICK_CLOSE_MS) {
    return undefined;
  }
  if (reason) {
    return `Call failed. ${reason}`;
  }
  if (!socketOpened) {
    return `Call failed. Connection rejected. ${REJECTED_HINT}`;
  }
  switch (code) {
    case 1008:
      return `Call failed. ${REJECTED_HINT}`;
    case 1002:
      return 'Call failed. Connection error. Please try again.';
    case 1006:
      return 'Call failed. Connection lost. Please try again.';
    default:
      return `Call failed. Error code: ${code}`;
  }
};
