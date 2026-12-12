import {createContext, type Dispatch, type ReactNode, type SetStateAction, useContext} from 'react';

interface DrawerContextType {
  drawerOpen: boolean;
  setDrawerOpen: Dispatch<SetStateAction<boolean>>;
  /**
   * Whether the tablet navigation rail is showing its 260pt overlay (Layout.md section 7). Transient shell state:
   * always false on launch, never persisted. Only meaningful when the nav chrome is the rail.
   */
  railExpanded: boolean;
  setRailExpanded: Dispatch<SetStateAction<boolean>>;
  getLeftMainHeaderButtons: () => ReactNode;
  getLeftBackHeaderButtons: () => ReactNode;
}

export const DrawerContext = createContext(<DrawerContextType>{});

export const useDrawer = () => useContext(DrawerContext);
