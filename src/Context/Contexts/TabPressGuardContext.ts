import {createContext, type RefObject, useContext} from 'react';

/**
 * Called when a bottom tab press is blocked. Its presence in the guard ref means tab presses are
 * currently blocked; it is the place to tell the user why.
 */
export type TabPressGuard = () => void;

export const TabPressGuardContext = createContext<RefObject<TabPressGuard | null> | undefined>(undefined);

export const useTabPressGuardRef = () => useContext(TabPressGuardContext);
