import {createContext, useContext} from 'react';

export interface ScrollLockContextType {
  /** Stops the enclosing scroll view from scrolling, so a nested scroller keeps the gesture to itself. */
  lockScroll: () => void;
  /** Lets the enclosing scroll view scroll again. */
  unlockScroll: () => void;
  /**
   * Whether a lockable scroll view is actually there. A nested scroller then locks it instead of using
   * nested scrolling, which would pass the rest of a drag up to it regardless of the lock.
   */
  canLock: boolean;
}

const noScrollLock: ScrollLockContextType = {
  lockScroll: () => {},
  unlockScroll: () => {},
  canLock: false,
};

/**
 * Provided by a scroll view that can be locked. Outside one, locking does nothing.
 */
export const ScrollLockContext = createContext<ScrollLockContextType>(noScrollLock);

/**
 * Lets a scroller nested in a scroll view claim a drag for itself. On Android a nested scroller that
 * reaches the end of its content hands the rest of the drag to the scroll view around it, which then
 * scrolls the whole screen. Locking the outer one for as long as the drag lasts stops that.
 */
export const useScrollLock = () => useContext(ScrollLockContext);
