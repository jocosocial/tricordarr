import {createContext, useContext} from 'react';

/**
 * Width in dp the tablet navigation rail takes from the left of the screens beside it, collapsed or docked open (it
 * changes when the user toggles it). The rail is a layout sibling of the tab scenes, so everything inside a scene is
 * that much narrower than the window. 0 anywhere the rail does not
 * sit beside the content: the bottom bar, and root-stack screens above the tabs (setup, Lighter).
 */
export const RailInsetContext = createContext<number>(0);

/** The width the navigation rail takes beside the current screen, or 0 where there is no rail. */
export const useRailInset = () => useContext(RailInsetContext);
