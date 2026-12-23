import {useCallback, useSyncExternalStore} from 'react';

import type {ScheduleViewMode} from '#src/Libraries/ScheduleViewLayout';

/**
 * The schedule's chosen view, kept for as long as the app is open: leaving the screen and coming back finds the
 * same view. Deliberately not saved to disk, so a restart starts on the list.
 */
let currentMode: ScheduleViewMode = 'list';
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => currentMode;

export const useScheduleViewMode = (): [ScheduleViewMode, (mode: ScheduleViewMode) => void] => {
  const mode = useSyncExternalStore(subscribe, getSnapshot);
  const setMode = useCallback((next: ScheduleViewMode) => {
    if (next === currentMode) {
      return;
    }
    currentMode = next;
    listeners.forEach(listener => listener());
  }, []);
  return [mode, setMode];
};
