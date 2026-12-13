import {createContext, type Dispatch, type ReactNode, type SetStateAction, useContext} from 'react';

interface DrawerContextType {
  drawerOpen: boolean;
  setDrawerOpen: Dispatch<SetStateAction<boolean>>;
  /**
   * Whether the tablet navigation rail is docked open (Layout.md section 7.1). Persisted per device in the app config
   * (`userPreferences.navRailExpanded`), collapsed by default. Only meaningful when the nav chrome is the rail.
   */
  railExpanded: boolean;
  setRailExpanded: (expanded: boolean) => void;
  /** Flips `railExpanded`: the rail hamburger. */
  toggleRailExpanded: () => void;
  getLeftMainHeaderButtons: () => ReactNode;
  getLeftBackHeaderButtons: () => ReactNode;
}

export const DrawerContext = createContext(<DrawerContextType>{});

export const useDrawer = () => useContext(DrawerContext);
