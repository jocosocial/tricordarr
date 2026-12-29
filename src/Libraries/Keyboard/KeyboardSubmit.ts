/** What Cmd+Return does for the focused part of the screen. Empty when that part has nothing to submit. */
export type KeyboardSubmitActionRef = {current: (() => void) | undefined};

let activeRef: KeyboardSubmitActionRef | undefined;
let claimedEvent: unknown;

/**
 * Tracks which scope holds keyboard focus, so Cmd+Return on a hardware keyboard reaches the right one. Only one input
 * in the app has focus at a time, including with two panes on a tablet.
 */
export const KeyboardSubmit = {
  /**
   * A focus event bubbles from the input through every scope around it. The innermost sees it first and keeps it.
   */
  focus: (ref: KeyboardSubmitActionRef, event: unknown) => {
    if (event === claimedEvent) {
      return;
    }
    claimedEvent = event;
    activeRef = ref;
  },

  release: (ref: KeyboardSubmitActionRef) => {
    if (activeRef === ref) {
      activeRef = undefined;
    }
  },

  /** Runs the focused scope's action. Without one, `commit` finishes the field and nothing is submitted. */
  trigger: (commit: () => void) => {
    const action = activeRef?.current;
    if (action) {
      action();
    } else {
      commit();
    }
  },
};
