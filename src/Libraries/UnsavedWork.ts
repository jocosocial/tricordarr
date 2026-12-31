let isLeavingWithoutAsking = false;

/**
 * Lets the navigation that follows leave a form with unsaved changes without asking. Call it right before leaving
 * a screen whose form no longer matters, such as after deleting the thing it edits. A save needs nothing: a form
 * that is submitting never asks.
 */
export const leaveWithoutAsking = () => {
  isLeavingWithoutAsking = true;
};

/** Whether leaving was allowed, which is then used up. A form that starts guarding calls this to drop a stale one. */
export const takeLeaveWithoutAsking = () => {
  const wasAllowed = isLeavingWithoutAsking;
  isLeavingWithoutAsking = false;
  return wasAllowed;
};
